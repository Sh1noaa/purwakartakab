import pool from '../config/db.js';

function parseNames(query) {
  if (query.none === '1' || query.none === 'true') {
    return { mode: 'none', names: [] };
  }
  const raw = query.nama;
  if (raw === undefined || raw === null) {
    return { mode: 'all', names: [] };
  }
  const list = Array.isArray(raw) ? raw : [raw];
  const names = list.map((v) => String(v).trim()).filter(Boolean);
  if (names.length === 0) {
    return { mode: 'all', names: [] };
  }
  return { mode: 'filter', names };
}

export async function getKatalogFilters(_req, res, next) {
  try {
    const [rows] = await pool.query(`
      SELECT
        nama_aplikasi AS namaAplikasi,
        COUNT(*) AS totalUrl
      FROM katalog_aplikasi
      GROUP BY nama_aplikasi
      ORDER BY nama_aplikasi DESC
    `);
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
}

export async function getKatalogSummary(req, res, next) {
  try {
    const filter = parseNames(req.query);
    if (filter.mode === 'none') {
      return res.json({
        kpi: {
          totalAplikasi: 0,
          totalUrl: 0,
          totalServer: 0,
          totalAktif: 0,
          totalMati: 0,
        },
        byLokasi: [],
        byLayanan: [],
        topServers: [],
        topMatiOpd: [],
      });
    }

    const params = [];
    let whereSql = '';
    if (filter.mode === 'filter') {
      whereSql = `WHERE nama_aplikasi IN (${filter.names.map(() => '?').join(',')})`;
      params.push(...filter.names);
    }

    const [[row]] = await pool.query(
      `
      SELECT
        COUNT(DISTINCT nama_aplikasi) AS totalAplikasi,
        COUNT(*) AS totalUrl,
        COUNT(DISTINCT CASE WHEN server_ip IS NOT NULL AND TRIM(server_ip) <> '' AND TRIM(server_ip) <> '-' THEN TRIM(server_ip) END) AS totalServer,
        COALESCE(SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END), 0) AS totalAktif,
        COALESCE(SUM(CASE WHEN status = 'Mati' THEN 1 ELSE 0 END), 0) AS totalMati
      FROM katalog_aplikasi
      ${whereSql}
      `,
      params
    );

    const [lokasiRows] = await pool.query(
      `
      SELECT
        lokasi_server AS lokasi,
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END), 0) AS aktif,
        COALESCE(SUM(CASE WHEN status = 'Mati' THEN 1 ELSE 0 END), 0) AS mati
      FROM katalog_aplikasi
      ${whereSql}
      GROUP BY lokasi_server
      ORDER BY total DESC
      `,
      params
    );

    const [layananRows] = await pool.query(
      `
      SELECT
        layanan,
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END), 0) AS aktif,
        COALESCE(SUM(CASE WHEN status = 'Mati' THEN 1 ELSE 0 END), 0) AS mati
      FROM katalog_aplikasi
      ${whereSql}
      GROUP BY layanan
      ORDER BY total DESC
      `,
      params
    );

    const serverWhere = whereSql
      ? `${whereSql} AND server_ip IS NOT NULL AND TRIM(server_ip) <> '' AND TRIM(server_ip) <> '-'`
      : `WHERE server_ip IS NOT NULL AND TRIM(server_ip) <> '' AND TRIM(server_ip) <> '-'`;

    const [serverRows] = await pool.query(
      `
      SELECT
        TRIM(server_ip) AS serverIp,
        MAX(lokasi_server) AS lokasi,
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END), 0) AS aktif,
        COALESCE(SUM(CASE WHEN status = 'Mati' THEN 1 ELSE 0 END), 0) AS mati
      FROM katalog_aplikasi
      ${serverWhere}
      GROUP BY TRIM(server_ip)
      ORDER BY total DESC, serverIp ASC
      LIMIT 6
      `,
      params
    );

    const matiWhere = whereSql ? `${whereSql} AND status = 'Mati'` : `WHERE status = 'Mati'`;
    const [matiOpdRows] = await pool.query(
      `
      SELECT
        nama_aplikasi AS namaAplikasi,
        COUNT(*) AS totalMati
      FROM katalog_aplikasi
      ${matiWhere}
      GROUP BY nama_aplikasi
      ORDER BY totalMati DESC, nama_aplikasi ASC
      LIMIT 4
      `,
      params
    );

    res.json({
      kpi: {
        totalAplikasi: Number(row?.totalAplikasi || 0),
        totalUrl: Number(row?.totalUrl || 0),
        totalServer: Number(row?.totalServer || 0),
        totalAktif: Number(row?.totalAktif || 0),
        totalMati: Number(row?.totalMati || 0),
      },
      byLokasi: lokasiRows.map((r) => ({
        lokasi: r.lokasi,
        total: Number(r.total || 0),
        aktif: Number(r.aktif || 0),
        mati: Number(r.mati || 0),
      })),
      byLayanan: layananRows.map((r) => ({
        layanan: r.layanan,
        total: Number(r.total || 0),
        aktif: Number(r.aktif || 0),
        mati: Number(r.mati || 0),
      })),
      topServers: serverRows.map((r) => ({
        serverIp: r.serverIp,
        lokasi: r.lokasi,
        total: Number(r.total || 0),
        aktif: Number(r.aktif || 0),
        mati: Number(r.mati || 0),
      })),
      topMatiOpd: matiOpdRows.map((r) => ({
        namaAplikasi: r.namaAplikasi,
        totalMati: Number(r.totalMati || 0),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getKatalogList(req, res, next) {
  try {
    const statusParam = String(req.query.status || 'all').trim();
    const layananParam = String(req.query.layanan || 'all').trim();
    const serverIpParam = String(req.query.serverIp || '').trim();
    const search = String(req.query.search || '').trim().slice(0, 120);
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(1000, Math.max(1, Number(req.query.limit || 25) || 25));
    const offset = (page - 1) * limit;

    const filter = parseNames(req.query);
    if (filter.mode === 'none') {
      return res.json({ rows: [], total: 0, page, limit, from: 0, to: 0 });
    }

    const conditions = [];
    const params = [];

    if (filter.mode === 'filter') {
      conditions.push(`nama_aplikasi IN (${filter.names.map(() => '?').join(',')})`);
      params.push(...filter.names);
    }

    if (statusParam.toLowerCase() === 'aktif') {
      conditions.push(`status = 'Aktif'`);
    } else if (statusParam.toLowerCase() === 'mati') {
      conditions.push(`status = 'Mati'`);
    }

    if (['Layanan Publik', 'Layanan Administrasi'].includes(layananParam)) {
      conditions.push(`layanan = ?`);
      params.push(layananParam);
    }

    if (serverIpParam) {
      conditions.push(`TRIM(server_ip) = ?`);
      params.push(serverIpParam);
    }

    if (search) {
      conditions.push(
        `(nama_aplikasi LIKE ? OR url LIKE ? OR layanan LIKE ? OR server_ip LIKE ? OR lokasi_server LIKE ?)`
      );
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM katalog_aplikasi ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    const [rows] = await pool.query(
      `
      SELECT
        id,
        nama_aplikasi AS namaAplikasi,
        url,
        layanan,
        status,
        server_ip AS serverIp,
        lokasi_server AS lokasiServer
      FROM katalog_aplikasi
      ${whereSql}
      ORDER BY id ASC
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
