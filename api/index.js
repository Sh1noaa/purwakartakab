import { KECAMATAN_DESA_SAMPLE } from '../server/src/scripts/seedData.js';
import { REAL_OPD_LIST, REAL_SUBDOMAIN_RECORDS } from '../server/src/scripts/realSubdomainData.js';
import { generateDummyDesaPic } from '../server/src/utils/picDummy.js';

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function buildDataset() {
  const opds = REAL_OPD_LIST.map((item, idx) => {
    const emailSlug = slugify(item.singkatan || item.nama);
    return {
      id: idx + 1,
      code: item.code,
      namaOpd: item.nama,
      singkatan: item.singkatan,
      kategori: item.kategori,
      alamatKantor: item.alamat,
      picNama: item.picNama,
      picJabatan: `PIC Pengelola Layanan ${item.singkatan}`,
      picKontak: item.picKontak || '-',
      picEmail: `pic.${emailSlug}@purwakartakab.go.id`,
      picSource: 'terdaftar',
    };
  });

  const opdByCode = new Map(opds.map((o) => [o.code, o]));

  const subdomains = [];
  const katalog = [];

  REAL_SUBDOMAIN_RECORDS.forEach((r, idx) => {
    const opd = opdByCode.get(r.opdCode);
    if (!opd) return;
    const hostSlug = slugify(r.domain.split('.')[0]);

    const picNama = r.picNama || opd.picNama;
    const picJabatan = r.picNama ? `PIC ${r.namaLayanan.slice(0, 60)}` : opd.picJabatan;
    const picKontak = r.picKontak || opd.picKontak || '-';
    const picEmail = r.picNama ? `admin.${hostSlug}@purwakartakab.go.id` : opd.picEmail;
    const picSource = r.picNama ? 'spesifik' : 'opd';

    subdomains.push({
      id: idx + 1,
      opdId: opd.id,
      namaOpd: opd.namaOpd,
      singkatan: opd.singkatan,
      kategori: opd.kategori,
      alamatKantor: opd.alamatKantor,
      domainName: r.domain,
      namaLayanan: r.namaLayanan,
      keterangan: r.keterangan,
      isMainDomain: r.keterangan === 'WEBSITE' ? 1 : 0,
      deskripsi: r.deskripsi,
      catatan: r.namaLayanan,
      jenisLayanan: r.layanan,
      picNama,
      picJabatan,
      picKontak,
      picEmail,
      picSource,
    });

    katalog.push({
      id: idx + 1,
      opdId: opd.id,
      namaAplikasi: opd.namaOpd,
      namaLayanan: r.namaLayanan,
      singkatan: opd.singkatan,
      kategori: opd.kategori,
      alamatKantor: opd.alamatKantor,
      url: r.domain,
      layanan: r.layanan,
      deskripsi: r.deskripsi,
      catatan: r.namaLayanan,
      picNama,
      picJabatan,
      picKontak,
      picEmail,
      picSource,
    });
  });

  const desa = [];
  const seenDesa = new Set();
  let dId = 1;
  for (const group of KECAMATAN_DESA_SAMPLE) {
    for (const namaDesa of group.desa) {
      const slug = slugify(namaDesa);
      let domain = `${slug}.desa.id`;
      if (seenDesa.has(domain)) domain = `${slug}-${slugify(group.kecamatan)}.desa.id`;
      seenDesa.add(domain);
      const pic = generateDummyDesaPic(namaDesa, group.kecamatan);
      desa.push({
        id: dId++,
        kecamatan: group.kecamatan,
        namaDesa: namaDesa.toUpperCase(),
        domainDesa: domain,
        keterangan: 'WEBSITE DESA',
        catatan: `Website resmi Pemerintah Desa ${namaDesa} Kecamatan ${group.kecamatan}`,
        picNama: pic.pic_nama,
        picJabatan: pic.pic_jabatan,
        picKontak: pic.pic_kontak,
        picEmail: pic.pic_email,
        picSource: 'dummy',
      });
    }
  }

  return { opds, subdomains, katalog, desa };
}

