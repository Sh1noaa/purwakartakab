// Generator PIC dummy realistis untuk Kabupaten Purwakarta (OPD, Subdomain, Katalog, Desa.id)

const PIC_FIRST_NAMES = [
  'Asep', 'Dedi', 'Hendra', 'Rina', 'Siti', 'Yusuf', 'Novi', 'Agus',
  'Budi', 'Dewi', 'Fajar', 'Gita', 'Irfan', 'Lina', 'Maman', 'Nia',
  'Rudi', 'Sari', 'Taufik', 'Wulan', 'Arif', 'Cici', 'Eko', 'Fitri',
  'Galih', 'Indra', 'Kartika', 'Lukman', 'Mira', 'Nandang', 'Oki', 'Putri',
];

const PIC_LAST_NAMES = [
  'Hidayat', 'Kurniawan', 'Nugraha', 'Purnama', 'Rahmawati', 'Santoso',
  'Setiawan', 'Suryadi', 'Wijaya', 'Mulyana', 'Permana', 'Pratama',
  'Ramadhan', 'Saputra', 'Suherman', 'Susanti', 'Utami', 'Wahyudi',
  'Fauzi', 'Gunawan', 'Hermawan', 'Kusuma', 'Lestari', 'Maulana',
];

const OPD_ROLES = [
  'Pranata Komputer Ahli Pertama',
  'Analis Sistem Informasi & Jaringan',
  'Pengelola Data & Website Instansi',
  'Kasubbag Program & Pelaporan',
  'Admin Pengelola Aplikasi OPD',
  'Fungsional Sandiman / TI',
];

const SUBDOMAIN_ROLES = [
  'Admin Teknis Aplikasi',
  'Pranata Komputer Pelaksana',
  'Pengelola Layanan Digital',
  'Staf Pengelola Sistem Informasi',
];

const DESA_ROLES = [
  'Operator SID & Website Desa',
  'Kaur Umum & Perencanaan Desa',
  'Sekretaris Desa (Admin Domain)',
  'Kasi Pelayanan & Informasi Desa',
];

const OFFICE_STREETS = [
  'Jl. Gandanegara No. 25, Nagri Kidul, Kec. Purwakarta',
  'Jl. Veteran No. 12, Nagri Kaler, Kec. Purwakarta',
  'Jl. Basuki Rahmat No. 48, Sindangkasih, Kec. Purwakarta',
  'Jl. Jend. Sudirman No. 19, Nagri Tengah, Kec. Purwakarta',
  'Jl. RE. Martadinata No. 72, Nagri Tengah, Kec. Purwakarta',
  'Jl. Kol. Rahmat No. 14, Tegalmunjul, Kec. Purwakarta',
  'Jl. Raya Bungursari No. 88, Kab. Purwakarta',
  'Jl. Raya Sadang-Subang No. 31, Kab. Purwakarta',
];

function hashSeed(input) {
  const str = String(input || 'pwk');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function slug(str) {
  return String(str || 'instansi')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 18) || 'instansi';
}

export function generateDummyOpdPic(namaOpd, singkatan = '', idx = 0) {
  const h = hashSeed(`${namaOpd}-${idx}`);
  const first = PIC_FIRST_NAMES[h % PIC_FIRST_NAMES.length];
  const last = PIC_LAST_NAMES[(h >>> 3) % PIC_LAST_NAMES.length];
  const gelar = h % 3 === 0 ? ', S.Kom.' : h % 3 === 1 ? ', S.T.' : ', A.Md.Kom.';
  const jabatan = OPD_ROLES[h % OPD_ROLES.length];
  const phoneMid = String(2100 + (h % 7800)).padStart(4, '0');
  const phoneEnd = String(1000 + ((h >>> 5) % 8900)).padStart(4, '0');
  const emailSlug = slug(singkatan || namaOpd);
  const alamat = OFFICE_STREETS[h % OFFICE_STREETS.length];

  return {
    alamat_kantor: `${alamat}, Purwakarta 41111`,
    pic_nama: `${first} ${last}${gelar}`,
    pic_jabatan: jabatan,
    pic_kontak: `0812-${phoneMid}-${phoneEnd}`,
    pic_email: `pic.${emailSlug}@purwakartakab.go.id`,
  };
}

export function generateDummySubdomainPic(domainName, namaOpd = '') {
  const h = hashSeed(`${domainName}-${namaOpd}`);
  const first = PIC_FIRST_NAMES[(h + 7) % PIC_FIRST_NAMES.length];
  const last = PIC_LAST_NAMES[(h + 11) % PIC_LAST_NAMES.length];
  const jabatan = SUBDOMAIN_ROLES[h % SUBDOMAIN_ROLES.length];
  const phoneMid = String(3100 + (h % 6800)).padStart(4, '0');
  const phoneEnd = String(1200 + ((h >>> 4) % 8700)).padStart(4, '0');
  const hostSlug = slug(String(domainName || '').split('.')[0]);

  return {
    pic_nama: `${first} ${last}`,
    pic_jabatan: jabatan,
    pic_kontak: `0813-${phoneMid}-${phoneEnd}`,
    pic_email: `admin.${hostSlug}@purwakartakab.go.id`,
  };
}

export function generateDummyDesaPic(namaDesa, kecamatan = '') {
  const h = hashSeed(`${namaDesa}-${kecamatan}`);
  const first = PIC_FIRST_NAMES[(h + 5) % PIC_FIRST_NAMES.length];
  const last = PIC_LAST_NAMES[(h + 13) % PIC_LAST_NAMES.length];
  const jabatan = DESA_ROLES[h % DESA_ROLES.length];
  const phoneMid = String(4100 + (h % 5800)).padStart(4, '0');
  const phoneEnd = String(1500 + ((h >>> 6) % 8400)).padStart(4, '0');
  const desaSlug = slug(namaDesa);

  return {
    pic_nama: `${first} ${last}`,
    pic_jabatan: jabatan,
    pic_kontak: `0852-${phoneMid}-${phoneEnd}`,
    pic_email: `operator@${desaSlug}.desa.id`,
  };
}
