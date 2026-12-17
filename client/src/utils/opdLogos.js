const LOGO_BY_SINGKATAN = {
  BAKESBANGPOL: '/assets/logo-dinas/bakesbangpol.jpg',
  BAPENDA: '/assets/logo-dinas/bapenda.jpg',
  BAPPERIDA: '/assets/logo-dinas/bapperida.jpg',
  BKAD: '/assets/logo-dinas/bkad.jpg',
  BPBD: '/assets/logo-dinas/bpbd.png',
  DINKES: '/assets/logo-dinas/dinkes.jpg',
  'DINSOS P3A': '/assets/logo-dinas/dinsosp3a.jpg',
  DINSOSP3A: '/assets/logo-dinas/dinsosp3a.jpg',
  DISARPUS: '/assets/logo-dinas/disarpus.jpg',
  DISDIK: '/assets/logo-dinas/disdik.png',
  DISDUKCAPIL: '/assets/logo-dinas/disdukcapil.jpg',
  DISHUB: '/assets/logo-dinas/dishub.jpg',
  DISPORAPARBUD: '/assets/logo-dinas/disporaparbud.jpg',
  DKUPP: '/assets/logo-dinas/dkupp.jpg',
  DLH: '/assets/logo-dinas/dlh.jpg',
  DPMD: '/assets/logo-dinas/dpmd.jpg',
  DPPKB: '/assets/logo-dinas/dppkb.jpg',
  DPUTR: '/assets/logo-dinas/dputr.jpg',
};

export const DEFAULT_DINAS_LOGO = '/assets/logo-dinas/purwakarta.png';

export function getOpdLogo(singkatan, namaOpd = '') {
  const key = String(singkatan || '').trim().toUpperCase();
  if (key && LOGO_BY_SINGKATAN[key]) {
    return LOGO_BY_SINGKATAN[key];
  }
  const upperName = String(namaOpd || '').toUpperCase();
  for (const [abbr, src] of Object.entries(LOGO_BY_SINGKATAN)) {
    if (upperName.includes(abbr)) return src;
  }
  return DEFAULT_DINAS_LOGO;
}
