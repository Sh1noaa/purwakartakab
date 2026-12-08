const API_BASE = '/api';

async function fetchJson(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.message) message = errBody.message;
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }
  return res.json();
}

export function getHealth(signal) {
  return fetchJson(`${API_BASE}/health`, signal);
}

// ==========================================
// Halaman 1: Data Subdomain Purwakarta
// ==========================================
function buildOpdParams(selectedIds, allCount, extra = {}) {
  const params = new URLSearchParams();
  if (allCount > 0 && selectedIds.length === 0) {
    params.set('none', '1');
  } else if (allCount > 0 && selectedIds.length < allCount) {
    params.set('opdId', selectedIds.join(','));
  }
  Object.entries(extra).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  });
  return params.toString();
}

export function getSubdomainFilters(signal) {
  return fetchJson(`${API_BASE}/subdomains/filters`, signal);
}

export function getSubdomainSummary(selectedIds, allCount, signal) {
  const qs = buildOpdParams(selectedIds, allCount);
  return fetchJson(`${API_BASE}/subdomains/summary${qs ? `?${qs}` : ''}`, signal);
}

export function getSubdomainList({ type = 'all', selectedIds, allCount, page = 1, limit = 100, search = '' }, signal) {
  const qs = buildOpdParams(selectedIds, allCount, { type, page, limit, search });
  return fetchJson(`${API_BASE}/subdomains/list?${qs}`, signal);
}

// ==========================================
// Halaman 2: Katalog Aplikasi Kab. Purwakarta
// ==========================================
function buildMultiStringParams(paramKey, selectedItems, allCount, extra = {}) {
  const params = new URLSearchParams();
  if (allCount > 0 && selectedItems.length === 0) {
    params.set('none', '1');
  } else if (allCount > 0 && selectedItems.length < allCount) {
    selectedItems.forEach((item) => params.append(paramKey, item));
  }
  Object.entries(extra).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  });
  return params.toString();
}

export function getKatalogFilters(signal) {
  return fetchJson(`${API_BASE}/katalog/filters`, signal);
}

export function getKatalogSummary(selectedNames, allCount, signal) {
  const qs = buildMultiStringParams('nama', selectedNames, allCount);
  return fetchJson(`${API_BASE}/katalog/summary${qs ? `?${qs}` : ''}`, signal);
}

export function getKatalogList(
  {
    status = 'all',
    layanan = 'all',
    serverIp = '',
    selectedNames,
    allCount,
    page = 1,
    limit = 25,
    search = '',
  },
  signal
) {
  const qs = buildMultiStringParams('nama', selectedNames, allCount, {
    status,
    layanan: layanan !== 'all' ? layanan : undefined,
    serverIp: serverIp || undefined,
    page,
    limit,
    search,
  });
  return fetchJson(`${API_BASE}/katalog/list?${qs}`, signal);
}

// ==========================================
// Halaman 3: Domain Desa.id
// ==========================================
export function getDesaFilters(signal) {
  return fetchJson(`${API_BASE}/desa/filters`, signal);
}

export function getDesaSummary(selectedKec, allCount, signal) {
  const qs = buildMultiStringParams('kecamatan', selectedKec, allCount);
  return fetchJson(`${API_BASE}/desa/summary${qs ? `?${qs}` : ''}`, signal);
}

export function getDesaList({ status = 'all', selectedKec, allCount, page = 1, limit = 100, search = '' }, signal) {
  const qs = buildMultiStringParams('kecamatan', selectedKec, allCount, { status, page, limit, search });
  return fetchJson(`${API_BASE}/desa/list?${qs}`, signal);
}
