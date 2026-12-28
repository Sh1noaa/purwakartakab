import pool from '../config/db.js';
import { escapeLike } from '../middleware/adminSecurity.js';
import { findFuzzySuggestions } from '../utils/fuzzySuggest.js';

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
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 200);
  if (ids.length === 0) {
    return { mode: 'all', ids: [] };
  }
  return { mode: 'filter', ids };
}

function buildSubdomainConditions({ filter, type = 'all', search = '' }) {
  const conditions = [];
  const params = [];

  if (filter.mode === 'filter') {
    conditions.push(`s.opd_id IN (${filter.ids.map(() => '?').join(',')})`);
    params.push(...filter.ids);
  }

  const normType = String(type || 'all').toLowerCase();
  if (normType === 'domain' || normType === 'website') {
    conditions.push(`s.keterangan = 'WEBSITE'`);
  } else if (normType === 'subdomain' || normType === 'aplikasi') {
    conditions.push(`s.keterangan = 'APLIKASI'`);
  }

  const cleanSearch = String(search || '').trim().slice(0, 120);
  if (cleanSearch) {
    conditions.push(
      `(o.nama_opd LIKE ? OR o.singkatan LIKE ? OR s.domain_name LIKE ? OR COALESCE(s.catatan, '') LIKE ? OR s.keterangan LIKE ? OR COALESCE(s.pic_nama, o.pic_nama, '') LIKE ?)`
    );
    const like = `%${escapeLike(cleanSearch)}%`;
    params.push(like, like, like, like, like, like);
  }

  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

function resolveOpdPic(row) {
  if (row.picNama) {
    return {
      picNama: row.picNama,
      picJabatan: row.picJabatan || 'Pengelola Website & Aplikasi OPD',
      picKontak: row.picKontak || '-',
      picEmail: row.picEmail || '-',
      alamatKantor: row.alamatKantor || 'Kabupaten Purwakarta, Jawa Barat',
      picSource: 'terdaftar',
    };
  }
  return {
    picNama: null,
    picJabatan: 'Pengelola Website & Aplikasi OPD',
    picKontak: null,
    picEmail: null,
    alamatKantor: row.alamatKantor || 'Kabupaten Purwakarta, Jawa Barat',
    picSource: 'dummy',
  };
}

function resolveSubdomainPic(row) {
  if (row.subPicNama) {
    return {
      picNama: row.subPicNama,
      picJabatan: row.subPicJabatan || 'Admin Teknis Subdomain',
      picKontak: row.subPicKontak || row.opdPicKontak || '-',
      picEmail: row.subPicEmail || row.opdPicEmail || '-',
      picSource: 'spesifik',
    };
  }
  if (row.opdPicNama) {
    return {
      picNama: row.opdPicNama,
      picJabatan: row.opdPicJabatan || 'PIC Utama Dinas / OPD',
      picKontak: row.opdPicKontak || '-',
      picEmail: row.opdPicEmail || '-',
      picSource: 'opd',
    };
  }
  return {
    picNama: null,
    picJabatan: 'Pengelola Layanan Digital',
    picKontak: null,
    picEmail: null,
    picSource: 'dummy',
  };
}

export async function getSubdomainFilters(_req, res, next) {
  try {
    const [rows] = await pool.query(`
      SELECT
        o.id,
        o.nama_opd AS namaOpd,
        o.singkatan,
        o.kategori,
        o.alamat_kantor AS alamatKantor,
        o.pic_nama AS picNama,
        o.pic_jabatan AS picJabatan,
        o.pic_kontak AS picKontak,
        o.pic_email AS picEmail,
        COUNT(s.id) AS totalItem,
        COALESCE(SUM(CASE WHEN s.keterangan = 'WEBSITE' THEN 1 ELSE 0 END), 0) AS totalWebsite,
        COALESCE(SUM(CASE WHEN s.keterangan = 'APLIKASI' THEN 1 ELSE 0 END), 0) AS totalAplikasi,
        MAX(CASE WHEN s.keterangan = 'WEBSITE' THEN s.domain_name ELSE NULL END) AS mainDomain
      FROM opd o
      LEFT JOIN subdomains s ON s.opd_id = o.id
      GROUP BY o.id, o.nama_opd, o.singkatan, o.kategori, o.alamat_kantor, o.pic_nama, o.pic_jabatan, o.pic_kontak, o.pic_email
      ORDER BY o.nama_opd ASC
    `);

    const items = rows.map((r) => {
      const pic = resolveOpdPic(r);
      return {
        id: r.id,
        namaOpd: r.namaOpd,
        singkatan: r.singkatan,
        kategori: r.kategori,
        mainDomain: r.mainDomain,
        totalItem: Number(r.totalItem || 0),
        totalWebsite: Number(r.totalWebsite || 0),
        totalAplikasi: Number(r.totalAplikasi || 0),
        ...pic,
      };
    });

    res.json({ items });
  } catch (err) {
    next(err);
  }
}

export async function getSubdomainSummary(req, res, next) {
  try {
    const type = String(req.query.type || 'all').toLowerCase();
    const search = String(req.query.search || '').trim().slice(0, 120);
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
        tabCounts: { all: 0, domain: 0, subdomain: 0 },
        chart: [],
      });
    }

    // 1. Kondisi penuh (termasuk type + opdId + search) -> untuk KPI, Chart, Ranking!
    const full = buildSubdomainConditions({ filter, type, search });

    const [[kpiRow]] = await pool.query(
      `
      SELECT
        COUNT(DISTINCT s.opd_id) AS totalOpd,
        COUNT(*) AS totalRows,
        COUNT(DISTINCT s.domain_name) AS totalKeseluruhan,
        COALESCE(SUM(CASE WHEN s.keterangan = 'WEBSITE' THEN 1 ELSE 0 END), 0) AS totalDomain,
        COALESCE(SUM(CASE WHEN s.keterangan = 'APLIKASI' THEN 1 ELSE 0 END), 0) AS totalSubdomain
      FROM subdomains s
      INNER JOIN opd o ON o.id = s.opd_id
      ${full.whereSql}
      `,
      full.params
    );

    // 2. Hitungan tab (hanya opdId + search, tanpa type) agar tombol tab tetap menunjukkan jumlah opsi
    const base = buildSubdomainConditions({ filter, type: 'all', search });
    const [[tabRow]] = await pool.query(
      `
      SELECT
        COUNT(*) AS totalAll,
        COALESCE(SUM(CASE WHEN s.keterangan = 'WEBSITE' THEN 1 ELSE 0 END), 0) AS totalDomain,
        COALESCE(SUM(CASE WHEN s.keterangan = 'APLIKASI' THEN 1 ELSE 0 END), 0) AS totalSubdomain
      FROM subdomains s
      INNER JOIN opd o ON o.id = s.opd_id
      ${base.whereSql}
      `,
      base.params
    );

    const orderByChart =
      type === 'domain' || type === 'website'
        ? 'totalDomain DESC, o.nama_opd ASC'
        : 'totalSubdomain DESC, totalDomain DESC, o.nama_opd ASC';

    const [chartRows] = await pool.query(
      `
      SELECT
        o.id AS opdId,
        o.nama_opd AS namaOpd,
        o.singkatan,
        o.kategori,
        COUNT(s.id) AS totalAll,
        COALESCE(SUM(CASE WHEN s.keterangan = 'WEBSITE' THEN 1 ELSE 0 END), 0) AS totalDomain,
        COALESCE(SUM(CASE WHEN s.keterangan = 'APLIKASI' THEN 1 ELSE 0 END), 0) AS totalSubdomain
      FROM subdomains s
      INNER JOIN opd o ON o.id = s.opd_id
      ${full.whereSql}
      GROUP BY o.id, o.nama_opd, o.singkatan, o.kategori
      ORDER BY ${orderByChart}
      `,
      full.params
    );

    res.json({
      kpi: {
        totalOpd: Number(kpiRow?.totalOpd || 0),
        totalRows: Number(kpiRow?.totalRows || 0),
        totalKeseluruhan: Number(kpiRow?.totalKeseluruhan || 0),
        totalDomain: Number(kpiRow?.totalDomain || 0),
        totalSubdomain: Number(kpiRow?.totalSubdomain || 0),
      },
      tabCounts: {
        all: Number(tabRow?.totalAll || 0),
        domain: Number(tabRow?.totalDomain || 0),
        subdomain: Number(tabRow?.totalSubdomain || 0),
      },
      chart: chartRows.map((r) => ({
        opdId: r.opdId,
        namaOpd: r.namaOpd,
        singkatan: r.singkatan,
        kategori: r.kategori,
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
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25) || 25));
    const offset = (page - 1) * limit;

    const filter = parseOpdIds(req.query);
    if (filter.mode === 'none') {
      return res.json({ rows: [], total: 0, page, limit, from: 0, to: 0 });
    }

    const { whereSql, params } = buildSubdomainConditions({ filter, type, search });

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

    const [rawRows] = await pool.query(
      `
      SELECT
        s.id,
        s.opd_id AS opdId,
        o.nama_opd AS namaOpd,
        o.singkatan,
        o.kategori,
        o.alamat_kantor AS alamatKantor,
        s.domain_name AS domainName,
        s.keterangan,
        s.is_main_domain AS isMainDomain,
        s.status,
        s.deskripsi,
        s.catatan,
        s.pic_nama AS subPicNama,
        s.pic_jabatan AS subPicJabatan,
        s.pic_kontak AS subPicKontak,
        s.pic_email AS subPicEmail,
        o.pic_nama AS opdPicNama,
        o.pic_jabatan AS opdPicJabatan,
        o.pic_kontak AS opdPicKontak,
        o.pic_email AS opdPicEmail,
        k.server_ip AS serverIp,
        k.lokasi_server AS lokasiServer,
        k.layanan AS jenisLayanan,
        s.updated_at AS updatedAt
      FROM subdomains s
      INNER JOIN opd o ON o.id = s.opd_id
      LEFT JOIN (
        SELECT url, MAX(server_ip) AS server_ip, MAX(lokasi_server) AS lokasi_server, MAX(layanan) AS layanan
        FROM katalog_aplikasi
        GROUP BY url
      ) k ON k.url = s.domain_name
      ${whereSql}
      ORDER BY o.id ASC, s.is_main_domain DESC, s.id ASC
      LIMIT ? OFFSET ?
      `,
      [...params, limit, offset]
    );

    const rows = rawRows.map((r) => {
      const pic = resolveSubdomainPic(r);
      return {
        id: r.id,
        opdId: r.opdId,
        namaOpd: r.namaOpd,
        singkatan: r.singkatan,
        kategori: r.kategori,
        alamatKantor: r.alamatKantor || 'Kabupaten Purwakarta, Jawa Barat',
        domainName: r.domainName,
        namaLayanan: r.catatan || r.domainName,
        keterangan: r.keterangan,
        isMainDomain: r.isMainDomain,
        deskripsi:
          r.deskripsi ||
          `${r.keterangan === 'WEBSITE' ? 'Website profil resmi' : 'Subdomain layanan aplikasi'} yang dikelola oleh ${r.namaOpd} Kabupaten Purwakarta.`,
        catatan: r.catatan || null,
        jenisLayanan: r.jenisLayanan || null,
        updatedAt: r.updatedAt,
        ...pic,
      };
    });

    const from = total === 0 ? 0 : offset + 1;
    const to = Math.min(offset + rows.length, total);

    let suggestions = [];
    const rawSearch = String(req.query.search || '').trim();
    if (total === 0 && rawSearch.length >= 3) {
      const [cands] = await pool.query(
        `SELECT o.nama_opd AS namaOpd, o.singkatan, s.domain_name AS domainName, s.catatan
         FROM subdomains s INNER JOIN opd o ON o.id = s.opd_id`
      );
      const list = [];
      for (const c of cands) {
        list.push({
          label: c.catatan || c.domainName,
          query: c.catatan || c.domainName,
          sub: c.singkatan || c.namaOpd,
          keywords: [c.domainName, c.namaOpd, c.singkatan || ''],
        });
        list.push({
          label: c.namaOpd,
          query: c.singkatan || c.namaOpd,
          sub: 'OPD',
          keywords: [c.singkatan || ''],
        });
      }
      suggestions = findFuzzySuggestions(rawSearch, list, 4);
    }

    res.json({ rows, total, page, limit, from, to, suggestions });
  } catch (err) {
    next(err);
  }
}
