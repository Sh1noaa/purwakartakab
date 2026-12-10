import pool from '../config/db.js';
import { generateDummyDesaPic } from '../utils/picDummy.js';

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

function buildDesaConditions({ filter, status = 'all', search = '' }) {
  const conditions = [];
  const params = [];

  if (filter.mode === 'filter') {
    conditions.push(`kecamatan IN (${filter.items.map(() => '?').join(',')})`);
    params.push(...filter.items);
  }

  const st = String(status || 'all').trim();
  if (['Aktif', 'Belum Aktif', 'Mati'].includes(st)) {
    conditions.push(`status = ?`);
    params.push(st);
  }

  const q = String(search || '').trim().slice(0, 120);
  if (q) {
    conditions.push(
      `(kecamatan LIKE ? OR nama_desa LIKE ? OR domain_desa LIKE ? OR status LIKE ? OR COALESCE(pic_nama, '') LIKE ?)`
    );
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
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
  const dummy = generateDummyDesaPic(r.namaDesa, r.kecamatan);
  return {
    picNama: dummy.pic_nama,
    picJabatan: dummy.pic_jabatan,
    picKontak: dummy.pic_kontak,
    picEmail: dummy.pic_email,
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
    const statusParam = String(req.query.status || 'all').trim();
    const search = String(req.query.search || '').trim().slice(0, 120);
    const filter = parseKecamatan(req.query);

    if (filter.mode === 'none') {
      return res.json({
        kpi: { totalKecamatan: 0, totalDesa: 0, totalAktif: 0, totalBelumAktif: 0, totalMati: 0 },
        tabCounts: { all: 0, Aktif: 0, 'Belum Aktif': 0, Mati: 0 },
        presentaseKecamatan: [],
        presentaseDesa: [],
      });
    }

    const full = buildDesaConditions({ filter, status: statusParam, search });
    const baseNoStatus = buildDesaConditions({ filter, status: 'all', search });

    const [[kpiRow]] = await pool.query(
      `
      SELECT
        COUNT(DISTINCT kecamatan) AS totalKecamatan,
        COUNT(*) AS totalDesa,
        COALESCE(SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END), 0) AS totalAktif,
        COALESCE(SUM(CASE WHEN status = 'Belum Aktif' THEN 1 ELSE 0 END), 0) AS totalBelumAktif,
        COALESCE(SUM(CASE WHEN status = 'Mati' THEN 1 ELSE 0 END), 0) AS totalMati
      FROM desa_domains
      ${full.whereSql}
      `,
      full.params
    );

    const [[tabRow]] = await pool.query(
      `
      SELECT
        COUNT(*) AS totalAll,
        COALESCE(SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END), 0) AS totalAktif,
        COALESCE(SUM(CASE WHEN status = 'Belum Aktif' THEN 1 ELSE 0 END), 0) AS totalBelumAktif,
        COALESCE(SUM(CASE WHEN status = 'Mati' THEN 1 ELSE 0 END), 0) AS totalMati
      FROM desa_domains
      ${baseNoStatus.whereSql}
      `,
      baseNoStatus.params
    );

    // Hitung total desa per kecamatan (tanpa filter status) untuk menghitung proporsi saat status difilter
    const [baseKecRows] = await pool.query(
      `
      SELECT kecamatan, COUNT(*) AS totalKecamatanDesa
      FROM desa_domains
      ${baseNoStatus.whereSql}
      GROUP BY kecamatan
      `,
      baseNoStatus.params
    );
    const totalPerKecMap = new Map(baseKecRows.map((r) => [r.kecamatan, Number(r.totalKecamatanDesa || 0)]));

    const [kecRows] = await pool.query(
      `
      SELECT
        kecamatan,
        COUNT(*) AS matchedDesa,
        COALESCE(SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END), 0) AS totalAktif
      FROM desa_domains
      ${full.whereSql}
      GROUP BY kecamatan
      `,
      full.params
    );

    const isStatusFiltered = ['Aktif', 'Belum Aktif', 'Mati'].includes(statusParam);
    const presentaseKecamatan = kecRows
      .map((r) => {
        const matched = Number(r.matchedDesa || 0);
        const totalInKec = totalPerKecMap.get(r.kecamatan) || matched;
        const numerator = isStatusFiltered ? matched : Number(r.totalAktif || 0);
        const persen = totalInKec > 0 ? Number(((numerator / totalInKec) * 100).toFixed(1)) : 0;
        return {
          kecamatan: r.kecamatan,
          totalDesa: totalInKec,
          matchedDesa: matched,
          totalAktif: Number(r.totalAktif || 0),
          persen,
        };
      })
      .sort((a, b) => b.persen - a.persen || b.matchedDesa - a.matchedDesa || a.kecamatan.localeCompare(b.kecamatan));

    const [statusRows] = await pool.query(
      `
      SELECT
        status AS name,
        COUNT(*) AS value
      FROM desa_domains
      ${full.whereSql}
      GROUP BY status
      ORDER BY value DESC
      `,
      full.params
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
      tabCounts: {
        all: Number(tabRow?.totalAll || 0),
        Aktif: Number(tabRow?.totalAktif || 0),
        'Belum Aktif': Number(tabRow?.totalBelumAktif || 0),
        Mati: Number(tabRow?.totalMati || 0),
      },
      presentaseKecamatan,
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

    const { whereSql, params } = buildDesaConditions({ filter, status: statusParam, search });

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
        status,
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
        status: r.status,
        keterangan: r.keterangan,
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
