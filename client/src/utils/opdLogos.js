const LOGO_BY_SINGKATAN = {
  BAKESBANGPOL: '/assets/logo-dinas/bakesbangpol.jpg',
  BAPENDA: '/assets/logo-dinas/bapenda.jpg',
  BAPPERIDA: '/assets/logo-dinas/bapperida.jpg',
  BAPPELITBANGDA: '/assets/logo-dinas/bapperida.jpg',
  BKAD: '/assets/logo-dinas/bkad.jpg',
  BPBD: '/assets/logo-dinas/bpbd.png',
  DINKES: '/assets/logo-dinas/dinkes.jpg',
  'DINSOS P3A': '/assets/logo-dinas/dinsosp3a.jpg',
  DINSOSP3A: '/assets/logo-dinas/dinsosp3a.jpg',
  DISARPUS: '/assets/logo-dinas/disarpus.jpg',
  DISDIK: '/assets/logo-dinas/disdik.png',
  DISDUKCAPIL: '/assets/logo-dinas/disdukcapil.jpg',
  DISHUB: '/assets/logo-dinas/dishub.jpg',
  DISKOMINFO: '/assets/logo-diskominfo-mark.png',
  DISPORAPARBUD: '/assets/logo-dinas/disporaparbud.jpg',
  DKUPP: '/assets/logo-dinas/dkupp.jpg',
  DLH: '/assets/logo-dinas/dlh.jpg',
  DPMD: '/assets/logo-dinas/dpmd.jpg',
  DPPKB: '/assets/logo-dinas/dppkb.jpg',
  DPUTR: '/assets/logo-dinas/dputr.jpg',
};

const LOGO_BY_NAME_KEYWORD = [
  ['KOMUNIKASI DAN INFORMATIKA', '/assets/logo-diskominfo-mark.png'],
  ['KESATUAN BANGSA', '/assets/logo-dinas/bakesbangpol.jpg'],
  ['PENDAPATAN DAERAH', '/assets/logo-dinas/bapenda.jpg'],
  ['PERENCANAAN PEMBANGUNAN', '/assets/logo-dinas/bapperida.jpg'],
  ['KEUANGAN DAN ASET', '/assets/logo-dinas/bkad.jpg'],
  ['PENANGGULANGAN BENCANA', '/assets/logo-dinas/bpbd.png'],
  ['DINAS KESEHATAN', '/assets/logo-dinas/dinkes.jpg'],
  ['DINAS SOSIAL', '/assets/logo-dinas/dinsosp3a.jpg'],
  ['KEARSIPAN DAN PERPUSTAKAAN', '/assets/logo-dinas/disarpus.jpg'],
  ['DINAS PENDIDIKAN', '/assets/logo-dinas/disdik.png'],
  ['KEPENDUDUKAN DAN PENCATATAN', '/assets/logo-dinas/disdukcapil.jpg'],
  ['DINAS PERHUBUNGAN', '/assets/logo-dinas/dishub.jpg'],
  ['KEPEMUDAAN', '/assets/logo-dinas/disporaparbud.jpg'],
  ['PARIWISATA', '/assets/logo-dinas/disporaparbud.jpg'],
  ['KOPERASI', '/assets/logo-dinas/dkupp.jpg'],
  ['LINGKUNGAN HIDUP', '/assets/logo-dinas/dlh.jpg'],
  ['PEMBERDAYAAN MASYARAKAT DAN DESA', '/assets/logo-dinas/dpmd.jpg'],
  ['PENGENDALIAN PENDUDUK', '/assets/logo-dinas/dppkb.jpg'],
  ['PEKERJAAN UMUM', '/assets/logo-dinas/dputr.jpg'],
];

export const DEFAULT_DINAS_LOGO = '/assets/logo-dinas/purwakarta.png';
export const DEFAULT_PUSKESMAS_LOGO = '/assets/logo-puskesmas/jatiluhur.png';

const PUSKESMAS_LOGO_MAP = {
  bojong: '/assets/logo-puskesmas/bojong.webp',
  bungursari: '/assets/logo-puskesmas/bungursari.png',
  campaka: '/assets/logo-puskesmas/campaka.webp',
  cibatu: '/assets/logo-puskesmas/cibatu.webp',
  jatiluhur: '/assets/logo-puskesmas/jatiluhur.png',
  kiarapedes: '/assets/logo-puskesmas/kiarapedes.webp',
  koncara: '/assets/logo-puskesmas/koncara.webp',
  maniis: '/assets/logo-puskesmas/maniis.webp',
  maracang: '/assets/logo-puskesmas/maracang.webp',
  mulyamekar: '/assets/logo-puskesmas/mulyamekar.webp',
  pasawahan: '/assets/logo-puskesmas/pasawahan.webp',
  plered: '/assets/logo-puskesmas/plered.webp',
  sukasari: '/assets/logo-puskesmas/sukasari.webp',
  tegalwaru: '/assets/logo-puskesmas/tegalwaru.webp',
  wanayasa: '/assets/logo-puskesmas/wanayasa.webp',
};

export function getPuskesmasLogo(nama = '', domain = '') {
  const haystack = `${nama} ${domain}`.toLowerCase();
  for (const [key, src] of Object.entries(PUSKESMAS_LOGO_MAP)) {
    if (haystack.includes(key)) return src;
  }
  return DEFAULT_PUSKESMAS_LOGO;
}

export function getOpdLogo(singkatan, namaOpd = '') {
  const key = String(singkatan || '').trim().toUpperCase();
  if (key && LOGO_BY_SINGKATAN[key]) {
    return LOGO_BY_SINGKATAN[key];
  }
  const upperName = String(namaOpd || '').toUpperCase();
  for (const [abbr, src] of Object.entries(LOGO_BY_SINGKATAN)) {
    if (upperName.includes(abbr)) return src;
  }
  for (const [kw, src] of LOGO_BY_NAME_KEYWORD) {
    if (upperName.includes(kw)) return src;
  }
  return DEFAULT_DINAS_LOGO;
}
