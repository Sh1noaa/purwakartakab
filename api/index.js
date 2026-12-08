import {
  OPD_LIST,
  SUBDOMAIN_APPS_BY_OPD,
  SERVER_IPS,
  KATALOG_FEATURED_ROWS,
  KECAMATAN_DESA_SAMPLE,
} from '../server/src/scripts/seedData.js';

// Bangun dataset in-memory yang identik dengan seed MySQL Laragon
// sehingga deployment Vercel langsung berjalan 100% interaktif tanpa memerlukan MySQL lokal.
function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, '').trim();
}

function buildDataset() {
  const opds = OPD_LIST.map((item, idx) => ({
    id: idx + 1,
    namaOpd: item.nama,
    singkatan: item.singkatan,
    kategori: item.kategori,
    mainDomain: item.mainDomain,
  }));
  const opdByName = new Map(opds.map((o) => [o.namaOpd, o]));

  // 1. Subdomains (37 WEBSITE + 109 APLIKASI; 144 distinct domain_name)
  const subdomains = [];
  let subId = 1;
  for (const o of opds) {
    subdomains.push({
      id: subId++,
      opdId: o.id,
      namaOpd: o.namaOpd,
      singkatan: o.singkatan,
      domainName: o.mainDomain,
      keterangan: 'WEBSITE',
      isMainDomain: 1,
      status: 'Aktif',
    });
  }

  const mainSet = new Set(OPD_LIST.map((o) => o.mainDomain));
  const rawApps = [];
  for (const [opdNama, domains] of Object.entries(SUBDOMAIN_APPS_BY_OPD)) {
    const o = opdByName.get(opdNama);
    if (!o) continue;
    for (const dom of domains) {
      if (!mainSet.has(dom)) {
        rawApps.push({ opd: o, domainName: dom });
      }
    }
  }
  const apps = rawApps.slice(0, 107);
  apps.push({ opd: opdByName.get('BADAN PENANGGULANGAN BENCANA DAERAH'), domainName: 'bpbd.purwakartakab.go.id' });
  apps.push({ opd: opdByName.get('DINAS PEMADAM KEBAKARAN DAN PENYELAMATAN'), domainName: 'damkar.purwakartakab.go.id' });

  for (const a of apps) {
    if (!a.opd) continue;
    subdomains.push({
      id: subId++,
      opdId: a.opd.id,
      namaOpd: a.opd.namaOpd,
      singkatan: a.opd.singkatan,
      domainName: a.domainName,
      keterangan: 'APLIKASI',
      isMainDomain: 0,
      status: 'Aktif',
    });
  }

  // 2. Katalog Aplikasi (37 OPD, 144 URL: 105 Aktif, 39 Mati, 18 Server IP)
  const katalog = [];
  const usedUrls = new Set();
  let katId = 1;
  for (const row of KATALOG_FEATURED_ROWS) {
    katalog.push({
      id: katId++,
      namaAplikasi: row.nama,
      url: row.url,
      layanan: row.layanan,
      status: row.status,
      serverIp: row.server_ip,
      lokasiServer: row.lokasi,
    });
    usedUrls.add(row.url);
  }

  const candidates = [];
  for (const o of OPD_LIST) {
    candidates.push({ nama: o.nama, url: o.mainDomain, layanan: 'Layanan Publik' });
  }
  for (const [opdNama, domains] of Object.entries(SUBDOMAIN_APPS_BY_OPD)) {
    domains.forEach((d, idx) => {
      candidates.push({
        nama: opdNama,
        url: d,
        layanan: idx % 3 === 1 ? 'Layanan Administrasi' : 'Layanan Publik',
      });
    });
  }

  let serverIdx = 0;
  for (const cand of candidates) {
    if (katalog.length >= 144) break;
    if (usedUrls.has(cand.url)) continue;
    const matiCount = katalog.filter((r) => r.status === 'Mati').length;
    const needMati = 39 - matiCount;
    const remaining = 144 - katalog.length;
    let status = 'Aktif';
    if (needMati >= remaining) status = 'Mati';
    else if (needMati > 0 && katalog.length % 4 === 3 && !mainSet.has(cand.url)) status = 'Mati';

    const ip = status === 'Mati' && matiCount % 6 === 0
      ? '-'
      : SERVER_IPS[serverIdx++ % SERVER_IPS.length];
    const lokasi = ip.startsWith('163.53.') || ip.startsWith('202.') ? 'Luar Diskominfo' : 'Diskominfo';

    katalog.push({
      id: katId++,
      namaAplikasi: cand.nama,
      url: cand.url,
      layanan: cand.layanan,
      status,
      serverIp: ip,
      lokasiServer: lokasi,
    });
    usedUrls.add(cand.url);
  }

  // 3. Desa.id (17 Kecamatan, 133 Desa)
  const desa = [];
  const seenDesa = new Set();
  let dId = 1;
  let dIdx = 0;
  for (const group of KECAMATAN_DESA_SAMPLE) {
    for (const namaDesa of group.desa) {
      let domain = `${slugify(namaDesa)}.desa.id`;
      if (seenDesa.has(domain)) domain = `${slugify(namaDesa)}-${slugify(group.kecamatan)}.desa.id`;
      seenDesa.add(domain);
      const mod = dIdx % 10;
      const status = mod < 7 ? 'Aktif' : mod < 9 ? 'Belum Aktif' : 'Mati';
      desa.push({
        id: dId++,
        kecamatan: group.kecamatan,
        namaDesa: namaDesa.toUpperCase(),
        domainDesa: domain,
        status,
        keterangan: status === 'Aktif' ? 'WEBSITE DESA' : status === 'Belum Aktif' ? 'PROSES AKTIVASI' : 'TIDAK AKTIF',
      });
      dIdx++;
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

  // Healthcheck (minimal, tanpa informasi internal)
  if (pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, status: 'healthy' });
  }

  // ==========================================
  // 1. /api/subdomains/*
  // ==========================================
  if (pathname === '/api/subdomains/filters') {
    const countMap = new Map();
    for (const s of DATA.subdomains) {
      countMap.set(s.opdId, (countMap.get(s.opdId) || 0) + 1);
    }
    const items = [...DATA.opds]
      .sort((a, b) => a.namaOpd.localeCompare(b.namaOpd))
      .map((o) => ({
        id: o.id,
        namaOpd: o.namaOpd,
        singkatan: o.singkatan,
        kategori: o.kategori,
        totalItem: countMap.get(o.id) || 0,
      }));
    return sendJson(res, 200, { items });
  }

  if (pathname === '/api/subdomains/summary' || pathname === '/api/subdomains/list') {
    const isNone = sp.get('none') === '1' || sp.get('none') === 'true';
    const rawIds = sp.getAll('opdId').flatMap((s) => s.split(',')).map(Number).filter((n) => Number.isInteger(n) && n > 0);
    const idSet = rawIds.length > 0 ? new Set(rawIds) : null;

    let filtered = isNone ? [] : DATA.subdomains.filter((s) => !idSet || idSet.has(s.opdId));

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

      const chart = Array.from(byOpd.values())
        .sort((a, b) => b.totalSubdomain - a.totalSubdomain || b.totalDomain - a.totalDomain || a.namaOpd.localeCompare(b.namaOpd))
        .slice(0, 10);

      return sendJson(res, 200, {
        kpi: {
          totalOpd: opdSet.size,
          totalRows: filtered.length,
          totalKeseluruhan: domSet.size,
          totalDomain,
          totalSubdomain,
        },
        chart,
      });
    }

    const type = (sp.get('type') || 'all').toLowerCase();
    const search = (sp.get('search') || '').trim().toLowerCase();
    if (type === 'domain' || type === 'website') filtered = filtered.filter((s) => s.keterangan === 'WEBSITE');
    else if (type === 'subdomain' || type === 'aplikasi') filtered = filtered.filter((s) => s.keterangan === 'APLIKASI');

    if (search) {
      filtered = filtered.filter(
        (s) =>
          s.namaOpd.toLowerCase().includes(search) ||
          s.domainName.toLowerCase().includes(search) ||
          s.keterangan.toLowerCase().includes(search)
      );
    }

    filtered.sort((a, b) => a.opdId - b.opdId || a.isMainDomain - b.isMainDomain || a.id - b.id);
    return sendJson(res, 200, paginate(filtered, sp.get('page'), sp.get('limit')));
  }

  // ==========================================
  // 2. /api/katalog/*
  // ==========================================
  if (pathname === '/api/katalog/filters') {
    const counts = new Map();
    for (const k of DATA.katalog) {
      counts.set(k.namaAplikasi, (counts.get(k.namaAplikasi) || 0) + 1);
    }
    const items = Array.from(counts.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([namaAplikasi, totalUrl]) => ({ namaAplikasi, totalUrl }));
    return sendJson(res, 200, { items });
  }

  if (pathname === '/api/katalog/summary' || pathname === '/api/katalog/list') {
    const isNone = sp.get('none') === '1' || sp.get('none') === 'true';
    const names = sp.getAll('nama').map((v) => v.trim()).filter(Boolean);
    const nameSet = names.length > 0 ? new Set(names) : null;

    let filtered = isNone ? [] : DATA.katalog.filter((k) => !nameSet || nameSet.has(k.namaAplikasi));

    if (pathname === '/api/katalog/summary') {
      const appSet = new Set();
      const srvSet = new Set();
      let totalAktif = 0;
      let totalMati = 0;
      const lokasiMap = new Map();
      const layananMap = new Map();
      const serverMap = new Map();
      const matiOpdMap = new Map();

      for (const k of filtered) {
        appSet.add(k.namaAplikasi);
        const ip = (k.serverIp || '').trim();
        if (ip && ip !== '-') srvSet.add(ip);
        if (k.status === 'Aktif') totalAktif++;
        else totalMati++;

        const loc = lokasiMap.get(k.lokasiServer) || { lokasi: k.lokasiServer, total: 0, aktif: 0, mati: 0 };
        loc.total++;
        if (k.status === 'Aktif') loc.aktif++;
        else loc.mati++;
        lokasiMap.set(k.lokasiServer, loc);

        const lay = layananMap.get(k.layanan) || { layanan: k.layanan, total: 0, aktif: 0, mati: 0 };
        lay.total++;
        if (k.status === 'Aktif') lay.aktif++;
        else lay.mati++;
        layananMap.set(k.layanan, lay);

        if (ip && ip !== '-') {
          const srv = serverMap.get(ip) || { serverIp: ip, lokasi: k.lokasiServer, total: 0, aktif: 0, mati: 0 };
          srv.total++;
          if (k.status === 'Aktif') srv.aktif++;
          else srv.mati++;
          serverMap.set(ip, srv);
        }

        if (k.status === 'Mati') {
          matiOpdMap.set(k.namaAplikasi, (matiOpdMap.get(k.namaAplikasi) || 0) + 1);
        }
      }

      return sendJson(res, 200, {
        kpi: {
          totalAplikasi: appSet.size,
          totalUrl: filtered.length,
          totalServer: srvSet.size,
          totalAktif,
          totalMati,
        },
        byLokasi: Array.from(lokasiMap.values()).sort((a, b) => b.total - a.total),
        byLayanan: Array.from(layananMap.values()).sort((a, b) => b.total - a.total),
        topServers: Array.from(serverMap.values())
          .sort((a, b) => b.total - a.total || a.serverIp.localeCompare(b.serverIp))
          .slice(0, 6),
        topMatiOpd: Array.from(matiOpdMap.entries())
          .map(([namaAplikasi, totalMati]) => ({ namaAplikasi, totalMati }))
          .sort((a, b) => b.totalMati - a.totalMati || a.namaAplikasi.localeCompare(b.namaAplikasi))
          .slice(0, 4),
      });
    }

    const status = (sp.get('status') || 'all').trim().toLowerCase();
    const layanan = (sp.get('layanan') || 'all').trim();
    const serverIp = (sp.get('serverIp') || '').trim();
    const search = (sp.get('search') || '').trim().toLowerCase();

    if (status === 'aktif') filtered = filtered.filter((k) => k.status === 'Aktif');
    else if (status === 'mati') filtered = filtered.filter((k) => k.status === 'Mati');
    if (['Layanan Publik', 'Layanan Administrasi'].includes(layanan)) {
      filtered = filtered.filter((k) => k.layanan === layanan);
    }
    if (serverIp) filtered = filtered.filter((k) => (k.serverIp || '').trim() === serverIp);
    if (search) {
      filtered = filtered.filter(
        (k) =>
          k.namaAplikasi.toLowerCase().includes(search) ||
          k.url.toLowerCase().includes(search) ||
          k.layanan.toLowerCase().includes(search) ||
          k.serverIp.toLowerCase().includes(search) ||
          k.lokasiServer.toLowerCase().includes(search)
      );
    }

    return sendJson(res, 200, paginate(filtered, sp.get('page'), sp.get('limit')));
  }

  // ==========================================
  // 3. /api/desa/*
  // ==========================================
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
    const kecs = sp.getAll('kecamatan').map((v) => v.trim()).filter(Boolean);
    const kecSet = kecs.length > 0 ? new Set(kecs) : null;

    let filtered = isNone ? [] : DATA.desa.filter((d) => !kecSet || kecSet.has(d.kecamatan));

    if (pathname === '/api/desa/summary') {
      const kecMap = new Map();
      const statusMap = new Map();
      let totalAktif = 0;
      let totalBelumAktif = 0;
      let totalMati = 0;

      for (const d of filtered) {
        if (d.status === 'Aktif') totalAktif++;
        else if (d.status === 'Belum Aktif') totalBelumAktif++;
        else totalMati++;

        const k = kecMap.get(d.kecamatan) || { kecamatan: d.kecamatan, totalDesa: 0, totalAktif: 0 };
        k.totalDesa++;
        if (d.status === 'Aktif') k.totalAktif++;
        kecMap.set(d.kecamatan, k);

        statusMap.set(d.status, (statusMap.get(d.status) || 0) + 1);
      }

      const totalDesa = filtered.length;
      const presentaseKecamatan = Array.from(kecMap.values())
        .map((r) => ({
          ...r,
          persen: r.totalDesa > 0 ? Number(((r.totalAktif / r.totalDesa) * 100).toFixed(1)) : 0,
        }))
        .sort((a, b) => b.persen - a.persen || b.totalAktif - a.totalAktif || a.kecamatan.localeCompare(b.kecamatan));

      const presentaseDesa = Array.from(statusMap.entries())
        .map(([name, value]) => ({
          name,
          value,
          persen: totalDesa > 0 ? Number(((value / totalDesa) * 100).toFixed(1)) : 0,
        }))
        .sort((a, b) => b.value - a.value);

      return sendJson(res, 200, {
        kpi: {
          totalKecamatan: kecMap.size,
          totalDesa,
          totalAktif,
          totalBelumAktif,
          totalMati,
        },
        presentaseKecamatan,
        presentaseDesa,
      });
    }

    const status = (sp.get('status') || 'all').trim();
    const search = (sp.get('search') || '').trim().toLowerCase();
    if (['Aktif', 'Belum Aktif', 'Mati'].includes(status)) {
      filtered = filtered.filter((d) => d.status === status);
    }
    if (search) {
      filtered = filtered.filter(
        (d) =>
          d.kecamatan.toLowerCase().includes(search) ||
          d.namaDesa.toLowerCase().includes(search) ||
          d.domainDesa.toLowerCase().includes(search) ||
          d.status.toLowerCase().includes(search)
      );
    }

    filtered.sort((a, b) => a.kecamatan.localeCompare(b.kecamatan) || a.namaDesa.localeCompare(b.namaDesa));
    return sendJson(res, 200, paginate(filtered, sp.get('page'), sp.get('limit')));
  }

  return sendJson(res, 404, { ok: false, message: 'Endpoint API tidak ditemukan' });
}
