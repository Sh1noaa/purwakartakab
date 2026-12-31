const API_BASE = '/api';
const ADMIN_API_BASE = '/api/kelola-pwk';

let cachedCsrfToken = '';

function readCsrfCookie() {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|;\s*)pwk_csrf_token=([^;]+)/);
  if (!match) return '';
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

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

async function adminFetchJson(path, { method = 'GET', body, signal } = {}) {
  const headers = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (method !== 'GET' && method !== 'HEAD') {
    const csrf = readCsrfCookie() || cachedCsrfToken;
    if (csrf) headers['X-CSRF-Token'] = csrf;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${ADMIN_API_BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (data?.csrfToken) {
    cachedCsrfToken = data.csrfToken;
  }

  if (!res.ok) {
    const err = new Error(data?.message || `HTTP ${res.status}`);
    err.status = res.status;
    err.requireTotp = Boolean(data?.requireTotp);
    throw err;
  }
  return data;
}

let activeDownloadUrl = null;
let activeDownloadTimer = null;

async function adminDownloadBlob(path, body = {}) {
  const headers = {
    'X-Requested-With': 'XMLHttpRequest',
    'Content-Type': 'application/json',
  };
  const csrf = readCsrfCookie() || cachedCsrfToken;
  if (csrf) headers['X-CSRF-Token'] = csrf;

  const res = await fetch(`${ADMIN_API_BASE}${path}`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let msg = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody?.message) msg = errBody.message;
    } catch {
      // ignore
    }
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/json') || contentType.includes('text/html')) {
    throw new Error('Respon server bukan file backup valid. Silakan muat ulang halaman dan coba lagi.');
  }

  const arrayBuffer = await res.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  if (bytes.byteLength < 64) {
    throw new Error(`File backup kosong (${bytes.byteLength} byte). Periksa koneksi database server.`);
  }

  const cd = res.headers.get('content-disposition') || '';
  const match = cd.match(/filename="?([^";\r\n]+)"?/i);
  const fallbackName = body?.format === 'sql' ? 'dashboard_purwakarta_backup.sql' : 'dashboard_purwakarta_backup.sql.gz';
  const filename = match?.[1] || fallbackName;

  if (filename.endsWith('.gz') && (bytes[0] !== 0x1f || bytes[1] !== 0x8b)) {
    throw new Error('Format file arsip .sql.gz tidak valid atau korup.');
  }

  if (activeDownloadTimer) {
    window.clearTimeout(activeDownloadTimer);
    activeDownloadTimer = null;
  }
  if (activeDownloadUrl) {
    window.URL.revokeObjectURL(activeDownloadUrl);
    activeDownloadUrl = null;
  }

  const blob = new Blob([bytes], { type: 'application/octet-stream' });
  const url = window.URL.createObjectURL(blob);
  activeDownloadUrl = url;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => a.remove(), 250);
  // Tahan URL blob 5 menit agar dialog "Keep / Simpan" browser HTTP LAN tidak memotong file menjadi 0 KB
  activeDownloadTimer = window.setTimeout(() => {
    if (activeDownloadUrl === url) {
      window.URL.revokeObjectURL(url);
      activeDownloadUrl = null;
    }
  }, 5 * 60 * 1000);

  return { filename, size: bytes.byteLength };
}

export function getHealth(signal) {
  return fetchJson(`${API_BASE}/health`, signal);
}

// Halaman 1: Data Subdomain Purwakarta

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

export function getSubdomainSummary({ selectedIds, allCount, type = 'all', search = '' }, signal) {
  const qs = buildOpdParams(selectedIds, allCount, {
    type: type !== 'all' ? type : undefined,
    search: search || undefined,
  });
  return fetchJson(`${API_BASE}/subdomains/summary${qs ? `?${qs}` : ''}`, signal);
}

export function getSubdomainList({ type = 'all', selectedIds, allCount, page = 1, limit = 100, search = '' }, signal) {
  const qs = buildOpdParams(selectedIds, allCount, { type, page, limit, search });
  return fetchJson(`${API_BASE}/subdomains/list?${qs}`, signal);
}

// Halaman 2: Katalog Aplikasi Kab. Purwakarta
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

export function getKatalogSummary(
  { selectedNames, allCount, layanan = 'all', search = '' },
  signal
) {
  const qs = buildMultiStringParams('nama', selectedNames, allCount, {
    layanan: layanan !== 'all' ? layanan : undefined,
    search: search || undefined,
  });
  return fetchJson(`${API_BASE}/katalog/summary${qs ? `?${qs}` : ''}`, signal);
}

export function getKatalogList(
  {
    layanan = 'all',
    selectedNames,
    allCount,
    page = 1,
    limit = 25,
    search = '',
  },
  signal
) {
  const qs = buildMultiStringParams('nama', selectedNames, allCount, {
    layanan: layanan !== 'all' ? layanan : undefined,
    page,
    limit,
    search,
  });
  return fetchJson(`${API_BASE}/katalog/list?${qs}`, signal);
}

// Halaman Utama: Data Master Instansi & Wilayah
export function getMasterSummary({ search = '' } = {}, signal) {
  const qs = search ? `?search=${encodeURIComponent(search)}` : '';
  return fetchJson(`${API_BASE}/master/summary${qs}`, signal);
}

