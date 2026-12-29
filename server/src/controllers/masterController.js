import pool from '../config/db.js';
import { findFuzzySuggestions } from '../utils/fuzzySuggest.js';

const VALID_JENIS = new Set(['OPD', 'Kecamatan', 'Kelurahan', 'Desa', 'Puskesmas']);

function escapeLike(str = '') {
  return String(str).replace(/[\\%_]/g, (m) => `\\${m}`);
}

function parsePagination(query = {}, defaultLimit = 25, maxLimit = 200) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(maxLimit, Math.max(1, rawLimit));
  return { page, limit, offset: (page - 1) * limit };
}

function toTitleCase(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function normKey(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function attachDirectoryLinks(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return rows;

  const [[subRows], [katRows], [desaRows]] = await Promise.all([
    pool.query(`
      SELECT o.nama_opd AS namaOpd, o.singkatan, COUNT(s.id) AS cnt
      FROM opd o
      LEFT JOIN subdomains s ON s.opd_id = o.id
      GROUP BY o.id
    `),
    pool.query(`
      SELECT k.nama_aplikasi AS namaAplikasi, COUNT(k.id) AS cnt, MAX(o.singkatan) AS singkatan
      FROM katalog_aplikasi k
      LEFT JOIN opd o ON o.id = k.opd_id
      GROUP BY k.nama_aplikasi
    `),
    pool.query(`
      SELECT kecamatan, COUNT(id) AS cnt
      FROM desa_domains
      GROUP BY kecamatan
    `),
  ]);

  const subByKey = new Map();
  for (const r of subRows) {
    const cnt = Number(r.cnt || 0);
    if (cnt <= 0) continue;
    const entry = { count: cnt, query: r.singkatan || r.namaOpd };
    if (r.singkatan) subByKey.set(normKey(r.singkatan), entry);
    if (r.namaOpd) subByKey.set(normKey(r.namaOpd), entry);
  }

  const katByKey = new Map();
  for (const r of katRows) {
    const cnt = Number(r.cnt || 0);
    if (cnt <= 0) continue;
    const entry = { count: cnt, query: r.singkatan || r.namaAplikasi };
    if (r.singkatan) katByKey.set(normKey(r.singkatan), entry);
    if (r.namaAplikasi) katByKey.set(normKey(r.namaAplikasi), entry);
  }

  const desaByKec = new Map();
  for (const r of desaRows) {
    const cnt = Number(r.cnt || 0);
    if (cnt <= 0 || !r.kecamatan) continue;
    desaByKec.set(normKey(r.kecamatan), { count: cnt, query: toTitleCase(r.kecamatan) });
  }

  return rows.map((row) => {
    const kSing = normKey(row.singkatan);
    const kNama = normKey(row.namaInstansi);
    const kecClean = normKey(
      String(row.jenis === 'Desa' ? row.subJenis || row.singkatan : row.namaInstansi || '').replace(/^kec(?:amatan)?\.?\s*/i, '')
    );

    const subdomain =
      (kSing && subByKey.get(kSing)) ||
      (kNama && subByKey.get(kNama)) ||
      (kecClean && subByKey.get(normKey(`kec ${kecClean}`))) ||
      { count: 0, query: '' };

    const katalog =
      (kSing && katByKey.get(kSing)) ||
      (kNama && katByKey.get(kNama)) ||
      { count: 0, query: '' };

    let desa = { count: 0, query: '' };
    if (row.jenis === 'Desa') {
      desa = { count: 1, query: String(row.namaInstansi || '').replace(/^Desa\s+/i, '').trim() };
    } else if (row.jenis === 'Kecamatan' && kecClean && desaByKec.has(kecClean)) {
      desa = desaByKec.get(kecClean);
    }

    return {
      ...row,
      links: { subdomain, katalog, desa },
    };
  });
}

// GET /api/master/summary?search=...
export async function getMasterSummary(req, res, next) {
  try {
    const search = String(req.query.search || '').trim();
    const params = [];
    let whereSql = '';
    if (search) {
      whereSql = 'WHERE nama_instansi LIKE ? OR singkatan LIKE ? OR jenis LIKE ? OR sub_jenis LIKE ? OR domain LIKE ?';
      const like = `%${escapeLike(search)}%`;
      params.push(like, like, like, like, like);
    }

    const [groupRows] = await pool.query(
      `SELECT jenis, COUNT(*) AS cnt FROM master_instansi ${whereSql} GROUP BY jenis`,
      params
    );

    const [subJenisRows] = await pool.query(
      `SELECT sub_jenis AS subJenis, COUNT(*) AS cnt
       FROM master_instansi
       WHERE jenis = 'OPD' ${search ? 'AND (nama_instansi LIKE ? OR singkatan LIKE ? OR sub_jenis LIKE ?)' : ''}
       GROUP BY sub_jenis
       ORDER BY cnt DESC, sub_jenis ASC`,
      search ? [`%${escapeLike(search)}%`, `%${escapeLike(search)}%`, `%${escapeLike(search)}%`] : []
    );

    const counts = {
      OPD: 0,
      Kecamatan: 0,
      Kelurahan: 0,
      Desa: 0,
      Puskesmas: 0,
    };

    for (const r of groupRows) {
      if (Object.prototype.hasOwnProperty.call(counts, r.jenis)) {
        counts[r.jenis] = Number(r.cnt || 0);
      }
    }

    // Jika Desa di master_instansi masih 0, tampilkan jumlah real dari tabel desa_domains (133 desa)
    let desaFromDomains = false;
    if (counts.Desa === 0) {
      const desaParams = [];
      let desaWhere = '';
      if (search) {
        desaWhere = 'WHERE nama_desa LIKE ? OR kecamatan LIKE ? OR domain_desa LIKE ?';
        const like = `%${escapeLike(search)}%`;
        desaParams.push(like, like, like);
      }
      const [[desaRow]] = await pool.query(
        `SELECT COUNT(*) AS cnt FROM desa_domains ${desaWhere}`,
        desaParams
      );
      counts.Desa = Number(desaRow?.cnt || 0);
      desaFromDomains = true;
    }

    const totalMasterCore = counts.OPD + counts.Kecamatan + counts.Kelurahan + counts.Puskesmas;
    const totalAll = totalMasterCore + counts.Desa;

    res.json({
      ok: true,
      counts,
      desaFromDomains,
      totalMasterCore,
      totalAll,
      opdBreakdown: subJenisRows.map((r) => ({
        subJenis: r.subJenis,
        count: Number(r.cnt || 0),
      })),
    });
  } catch (err) {
    next(err);
  }
}

// GET
export async function getMasterList(req, res, next) {
  try {
    const rawJenis = String(req.query.jenis || 'all').trim();
    const jenis = VALID_JENIS.has(rawJenis) ? rawJenis : 'all';
    const subJenis = String(req.query.subJenis || 'all').trim();
    const search = String(req.query.search || '').trim();
    const { page, limit, offset } = parsePagination(req.query, 25, 100);

    // Kasus khusus: jika user memilih folder Desa dan master_instansi belum punya entri Desa,
    // ambil daftar desa asli dari tabel desa_domains agar folder Desa tetap informatif.
    if (jenis === 'Desa') {
      const [[masterDesaCount]] = await pool.query(
        "SELECT COUNT(*) AS cnt FROM master_instansi WHERE jenis = 'Desa'"
      );
      if (Number(masterDesaCount?.cnt || 0) === 0) {
        const dParams = [];
        let dWhere = '';
        if (search) {
          dWhere = 'WHERE nama_desa LIKE ? OR kecamatan LIKE ? OR domain_desa LIKE ?';
          const like = `%${escapeLike(search)}%`;
          dParams.push(like, like, like);
        }
        const [[cntRow]] = await pool.query(
          `SELECT COUNT(*) AS total FROM desa_domains ${dWhere}`,
          dParams
        );
        const total = Number(cntRow?.total || 0);
        const [dRows] = await pool.query(
          `SELECT id, nama_desa AS namaDesa, kecamatan, domain_desa AS domainDesa
           FROM desa_domains
           ${dWhere}
           ORDER BY kecamatan ASC, nama_desa ASC
           LIMIT ? OFFSET ?`,
          [...dParams, limit, offset]
        );
        const rows = dRows.map((d, idx) => ({
          id: `desa-${d.id}`,
          urutan: offset + idx + 1,
          namaInstansi: `Desa ${toTitleCase(d.namaDesa)}`,
          singkatan: `KEC. ${String(d.kecamatan || '').toUpperCase()}`,
          jenis: 'Desa',
          subJenis: `Kec. ${toTitleCase(d.kecamatan)}`,
          domainDesa: d.domainDesa,
          source: 'desa_domains',
        }));
        let suggestions = [];
        if (total === 0 && search.length >= 3) {
          const [allDesa] = await pool.query('SELECT nama_desa AS namaDesa, kecamatan FROM desa_domains');
          suggestions = findFuzzySuggestions(
            search,
            allDesa.map((d) => ({
              label: `Desa ${toTitleCase(d.namaDesa)}`,
              query: toTitleCase(d.namaDesa),
              sub: `Kec. ${toTitleCase(d.kecamatan)}`,
              keywords: [d.kecamatan],
            })),
            4
          );
        }
        const enrichedDesaRows = await attachDirectoryLinks(rows);
        return res.json({
          ok: true,
          page,
          limit,
          total,
          from: total === 0 ? 0 : offset + 1,
          to: Math.min(offset + enrichedDesaRows.length, total),
          rows: enrichedDesaRows,
          suggestions,
        });
      }
    }

    const conditions = [];
    const params = [];

    if (jenis !== 'all') {
      conditions.push('jenis = ?');
      params.push(jenis);
    }
    if (subJenis && subJenis !== 'all') {
      conditions.push('sub_jenis = ?');
      params.push(subJenis);
    }
    if (search) {
      conditions.push('(nama_instansi LIKE ? OR singkatan LIKE ? OR jenis LIKE ? OR sub_jenis LIKE ? OR domain LIKE ?)');
      const like = `%${escapeLike(search)}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM master_instansi ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    const [rows] = await pool.query(
      `SELECT
        id,
        urutan,
        nama_instansi AS namaInstansi,
        singkatan,
        jenis,
        sub_jenis AS subJenis,
        domain
       FROM master_instansi
       ${whereSql}
       ORDER BY urutan ASC, id ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    let suggestions = [];
    if (total === 0 && search.length >= 3) {
      const [candMaster] = await pool.query(
        'SELECT nama_instansi AS namaInstansi, singkatan, jenis, sub_jenis AS subJenis FROM master_instansi'
      );
      const candidates = candMaster.map((c) => ({
        label: c.namaInstansi,
        query: c.namaInstansi,
        sub: c.jenis,
        keywords: [c.singkatan || '', c.subJenis || '', c.jenis || ''],
      }));
      if (jenis === 'all' || jenis === 'Desa') {
        const [candDesa] = await pool.query('SELECT nama_desa AS namaDesa, kecamatan FROM desa_domains');
        for (const d of candDesa) {
          candidates.push({
            label: `Desa ${toTitleCase(d.namaDesa)}`,
            query: toTitleCase(d.namaDesa),
            sub: `Kec. ${toTitleCase(d.kecamatan)}`,
            keywords: [d.kecamatan],
          });
        }
      }
      suggestions = findFuzzySuggestions(search, candidates, 4);
    }

    const enrichedRows = await attachDirectoryLinks(rows);

    return res.json({
      ok: true,
      page,
      limit,
      total,
      from: total === 0 ? 0 : offset + 1,
      to: Math.min(offset + enrichedRows.length, total),
      rows: enrichedRows,
      suggestions,
    });
  } catch (err) {
    return next(err);
  }
}
