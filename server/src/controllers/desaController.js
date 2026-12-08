import pool from '../config/db.js';

function parseKecamatan(query) {
  if (query.none === '1' || query.none === 'true') {
    return { mode: 'none', items: [] };
  }
  const raw = query.kecamatan;
  if (raw === undefined || raw === null) {
    return { mode: 'all', items: [] };
  }
  const list = Array.isArray(raw) ? raw : [raw];
  const items = list.map((v) => String(v).trim()).filter(Boolean);
  if (items.length === 0) {
    return { mode: 'all', items: [] };
  }
  return { mode: 'filter', items };
}

export async function getDesaFilters(_req, res, next) {
  try {
    const [rows] = await pool.query(`
      SELECT
        kecamatan,
        COUNT(*) AS totalDesa
      FROM desa_domains
      GROUP BY kecamatan
      ORDER BY kecamatan ASC
    `);
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
}

export async function getDesaSummary(req, res, next) {
  try {
    const filter = parseKecamatan(req.query);
    if (filter.mode === 'none') {
      return res.json({
        kpi: { totalKecamatan: 0, totalDesa: 0, totalAktif: 0, totalBelumAktif: 0, totalMati: 0 },
        presentaseKecamatan: [],
        presentaseDesa: [],
      });
    }

    const params = [];
    let whereSql = '';
    if (filter.mode === 'filter') {
      whereSql = `WHERE kecamatan IN (${filter.items.map(() => '?').join(',')})`;
      params.push(...filter.items);
    }

    const [[kpiRow]] = await pool.query(
      `
      SELECT
        COUNT(DISTINCT kecamatan) AS totalKecamatan,
        COUNT(*) AS totalDesa,
        COALESCE(SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END), 0) AS totalAktif,
        COALESCE(SUM(CASE WHEN status = 'Belum Aktif' THEN 1 ELSE 0 END), 0) AS totalBelumAktif,
        COALESCE(SUM(CASE WHEN status = 'Mati' THEN 1 ELSE 0 END), 0) AS totalMati
      FROM desa_domains
      ${whereSql}
      `,
      params
    );

    const [kecRows] = await pool.query(
      `
      SELECT
        kecamatan,
        COUNT(*) AS totalDesa,
        COALESCE(SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END), 0) AS totalAktif
      FROM desa_domains
      ${whereSql}
      GROUP BY kecamatan
      ORDER BY (SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END) / COUNT(*)) DESC, totalAktif DESC, kecamatan ASC
      `,
      params
    );

    const [statusRows] = await pool.query(
      `
      SELECT
        status AS name,
        COUNT(*) AS value
      FROM desa_domains
      ${whereSql}
      GROUP BY status
      ORDER BY value DESC
      `,
      params
    );

    const totalDesa = Number(kpiRow?.totalDesa || 0);

    res.json({
      kpi: {
        totalKecamatan: Number(kpiRow?.totalKecamatan || 0),
        totalDesa,
        totalAktif: Number(kpiRow?.totalAktif || 0),
        totalBelumAktif: Number(kpiRow?.totalBelumAktif || 0),
        totalMati: Number(kpiRow?.totalMati || 0),
      },
      presentaseKecamatan: kecRows.map((r) => {
        const td = Number(r.totalDesa || 0);
        const ta = Number(r.totalAktif || 0);
        return {
          kecamatan: r.kecamatan,
          totalDesa: td,
          totalAktif: ta,
          persen: td > 0 ? Number(((ta / td) * 100).toFixed(1)) : 0,
        };
      }),
      presentaseDesa: statusRows.map((r) => {
        const v = Number(r.value || 0);
        return {
          name: r.name,
          value: v,
          persen: totalDesa > 0 ? Number(((v / totalDesa) * 100).toFixed(1)) : 0,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

export async function getDesaList(req, res, next) {
  try {
    const statusParam = String(req.query.status || 'all').trim();
    const search = String(req.query.search || '').trim().slice(0, 120);
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(1000, Math.max(1, Number(req.query.limit || 25) || 25));
    const offset = (page - 1) * limit;

    const filter = parseKecamatan(req.query);
    if (filter.mode === 'none') {
      return res.json({ rows: [], total: 0, page, limit, from: 0, to: 0 });
    }

    const conditions = [];
    const params = [];

    if (filter.mode === 'filter') {
      conditions.push(`kecamatan IN (${filter.items.map(() => '?').join(',')})`);
      params.push(...filter.items);
    }

    if (['Aktif', 'Belum Aktif', 'Mati'].includes(statusParam)) {
      conditions.push(`status = ?`);
      params.push(statusParam);
    }

    if (search) {
      conditions.push(`(kecamatan LIKE ? OR nama_desa LIKE ? OR domain_desa LIKE ? OR status LIKE ?)`);
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM desa_domains ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    const [rows] = await pool.query(
      `
      SELECT
        id,
        kecamatan,
        nama_desa AS namaDesa,
        domain_desa AS domainDesa,
        status,
        keterangan
      FROM desa_domains
      ${whereSql}
      ORDER BY kecamatan ASC, nama_desa ASC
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
