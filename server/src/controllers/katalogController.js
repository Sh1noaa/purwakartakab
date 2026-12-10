import pool from '../config/db.js';
import { generateDummySubdomainPic } from '../utils/picDummy.js';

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

function buildKatalogConditions({ filter, status = 'all', layanan = 'all', serverIp = '', search = '' }) {
  const conditions = [];
  const params = [];

  if (filter.mode === 'filter') {
    conditions.push(`k.nama_aplikasi IN (${filter.names.map(() => '?').join(',')})`);
    params.push(...filter.names);
  }

  const st = String(status || 'all').trim().toLowerCase();
  if (st === 'aktif') {
    conditions.push(`k.status = 'Aktif'`);
  } else if (st === 'mati') {
    conditions.push(`k.status = 'Mati'`);
  }

  const lay = String(layanan || 'all').trim();
  if (['Layanan Publik', 'Layanan Administrasi'].includes(lay)) {
    conditions.push(`k.layanan = ?`);
    params.push(lay);
  }

  const ip = String(serverIp || '').trim();
  if (ip) {
    conditions.push(`TRIM(k.server_ip) = ?`);
    params.push(ip);
  }

  const q = String(search || '').trim().slice(0, 120);
  if (q) {
    conditions.push(
      `(k.nama_aplikasi LIKE ? OR k.url LIKE ? OR k.layanan LIKE ? OR k.server_ip LIKE ? OR k.lokasi_server LIKE ? OR COALESCE(k.pic_nama, o.pic_nama, '') LIKE ?)`
    );
    const like = `%${q}%`;
    params.push(like, like, like, like, like, like);
  }

  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

function resolveKatalogPic(r) {
  if (r.katPicNama) {
    return {
      picNama: r.katPicNama,
      picJabatan: r.katPicJabatan || 'Admin Teknis Aplikasi',
      picKontak: r.katPicKontak || r.opdPicKontak || '-',
      picEmail: r.katPicEmail || r.opdPicEmail || '-',
      picSource: 'spesifik',
    };
  }
  if (r.opdPicNama) {
    return {
      picNama: r.opdPicNama,
      picJabatan: r.opdPicJabatan || 'PIC Utama Dinas / OPD',
      picKontak: r.opdPicKontak || '-',
      picEmail: r.opdPicEmail || '-',
      picSource: 'opd',
    };
  }
  const dummy = generateDummySubdomainPic(r.url, r.namaAplikasi);
  return {
    picNama: dummy.pic_nama,
    picJabatan: dummy.pic_jabatan,
    picKontak: dummy.pic_kontak,
    picEmail: dummy.pic_email,
    picSource: 'dummy',
  };
}

export async function getKatalogFilters(_req, res, next) {
  try {
    const [rows] = await pool.query(`
      SELECT
        k.nama_aplikasi AS namaAplikasi,
        COUNT(*) AS totalUrl
      FROM katalog_aplikasi k
      GROUP BY k.nama_aplikasi
      ORDER BY k.nama_aplikasi ASC
    `);
    res.json({ items: rows });
  } catch (err) {
    next(err);
  }
}

export async function getKatalogSummary(req, res, next) {
  try {
    const statusParam = String(req.query.status || 'all').trim();
    const layananParam = String(req.query.layanan || 'all').trim();
    const serverIpParam = String(req.query.serverIp || '').trim();
    const search = String(req.query.search || '').trim().slice(0, 120);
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
        tabCounts: { all: 0, aktif: 0, mati: 0 },
        byLokasi: [],
        byLayanan: [],
        topServers: [],
        topMatiOpd: [],
      });
    }

    const full = buildKatalogConditions({
      filter,
      status: statusParam,
      layanan: layananParam,
      serverIp: serverIpParam,
      search,
    });

    const baseStatus = buildKatalogConditions({
      filter,
      status: 'all',
      layanan: layananParam,
      serverIp: serverIpParam,
      search,
    });

    const [[row]] = await pool.query(
      `
      SELECT
        COUNT(DISTINCT k.nama_aplikasi) AS totalAplikasi,
        COUNT(*) AS totalUrl,
        COUNT(DISTINCT CASE WHEN k.server_ip IS NOT NULL AND TRIM(k.server_ip) <> '' AND TRIM(k.server_ip) <> '-' THEN TRIM(k.server_ip) END) AS totalServer,
        COALESCE(SUM(CASE WHEN k.status = 'Aktif' THEN 1 ELSE 0 END), 0) AS totalAktif,
        COALESCE(SUM(CASE WHEN k.status = 'Mati' THEN 1 ELSE 0 END), 0) AS totalMati
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${full.whereSql}
      `,
      full.params
    );

    const [[tabRow]] = await pool.query(
      `
      SELECT
        COUNT(*) AS totalAll,
        COALESCE(SUM(CASE WHEN k.status = 'Aktif' THEN 1 ELSE 0 END), 0) AS totalAktif,
        COALESCE(SUM(CASE WHEN k.status = 'Mati' THEN 1 ELSE 0 END), 0) AS totalMati
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${baseStatus.whereSql}
      `,
      baseStatus.params
    );

    const [lokasiRows] = await pool.query(
      `
      SELECT
        k.lokasi_server AS lokasi,
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN k.status = 'Aktif' THEN 1 ELSE 0 END), 0) AS aktif,
        COALESCE(SUM(CASE WHEN k.status = 'Mati' THEN 1 ELSE 0 END), 0) AS mati
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${full.whereSql}
      GROUP BY k.lokasi_server
      ORDER BY total DESC
      `,
      full.params
    );

    const [layananRows] = await pool.query(
      `
      SELECT
        k.layanan,
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN k.status = 'Aktif' THEN 1 ELSE 0 END), 0) AS aktif,
        COALESCE(SUM(CASE WHEN k.status = 'Mati' THEN 1 ELSE 0 END), 0) AS mati
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${full.whereSql}
      GROUP BY k.layanan
      ORDER BY total DESC
      `,
      full.params
    );

    const serverWhere = full.whereSql
      ? `${full.whereSql} AND k.server_ip IS NOT NULL AND TRIM(k.server_ip) <> '' AND TRIM(k.server_ip) <> '-'`
      : `WHERE k.server_ip IS NOT NULL AND TRIM(k.server_ip) <> '' AND TRIM(k.server_ip) <> '-'`;

    const [serverRows] = await pool.query(
      `
      SELECT
        TRIM(k.server_ip) AS serverIp,
        MAX(k.lokasi_server) AS lokasi,
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN k.status = 'Aktif' THEN 1 ELSE 0 END), 0) AS aktif,
        COALESCE(SUM(CASE WHEN k.status = 'Mati' THEN 1 ELSE 0 END), 0) AS mati
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${serverWhere}
      GROUP BY TRIM(k.server_ip)
      ORDER BY total DESC, serverIp ASC
      LIMIT 6
      `,
      full.params
    );

    const matiWhere = full.whereSql ? `${full.whereSql} AND k.status = 'Mati'` : `WHERE k.status = 'Mati'`;
    const [matiOpdRows] = await pool.query(
      `
      SELECT
        k.nama_aplikasi AS namaAplikasi,
        COUNT(*) AS totalMati
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${matiWhere}
      GROUP BY k.nama_aplikasi
      ORDER BY totalMati DESC, k.nama_aplikasi ASC
      LIMIT 4
      `,
      full.params
    );

    res.json({
      kpi: {
        totalAplikasi: Number(row?.totalAplikasi || 0),
        totalUrl: Number(row?.totalUrl || 0),
        totalServer: Number(row?.totalServer || 0),
        totalAktif: Number(row?.totalAktif || 0),
        totalMati: Number(row?.totalMati || 0),
      },
      tabCounts: {
        all: Number(tabRow?.totalAll || 0),
        aktif: Number(tabRow?.totalAktif || 0),
        mati: Number(tabRow?.totalMati || 0),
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

    const { whereSql, params } = buildKatalogConditions({
      filter,
      status: statusParam,
      layanan: layananParam,
      serverIp: serverIpParam,
      search,
    });

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM katalog_aplikasi k LEFT JOIN opd o ON o.id = k.opd_id ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    const [rawRows] = await pool.query(
      `
      SELECT
        k.id,
        k.opd_id AS opdId,
        k.nama_aplikasi AS namaAplikasi,
        o.singkatan,
        o.kategori,
        o.alamat_kantor AS alamatKantor,
        k.url,
        k.layanan,
        k.status,
        k.server_ip AS serverIp,
        k.lokasi_server AS lokasiServer,
        k.deskripsi,
        k.catatan,
        k.pic_nama AS katPicNama,
        k.pic_jabatan AS katPicJabatan,
        k.pic_kontak AS katPicKontak,
        k.pic_email AS katPicEmail,
        o.pic_nama AS opdPicNama,
        o.pic_jabatan AS opdPicJabatan,
        o.pic_kontak AS opdPicKontak,
        o.pic_email AS opdPicEmail,
        k.updated_at AS updatedAt
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${whereSql}
      ORDER BY k.id ASC
      LIMIT ? OFFSET ?
      `,
      [...params, limit, offset]
    );

    const rows = rawRows.map((r) => {
      const pic = resolveKatalogPic(r);
      return {
        id: r.id,
        opdId: r.opdId,
        namaAplikasi: r.namaAplikasi,
        singkatan: r.singkatan || null,
        kategori: r.kategori || null,
        alamatKantor: r.alamatKantor || 'Kabupaten Purwakarta, Jawa Barat',
        url: r.url,
        layanan: r.layanan,
        status: r.status,
        serverIp: r.serverIp,
        lokasiServer: r.lokasiServer,
        deskripsi:
          r.deskripsi ||
          `Aplikasi ${r.layanan.toLowerCase()} milik ${r.namaAplikasi} yang tersimpan di server ${r.lokasiServer}.`,
        catatan: r.catatan || null,
        updatedAt: r.updatedAt,
        ...pic,
      };
    });

    const from = total === 0 ? 0 : offset + 1;
    const to = Math.min(offset + rows.length, total);

    res.json({ rows, total, page, limit, from, to });
  } catch (err) {
    next(err);
  }
}
