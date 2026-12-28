import pool from '../config/db.js';
import { escapeLike } from '../middleware/adminSecurity.js';
import { findFuzzySuggestions } from '../utils/fuzzySuggest.js';

function parseKecamatan(query) {
  if (query.none === '1' || query.none === 'true') {
    return { mode: 'none', items: [] };
  }
  const raw = query.kecamatan;
  if (raw === undefined || raw === null) {
    return { mode: 'all', items: [] };
  }
  const list = Array.isArray(raw) ? raw : [raw];
  const items = list.map((v) => String(v).trim()).filter(Boolean).slice(0, 200);
  if (items.length === 0) {
    return { mode: 'all', items: [] };
  }
  return { mode: 'filter', items };
}

function buildDesaConditions({ filter, search = '' }) {
  const conditions = [];
  const params = [];

  if (filter.mode === 'filter') {
    conditions.push(`kecamatan IN (${filter.items.map(() => '?').join(',')})`);
    params.push(...filter.items);
  }

  const q = String(search || '').trim().slice(0, 120);
  if (q) {
    conditions.push(
      `(kecamatan LIKE ? OR nama_desa LIKE ? OR domain_desa LIKE ? OR COALESCE(pic_nama, '') LIKE ?)`
    );
    const like = `%${escapeLike(q)}%`;
    params.push(like, like, like, like);
  }

  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

function resolveDesaPic(r) {
  if (r.picNama) {
    return {
      picNama: r.picNama,
      picJabatan: r.picJabatan || 'Operator SID & Website Desa',
      picKontak: r.picKontak || '-',
      picEmail: r.picEmail || '-',
      picSource: 'terdaftar',
    };
  }
  return {
    picNama: null,
    picJabatan: 'Operator SID & Website Desa',
    picKontak: null,
    picEmail: null,
    picSource: 'dummy',
  };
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
    const search = String(req.query.search || '').trim().slice(0, 120);
    const filter = parseKecamatan(req.query);

    if (filter.mode === 'none') {
      return res.json({
        kpi: { totalKecamatan: 0, totalDesa: 0 },
        sebaranKecamatan: [],
      });
    }

    const full = buildDesaConditions({ filter, search });

    const [[kpiRow]] = await pool.query(
      `
      SELECT
        COUNT(DISTINCT kecamatan) AS totalKecamatan,
        COUNT(*) AS totalDesa
      FROM desa_domains
      ${full.whereSql}
      `,
      full.params
    );

    const [kecRows] = await pool.query(
      `
      SELECT
        kecamatan,
        COUNT(*) AS totalDesa
      FROM desa_domains
      ${full.whereSql}
      GROUP BY kecamatan
      ORDER BY totalDesa DESC, kecamatan ASC
      `,
      full.params
    );

    const totalDesa = Number(kpiRow?.totalDesa || 0);

    res.json({
      kpi: {
        totalKecamatan: Number(kpiRow?.totalKecamatan || 0),
        totalDesa,
      },
      sebaranKecamatan: kecRows.map((r) => {
        const td = Number(r.totalDesa || 0);
        return {
          kecamatan: r.kecamatan,
          totalDesa: td,
          persen: totalDesa > 0 ? Number(((td / totalDesa) * 100).toFixed(1)) : 0,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
}

export async function getDesaList(req, res, next) {
  try {
    const search = String(req.query.search || '').trim().slice(0, 120);
    const page = Math.max(1, Number(req.query.page || 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25) || 25));
    const offset = (page - 1) * limit;

    const filter = parseKecamatan(req.query);
    if (filter.mode === 'none') {
      return res.json({ rows: [], total: 0, page, limit, from: 0, to: 0 });
    }

    const { whereSql, params } = buildDesaConditions({ filter, search });

    const [[countRow]] = await pool.query(
      `SELECT COUNT(*) AS total FROM desa_domains ${whereSql}`,
      params
    );
    const total = Number(countRow?.total || 0);

    const [rawRows] = await pool.query(
      `
      SELECT
        id,
        kecamatan,
        nama_desa AS namaDesa,
        domain_desa AS domainDesa,
        keterangan,
        catatan,
        pic_nama AS picNama,
        pic_jabatan AS picJabatan,
        pic_kontak AS picKontak,
        pic_email AS picEmail,
        updated_at AS updatedAt
      FROM desa_domains
      ${whereSql}
      ORDER BY kecamatan ASC, nama_desa ASC
      LIMIT ? OFFSET ?
      `,
      [...params, limit, offset]
    );

    const rows = rawRows.map((r) => {
      const pic = resolveDesaPic(r);
      return {
        id: r.id,
        kecamatan: r.kecamatan,
        namaDesa: r.namaDesa,
        domainDesa: r.domainDesa,
        keterangan: r.keterangan,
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
      const [cands] = await pool.query('SELECT nama_desa AS namaDesa, kecamatan, domain_desa AS domainDesa FROM desa_domains');
      const list = [];
      for (const c of cands) {
        list.push({
          label: `Desa ${c.namaDesa}`,
          query: c.namaDesa,
          sub: `Kec. ${c.kecamatan}`,
          keywords: [c.domainDesa, c.kecamatan],
        });
        list.push({
          label: `Kecamatan ${c.kecamatan}`,
          query: c.kecamatan,
          sub: 'Kecamatan',
          keywords: [c.kecamatan],
        });
      }
      suggestions = findFuzzySuggestions(rawSearch, list, 4);
    }

    res.json({ rows, total, page, limit, from, to, suggestions });
  } catch (err) {
    next(err);
  }
}