export function getMasterList({ jenis = 'all', subJenis = 'all', page = 1, limit = 25, search = '' } = {}, signal) {
  const sp = new URLSearchParams();
  if (jenis && jenis !== 'all') sp.set('jenis', jenis);
  if (subJenis && subJenis !== 'all') sp.set('subJenis', subJenis);
  if (search) sp.set('search', search);
  sp.set('page', String(page));
  sp.set('limit', String(limit));
  return fetchJson(`${API_BASE}/master/list?${sp.toString()}`, signal);
}

// Halaman 3: Domain Desa.id

export function getDesaFilters(signal) {
  return fetchJson(`${API_BASE}/desa/filters`, signal);
}

export function getDesaSummary({ selectedKec, allCount, search = '' }, signal) {
  const qs = buildMultiStringParams('kecamatan', selectedKec, allCount, {
    search: search || undefined,
  });
  return fetchJson(`${API_BASE}/desa/summary${qs ? `?${qs}` : ''}`, signal);
}

export function getDesaList({ selectedKec, allCount, page = 1, limit = 100, search = '' }, signal) {
  const qs = buildMultiStringParams('kecamatan', selectedKec, allCount, { page, limit, search });
  return fetchJson(`${API_BASE}/desa/list?${qs}`, signal);
}

// Portal Admin Tersembunyi (/api/kelola-pwk)
export const adminApi = {
  session: (signal) => adminFetchJson('/auth/session', { signal }),
  me: (signal) => adminFetchJson('/auth/me', { signal }),
  login: (username, password, totpCode = '') =>
    adminFetchJson('/auth/login', {
      method: 'POST',
      body: totpCode ? { username, password, totpCode } : { username, password },
    }),
  register: ({ namaLengkap, username, password, inviteCode }) =>
    adminFetchJson('/auth/register', {
      method: 'POST',
      body: { namaLengkap, username, password, inviteCode },
    }),
  listAdmins: () => adminFetchJson('/admins'),
  createAdmin: ({ namaLengkap, username, password }) =>
    adminFetchJson('/admins', {
      method: 'POST',
      body: { namaLengkap, username, password },
    }),
  logout: () => adminFetchJson('/auth/logout', { method: 'POST' }),
  logoutAll: () => adminFetchJson('/auth/logout-all', { method: 'POST' }),
  changePassword: (currentPassword, newPassword) =>
    adminFetchJson('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  setupTotp: () => adminFetchJson('/auth/2fa/setup', { method: 'POST' }),
  enableTotp: (code) => adminFetchJson('/auth/2fa/enable', { method: 'POST', body: { code } }),
  disableTotp: (password) => adminFetchJson('/auth/2fa/disable', { method: 'POST', body: { password } }),
  getAuditLogs: (limit = 40) => adminFetchJson(`/audit-logs?limit=${limit}`),
  listBackups: () => adminFetchJson('/backup/list'),
  downloadBackup: (filename = '', format = 'gz') =>
    adminDownloadBlob(
      '/backup/download',
      filename ? { filename } : { format }
    ),

  listOpd: (search = '') =>
    adminFetchJson(`/opd${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createOpd: (payload) => adminFetchJson('/opd', { method: 'POST', body: payload }),
  updateOpd: (id, payload) => adminFetchJson(`/opd/${id}`, { method: 'PUT', body: payload }),
  deleteOpd: (id) => adminFetchJson(`/opd/${id}`, { method: 'DELETE' }),

  listSubdomains: (search = '', opdId = '') => {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (opdId) sp.set('opdId', opdId);
    const qs = sp.toString();
    return adminFetchJson(`/subdomains${qs ? `?${qs}` : ''}`);
  },
  createSubdomain: (payload) => adminFetchJson('/subdomains', { method: 'POST', body: payload }),
  updateSubdomain: (id, payload) => adminFetchJson(`/subdomains/${id}`, { method: 'PUT', body: payload }),
  deleteSubdomain: (id) => adminFetchJson(`/subdomains/${id}`, { method: 'DELETE' }),

  listKatalog: (search = '') =>
    adminFetchJson(`/katalog${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createKatalog: (payload) => adminFetchJson('/katalog', { method: 'POST', body: payload }),
  updateKatalog: (id, payload) => adminFetchJson(`/katalog/${id}`, { method: 'PUT', body: payload }),
  deleteKatalog: (id) => adminFetchJson(`/katalog/${id}`, { method: 'DELETE' }),

  listDesa: (search = '') =>
    adminFetchJson(`/desa${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  createDesa: (payload) => adminFetchJson('/desa', { method: 'POST', body: payload }),
  updateDesa: (id, payload) => adminFetchJson(`/desa/${id}`, { method: 'PUT', body: payload }),
  deleteDesa: (id) => adminFetchJson(`/desa/${id}`, { method: 'DELETE' }),

  listMaster: (search = '', jenis = '') => {
    const sp = new URLSearchParams();
    if (search) sp.set('search', search);
    if (jenis) sp.set('jenis', jenis);
    const qs = sp.toString();
    return adminFetchJson(`/master${qs ? `?${qs}` : ''}`);
  },
  createMaster: (payload) => adminFetchJson('/master', { method: 'POST', body: payload }),
  updateMaster: (id, payload) => adminFetchJson(`/master/${id}`, { method: 'PUT', body: payload }),
  deleteMaster: (id) => adminFetchJson(`/master/${id}`, { method: 'DELETE' }),
};