const DATA = buildDataset();

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'public, max-age=30');
  res.end(JSON.stringify(payload));
}

function paginate(items, pageRaw, limitRaw) {
  const page = Math.max(1, Number(pageRaw || 1) || 1);
  const limit = Math.min(1000, Math.max(1, Number(limitRaw || 25) || 25));
  const offset = (page - 1) * limit;
  const rows = items.slice(offset, offset + limit);
  const total = items.length;
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + rows.length, total);
  return { rows, total, page, limit, from, to };
}

export default function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return sendJson(res, 405, { ok: false, message: 'Metode tidak diizinkan' });
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname.replace(/\/+$/, '');
  const sp = url.searchParams;

  if (pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, status: 'healthy' });
  }

  if (pathname === '/api/testimonials') {
    return sendJson(res, 200, {
      ok: true,
      total: 0,
      averageRating: 0,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      recent: [],
    });
  }

  // 1. /api/subdomains/*
  if (pathname === '/api/subdomains/filters') {
    const items = [...DATA.opds]
      .sort((a, b) => a.namaOpd.localeCompare(b.namaOpd))
      .map((o) => {
        const owned = DATA.subdomains.filter((s) => s.opdId === o.id);
        const main = owned.find((s) => s.keterangan === 'WEBSITE');
        return {
          id: o.id,
          namaOpd: o.namaOpd,
          singkatan: o.singkatan,
          kategori: o.kategori,
          mainDomain: main?.domainName || null,
          totalItem: owned.length,
          totalWebsite: owned.filter((s) => s.keterangan === 'WEBSITE').length,
          totalAplikasi: owned.filter((s) => s.keterangan === 'APLIKASI').length,
          alamatKantor: o.alamatKantor,
          picNama: o.picNama,
          picJabatan: o.picJabatan,
          picKontak: o.picKontak,
          picEmail: o.picEmail,
          picSource: o.picSource,
        };
      });
    return sendJson(res, 200, { items });
  }

  if (pathname === '/api/subdomains/summary' || pathname === '/api/subdomains/list') {
    const isNone = sp.get('none') === '1' || sp.get('none') === 'true';
    const rawIds = sp
      .getAll('opdId')
      .flatMap((s) => s.split(','))
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 200);
    const idSet = rawIds.length > 0 ? new Set(rawIds) : null;
    const type = (sp.get('type') || 'all').toLowerCase();
    const search = (sp.get('search') || '').trim().toLowerCase().slice(0, 120);

    let base = isNone ? [] : DATA.subdomains.filter((s) => !idSet || idSet.has(s.opdId));
    if (search) {
      base = base.filter(
        (s) =>
          s.namaOpd.toLowerCase().includes(search) ||
          (s.singkatan || '').toLowerCase().includes(search) ||
          s.domainName.toLowerCase().includes(search) ||
          (s.namaLayanan || '').toLowerCase().includes(search) ||
          s.keterangan.toLowerCase().includes(search) ||
          (s.picNama || '').toLowerCase().includes(search)
      );
    }

    let filtered = base;
    if (type === 'domain' || type === 'website') filtered = base.filter((s) => s.keterangan === 'WEBSITE');
    else if (type === 'subdomain' || type === 'aplikasi') filtered = base.filter((s) => s.keterangan === 'APLIKASI');

    if (pathname === '/api/subdomains/summary') {
      const opdSet = new Set();
      const domSet = new Set();
      let totalDomain = 0;
      let totalSubdomain = 0;
      const byOpd = new Map();

      for (const s of filtered) {
        opdSet.add(s.opdId);
        domSet.add(s.domainName);
        if (s.keterangan === 'WEBSITE') totalDomain++;
        else totalSubdomain++;

        if (!byOpd.has(s.opdId)) {
          byOpd.set(s.opdId, {
            opdId: s.opdId,
            namaOpd: s.namaOpd,
            singkatan: s.singkatan,
            kategori: s.kategori,
            totalAll: 0,
            totalDomain: 0,
            totalSubdomain: 0,
          });
        }
        const entry = byOpd.get(s.opdId);
        entry.totalAll++;
        if (s.keterangan === 'WEBSITE') entry.totalDomain++;
        else entry.totalSubdomain++;
      }

      const chart = Array.from(byOpd.values()).sort((a, b) =>
        type === 'domain' || type === 'website'
          ? b.totalDomain - a.totalDomain || a.namaOpd.localeCompare(b.namaOpd)
          : b.totalSubdomain - a.totalSubdomain || b.totalDomain - a.totalDomain || a.namaOpd.localeCompare(b.namaOpd)
      );

      return sendJson(res, 200, {
        kpi: {
          totalOpd: opdSet.size,
          totalRows: filtered.length,
          totalKeseluruhan: domSet.size,
          totalDomain,
          totalSubdomain,
        },
        tabCounts: {
          all: base.length,
          domain: base.filter((s) => s.keterangan === 'WEBSITE').length,
          subdomain: base.filter((s) => s.keterangan === 'APLIKASI').length,
        },
        chart,
      });
    }

    filtered.sort((a, b) => a.opdId - b.opdId || b.isMainDomain - a.isMainDomain || a.id - b.id);
    return sendJson(res, 200, paginate(filtered, sp.get('page'), sp.get('limit')));
  }

  // 2. /api/katalog/*
  if (pathname === '/api/katalog/filters') {
    const counts = new Map();
    for (const k of DATA.katalog) {
      counts.set(k.namaAplikasi, (counts.get(k.namaAplikasi) || 0) + 1);
    }
    const items = Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([namaAplikasi, totalUrl]) => ({ namaAplikasi, totalUrl }));
    return sendJson(res, 200, { items });
  }

  if (pathname === '/api/katalog/summary' || pathname === '/api/katalog/list') {
    const isNone = sp.get('none') === '1' || sp.get('none') === 'true';
    const names = sp.getAll('nama').map((v) => v.trim()).filter(Boolean).slice(0, 200);
    const nameSet = names.length > 0 ? new Set(names) : null;
    const layanan = (sp.get('layanan') || 'all').trim();
    const search = (sp.get('search') || '').trim().toLowerCase().slice(0, 120);

    let baseLayanan = isNone ? [] : DATA.katalog.filter((k) => !nameSet || nameSet.has(k.namaAplikasi));
    if (search) {
      baseLayanan = baseLayanan.filter(
        (k) =>
          k.namaAplikasi.toLowerCase().includes(search) ||
          k.url.toLowerCase().includes(search) ||
          (k.namaLayanan || '').toLowerCase().includes(search) ||
          k.layanan.toLowerCase().includes(search) ||
          (k.picNama || '').toLowerCase().includes(search)
      );
    }

    const filtered = ['Layanan Publik', 'Layanan Administrasi'].includes(layanan)
      ? baseLayanan.filter((k) => k.layanan === layanan)
      : baseLayanan;

    if (pathname === '/api/katalog/summary') {
      const appSet = new Set();
      let totalPublik = 0;
      let totalAdministrasi = 0;
      const layananMap = new Map();
      const kategoriMap = new Map();
      const instansiMap = new Map();

      for (const k of filtered) {
        appSet.add(k.namaAplikasi);
        if (k.layanan === 'Layanan Publik') totalPublik++;
        else totalAdministrasi++;

        const lay = layananMap.get(k.layanan) || { layanan: k.layanan, total: 0 };
        lay.total++;
        layananMap.set(k.layanan, lay);

        const katKey = k.kategori || 'LAINNYA';
        const kat = kategoriMap.get(katKey) || { kategori: katKey, total: 0 };
        kat.total++;
        kategoriMap.set(katKey, kat);

        const inst = instansiMap.get(k.namaAplikasi) || {
          namaAplikasi: k.namaAplikasi,
          singkatan: k.singkatan,
          total: 0,
          publik: 0,
          administrasi: 0,
        };
        inst.total++;
        if (k.layanan === 'Layanan Publik') inst.publik++;
        else inst.administrasi++;
        instansiMap.set(k.namaAplikasi, inst);
      }

      return sendJson(res, 200, {
        kpi: {
          totalAplikasi: appSet.size,
          totalUrl: filtered.length,
          totalPublik,
          totalAdministrasi,
        },
        tabCounts: {
          all: baseLayanan.length,
          publik: baseLayanan.filter((k) => k.layanan === 'Layanan Publik').length,
          administrasi: baseLayanan.filter((k) => k.layanan === 'Layanan Administrasi').length,
        },
        byLayanan: Array.from(layananMap.values()).sort((a, b) => b.total - a.total),
        byKategori: Array.from(kategoriMap.values()).sort((a, b) => b.total - a.total),
        topInstansi: Array.from(instansiMap.values()).sort(
          (a, b) => b.total - a.total || a.namaAplikasi.localeCompare(b.namaAplikasi)
        ),
      });
    }

    return sendJson(res, 200, paginate(filtered, sp.get('page'), sp.get('limit')));
  }

  // 3. /api/desa/*
  if (pathname === '/api/desa/filters') {
    const counts = new Map();
    for (const d of DATA.desa) {
      counts.set(d.kecamatan, (counts.get(d.kecamatan) || 0) + 1);
    }
    const items = Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([kecamatan, totalDesa]) => ({ kecamatan, totalDesa }));
    return sendJson(res, 200, { items });
  }

  if (pathname === '/api/desa/summary' || pathname === '/api/desa/list') {
    const isNone = sp.get('none') === '1' || sp.get('none') === 'true';
    const kecs = sp.getAll('kecamatan').map((v) => v.trim()).filter(Boolean).slice(0, 200);
    const kecSet = kecs.length > 0 ? new Set(kecs) : null;
    const search = (sp.get('search') || '').trim().toLowerCase().slice(0, 120);

    let filtered = isNone ? [] : DATA.desa.filter((d) => !kecSet || kecSet.has(d.kecamatan));
    if (search) {
      filtered = filtered.filter(
        (d) =>
          d.kecamatan.toLowerCase().includes(search) ||
          d.namaDesa.toLowerCase().includes(search) ||
          d.domainDesa.toLowerCase().includes(search) ||
          (d.picNama || '').toLowerCase().includes(search)
      );
    }

    if (pathname === '/api/desa/summary') {
      const kecMap = new Map();
      for (const d of filtered) {
        const k = kecMap.get(d.kecamatan) || { kecamatan: d.kecamatan, totalDesa: 0 };
        k.totalDesa++;
        kecMap.set(d.kecamatan, k);
      }

      const totalDesa = filtered.length;
      const sebaranKecamatan = Array.from(kecMap.values())
        .map((r) => ({
          ...r,
          persen: totalDesa > 0 ? Number(((r.totalDesa / totalDesa) * 100).toFixed(1)) : 0,
        }))
        .sort((a, b) => b.totalDesa - a.totalDesa || a.kecamatan.localeCompare(b.kecamatan));

      return sendJson(res, 200, {
        kpi: {
          totalKecamatan: kecMap.size,
          totalDesa,
        },
        sebaranKecamatan,
      });
    }

    filtered.sort((a, b) => a.kecamatan.localeCompare(b.kecamatan) || a.namaDesa.localeCompare(b.namaDesa));
    return sendJson(res, 200, paginate(filtered, sp.get('page'), sp.get('limit')));
  }

  return sendJson(res, 404, { ok: false, message: 'Endpoint API tidak ditemukan' });
}
