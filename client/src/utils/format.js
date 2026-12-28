export function formatPercent(part, total, decimals = 1) {
  if (!total || total <= 0) return '0%';
  const pct = (part / total) * 100;
  const fixed = decimals === 0 ? Math.round(pct).toString() : pct.toFixed(decimals);
  return `${fixed.replace('.', ',').replace(/,0$/, '')}%`;
}

export function formatNumber(num) {
  return Number(num || 0).toLocaleString('id-ID');
}

const SMALL_WORDS = new Set(['dan', 'di', 'ke', 'dari', 'yang', 'untuk', 'pada', 'atau']);
const ACRONYMS = new Set(['OPD', 'DPRD', 'RSUD', 'BPBD', 'BKPSDM', 'BKAD', 'PP', 'SATPOL', 'UKM', 'URL', 'IP', 'ID']);

export function toReadableName(str) {
  if (!str) return '';
  return String(str)
    .split(/\s+/)
    .map((word, idx) => {
      const clean = word.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (ACRONYMS.has(clean)) return word.toUpperCase();
      const lower = word.toLowerCase();
      if (idx > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export function getInitials(label) {
  if (!label) return 'PW';
  const words = String(label)
    .replace(/[^A-Za-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 0 && !SMALL_WORDS.has(w.toLowerCase()));
  if (words.length === 0) return 'PW';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

const AVATAR_TONES = [
  { bg: '#E6F5EC', fg: '#1E6E47' },
  { bg: '#E8EEFC', fg: '#2D4EA2' },
  { bg: '#F2EBFD', fg: '#5D3FA3' },
  { bg: '#FDEEE8', fg: '#A84227' },
  { bg: '#F7F9DC', fg: '#495A0C' },
  { bg: '#E5F4FA', fg: '#1D6282' },
];

export function getAvatarTone(index) {
  return AVATAR_TONES[index % AVATAR_TONES.length];
}

export function toSafeExternalUrl(raw) {
  if (!raw) return null;
  const cleaned = String(raw)
    .trim()
    .replace(/^https?:\/\//i, '');
  if (!cleaned || !/^[a-z0-9.-]+(\/[^\s"'<>]*)?$/i.test(cleaned)) {
    return null;
  }
  return `https://${cleaned}`;
}

export function formatPicDisplayName(row) {
  if (!row || row.picSource === 'dummy') return 'Belum diverifikasi';
  const name = String(row.picNama || '').trim();
  return name && name !== '-' ? name : 'Belum ditetapkan';
}

export function toFriendlyErrorMessage(err) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'Koneksi internet terputus. Periksa jaringan Anda lalu tekan Coba Muat Ulang.';
  }
  const msg = String(err?.message || '').toLowerCase();
  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('load failed')) {
    return 'Server sedang tidak dapat dijangkau. Periksa koneksi Anda dan coba muat ulang beberapa saat lagi.';
  }
  if (msg.includes('429')) {
    return 'Permintaan terlalu cepat. Tunggu sebentar lalu tekan Coba Muat Ulang.';
  }
  return 'Data belum berhasil dimuat dari server. Silakan tekan Coba Muat Ulang.';
}

export function exportToCsv(filename, columns, rows) {
  const escapeCell = (val) => {
    let str = val === null || val === undefined ? '' : String(val);
    // Cegah CSV / Excel Formula Injection
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\r\n;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = columns.map((c) => escapeCell(c.label)).join(',');
  const dataLines = rows.map((row, idx) =>
    columns
      .map((c) => escapeCell(c.value ? c.value(row, idx) : row[c.key]))
      .join(',')
  );

  // UTF-8 BOM agar Microsoft Excel langsung membaca karakter & kolom dengan rapi
  const csvContent = `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
