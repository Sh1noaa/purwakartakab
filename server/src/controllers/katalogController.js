import pool from '../config/db.js';
import { escapeLike } from '../middleware/adminSecurity.js';
import { findFuzzySuggestions } from '../utils/fuzzySuggest.js';

function parseNames(query) {
  if (query.none === '1' || query.none === 'true') {
    return { mode: 'none', names: [] };
  }
  const raw = query.nama;
  if (raw === undefined || raw === null) {
    return { mode: 'all', names: [] };
  }
  const list = Array.isArray(raw) ? raw : [raw];
  const names = list.map((v) => String(v).trim()).filter(Boolean).slice(0, 200);
  if (names.length === 0) {
    return { mode: 'all', names: [] };
  }
  return { mode: 'filter', names };
}

function buildKatalogConditions({ filter, layanan = 'all', search = '' }) {
  const conditions = [];
  const params = [];

  if (filter.mode === 'filter') {
    conditions.push(`k.nama_aplikasi IN (${filter.names.map(() => '?').join(',')})`);
    params.push(...filter.names);
  }

  const lay = String(layanan || 'all').trim();
  if (['Layanan Publik', 'Layanan Administrasi'].includes(lay)) {
    conditions.push(`k.layanan = ?`);
    params.push(lay);
  }

  const q = String(search || '').trim().slice(0, 120);
  if (q) {
    conditions.push(
      `(k.nama_aplikasi LIKE ? OR k.url LIKE ? OR COALESCE(k.catatan, '') LIKE ? OR k.layanan LIKE ? OR COALESCE(k.pic_nama, o.pic_nama, '') LIKE ?)`
    );
    const like = `%${escapeLike(q)}%`;
    params.push(like, like, like, like, like);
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
  return {
    picNama: null,
    picJabatan: 'Pengelola Layanan Digital',
    picKontak: null,
    picEmail: null,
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
    const layananParam = String(req.query.layanan || 'all').trim();
    const search = String(req.query.search || '').trim().slice(0, 120);
    const filter = parseNames(req.query);

    if (filter.mode === 'none') {
      return res.json({
        kpi: {
          totalAplikasi: 0,
          totalUrl: 0,
          totalPublik: 0,
          totalAdministrasi: 0,
        },
        tabCounts: { all: 0, publik: 0, administrasi: 0 },
        byLayanan: [],
        byKategori: [],
        topInstansi: [],
      });
    }

    const full = buildKatalogConditions({
      filter,
      layanan: layananParam,
      search,
    });

    const baseLayanan = buildKatalogConditions({
      filter,
      layanan: 'all',
      search,
    });

    const [[row]] = await pool.query(
      `
      SELECT
        COUNT(DISTINCT k.nama_aplikasi) AS totalAplikasi,
        COUNT(*) AS totalUrl,
        COALESCE(SUM(CASE WHEN k.layanan = 'Layanan Publik' THEN 1 ELSE 0 END), 0) AS totalPublik,
        COALESCE(SUM(CASE WHEN k.layanan = 'Layanan Administrasi' THEN 1 ELSE 0 END), 0) AS totalAdministrasi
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
        COALESCE(SUM(CASE WHEN k.layanan = 'Layanan Publik' THEN 1 ELSE 0 END), 0) AS totalPublik,
        COALESCE(SUM(CASE WHEN k.layanan = 'Layanan Administrasi' THEN 1 ELSE 0 END), 0) AS totalAdministrasi
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${baseLayanan.whereSql}
      `,
      baseLayanan.params
    );

    const [layananRows] = await pool.query(
      `
      SELECT
        k.layanan,
        COUNT(*) AS total
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${full.whereSql}
      GROUP BY k.layanan
      ORDER BY total DESC
      `,
      full.params
    );

    const [kategoriRows] = await pool.query(
      `
      SELECT
        COALESCE(o.kategori, 'LAINNYA') AS kategori,
        COUNT(*) AS total
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${full.whereSql}
      GROUP BY COALESCE(o.kategori, 'LAINNYA')
      ORDER BY total DESC
      `,
      full.params
    );

    const [topInstansiRows] = await pool.query(
      `
      SELECT
        k.nama_aplikasi AS namaAplikasi,
        MAX(o.singkatan) AS singkatan,
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN k.layanan = 'Layanan Publik' THEN 1 ELSE 0 END), 0) AS publik,
        COALESCE(SUM(CASE WHEN k.layanan = 'Layanan Administrasi' THEN 1 ELSE 0 END), 0) AS administrasi
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      ${full.whereSql}
      GROUP BY k.nama_aplikasi
      ORDER BY total DESC, k.nama_aplikasi ASC
      `,
      full.params
    );

    res.json({
      kpi: {
        totalAplikasi: Number(row?.totalAplikasi || 0),
        totalUrl: Number(row?.totalUrl || 0),
        totalPublik: Number(row?.totalPublik || 0),
        totalAdministrasi: Number(row?.totalAdministrasi || 0),
      },
      tabCounts: {
        all: Number(tabRow?.totalAll || 0),
        publik: Number(tabRow?.totalPublik || 0),
        administrasi: Number(tabRow?.totalAdministrasi || 0),
      },
      byLayanan: layananRows.map((r) => ({
        layanan: r.layanan,
        total: Number(r.total || 0),
      })),
      byKategori: kategoriRows.map((r) => ({
        kategori: r.kategori,
        total: Number(r.total || 0),
      })),
      topInstansi: topInstansiRows.map((r) => ({
        namaAplikasi: r.namaAplikasi,
        singkatan: r.singkatan,
        total: Number(r.total || 0),
        publik: Number(r.publik || 0),
        administrasi: Number(r.administrasi || 0),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getKatalogList(req, res, next) {
  try {
    const layananParam = String(req.query.layanan || 'all').trim();
    const search = String(req.query.search || '').trim().slice(0, 120);
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25) || 25));
    const offset = (page - 1) * limit;

    const filter = parseNames(req.query);
    if (filter.mode === 'none') {
      return res.json({ rows: [], total: 0, page, limit, from: 0, to: 0 });
    }

    const { whereSql, params } = buildKatalogConditions({
      filter,
      layanan: layananParam,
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
        namaLayanan: r.catatan || r.url,
        singkatan: r.singkatan || null,
        kategori: r.kategori || null,
        alamatKantor: r.alamatKantor || 'Kabupaten Purwakarta, Jawa Barat',
        url: r.url,
        layanan: r.layanan,
        deskripsi:
          r.deskripsi ||
          `Aplikasi ${r.layanan.toLowerCase()} milik ${r.namaAplikasi} Kabupaten Purwakarta.`,
        catatan: r.catatan || null,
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
        `SELECT k.nama_aplikasi AS namaAplikasi, k.url, k.catatan, k.layanan, o.singkatan
         FROM katalog_aplikasi k LEFT JOIN opd o ON o.id = k.opd_id`
      );
      const list = [];
      for (const c of cands) {
        list.push({
          label: c.catatan || c.url,
          query: c.catatan || c.url,
          sub: c.singkatan || c.layanan,
          keywords: [c.url, c.namaAplikasi, c.singkatan || ''],
        });
        list.push({
          label: c.namaAplikasi,
          query: c.namaAplikasi,
          sub: 'Instansi',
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
