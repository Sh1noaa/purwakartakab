import pool from '../config/db.js';

function parseArrayParam(val) {
  if (val === undefined || val === null) return null;
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  const str = String(val).trim();
  if (!str) return null;
  return [str];
}

function parseOpdIds(query) {
  if (query.none === '1' || query.none === 'true') {
    return { mode: 'none', ids: [] };
  }
  const raw = parseArrayParam(query.opdId);
  if (!raw || raw.length === 0) {
    return { mode: 'all', ids: [] };
  }
  const ids = raw
    .flatMap((item) => item.split(','))
    .map((n) => Number(n))
    .filter((n) => Number.isInteger(n) && n > 0);
  if (ids.length === 0) {
    return { mode: 'all', ids: [] };
  }
  return { mode: 'filter', ids };
}

export async function getSubdomainFilters(_req, res, next) {
  try {
    const [rows] = await pool.query(`
      SELECT
        o.id,
        o.nama_opd AS namaOpd,
        o.singkatan,
        o.kategori,
        COUNT(s.id) AS totalItem
      FROM opd o
      LEFT JOIN subdomains s ON s.opd_id = o.id
      GROUP BY o.id, o.nama_opd, o.singkatan, o.kategori
      ORDER BY o.nama_opd ASC
    `);
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
}

export async function getSubdomainSummary(req, res, next) {
  try {
    const filter = parseOpdIds(req.query);
    if (filter.mode === 'none') {
      return res.json({
        kpi: {
          totalOpd: 0,
          totalRows: 0,
          totalKeseluruhan: 0,
          totalDomain: 0,
          totalSubdomain: 0,
        },
        chart: [],
      });
    }

    const params = [];
    let whereSql = '';
    if (filter.mode === 'filter') {
      const placeholders = filter.ids.map(() => '?').join(',');
      whereSql = `WHERE s.opd_id IN (${placeholders})`;
      params.push(...filter.ids);
    }

    const [[kpiRow]] = await pool.query(
      `
      SELECT
        COUNT(DISTINCT s.opd_id) AS totalOpd,
        COUNT(*) AS totalRows,
        COUNT(DISTINCT s.domain_name) AS totalKeseluruhan,
        COALESCE(SUM(CASE WHEN s.keterangan = 'WEBSITE' THEN 1 ELSE 0 END), 0) AS totalDomain,
        COALESCE(SUM(CASE WHEN s.keterangan = 'APLIKASI' THEN 1 ELSE 0 END), 0) AS totalSubdomain
      FROM subdomains s
      ${whereSql}
      `,
      params
    );

    const [chartRows] = await pool.query(
      `
      SELECT
        o.id AS opdId,
        o.nama_opd AS namaOpd,
        o.singkatan,
        COUNT(s.id) AS totalAll,
        COALESCE(SUM(CASE WHEN s.keterangan = 'WEBSITE' THEN 1 ELSE 0 END), 0) AS totalDomain,
        COALESCE(SUM(CASE WHEN s.keterangan = 'APLIKASI' THEN 1 ELSE 0 END), 0) AS totalSubdomain
      FROM subdomains s
      INNER JOIN opd o ON o.id = s.opd_id
      ${whereSql}
      GROUP BY o.id, o.nama_opd, o.singkatan
      ORDER BY totalSubdomain DESC, totalDomain DESC, o.nama_opd ASC
      LIMIT 10
      `,
      params
    );

    res.json({
      kpi: {
        totalOpd: Number(kpiRow?.totalOpd || 0),
        totalRows: Number(kpiRow?.totalRows || 0),
        totalKeseluruhan: Number(kpiRow?.totalKeseluruhan || 0),
        totalDomain: Number(kpiRow?.totalDomain || 0),
        totalSubdomain: Number(kpiRow?.totalSubdomain || 0),
      },
      chart: chartRows.map((r) => ({
        opdId: r.opdId,
        namaOpd: r.namaOpd,
        singkatan: r.singkatan,
        totalAll: Number(r.totalAll || 0),
        totalDomain: Number(r.totalDomain || 0),
        totalSubdomain: Number(r.totalSubdomain || 0),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getSubdomainList(req, res, next) {
  try {
    const type = String(req.query.type || 'all').toLowerCase();
    const search = String(req.query.search || '').trim().slice(0, 120);
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(1000, Math.max(1, Number(req.query.limit || 25) || 25));
    const offset = (page - 1) * limit;

    const filter = parseOpdIds(req.query);
    if (filter.mode === 'none') {
      return res.json({ rows: [], total: 0, page, limit, from: 0, to: 0 });
    }

    const conditions = [];
    const params = [];

    if (filter.mode === 'filter') {
      conditions.push(`s.opd_id IN (${filter.ids.map(() => '?').join(',')})`);
      params.push(...filter.ids);
    }

    if (type === 'domain' || type === 'website') {
      conditions.push(`s.keterangan = 'WEBSITE'`);
    } else if (type === 'subdomain' || type === 'aplikasi') {
      conditions.push(`s.keterangan = 'APLIKASI'`);
    }

    if (search) {
      conditions.push(`(o.nama_opd LIKE ? OR s.domain_name LIKE ? OR s.keterangan LIKE ?)`);
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[countRow]] = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM subdomains s
      INNER JOIN opd o ON o.id = s.opd_id
      ${whereSql}
      `,
      params
    );

    const total = Number(countRow?.total || 0);

    const [rows] = await pool.query(
      `
      SELECT
        s.id,
        s.opd_id AS opdId,
        o.nama_opd AS namaOpd,
        s.domain_name AS domainName,
        s.keterangan,
        s.is_main_domain AS isMainDomain,
        s.status
      FROM subdomains s
      INNER JOIN opd o ON o.id = s.opd_id
      ${whereSql}
      ORDER BY o.id ASC, s.is_main_domain ASC, s.id ASC
      LIMIT ? OFFSET ?
      `,
      [...params, limit, offset]
    );

    const from = total === 0 ? 0 : offset + 1;
    const to = Math.min(offset + rows.length, total);

    res.json({ rows, total, page, limit, from, to });
  } catch (err) {
    next(err);
  }
}
