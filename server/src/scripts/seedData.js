// Data sample awal (placeholder) yang mencerminkan struktur & angka pada screenshot
// Dashboard Data Purwakartakab.go.id. Dapat langsung diganti dengan data real melalui phpMyAdmin atau script import.

export const OPD_LIST = [
  { nama: 'DINAS KOMUNIKASI DAN INFORMATIKA', singkatan: 'DISKOMINFO', kategori: 'DINAS', mainDomain: 'diskominfo.purwakartakab.go.id' },
  { nama: 'SEKRETARIAT DAERAH', singkatan: 'SETDA', kategori: 'SEKRETARIAT', mainDomain: 'setda.purwakartakab.go.id' },
  { nama: 'BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA', singkatan: 'BKPSDM', kategori: 'BADAN', mainDomain: 'bkpsdm.purwakartakab.go.id' },
  { nama: 'BADAN PENDAPATAN DAERAH', singkatan: 'BAPENDA', kategori: 'BADAN', mainDomain: 'bapenda.purwakartakab.go.id' },
  { nama: 'DINAS PENDIDIKAN', singkatan: 'DISDIK', kategori: 'DINAS', mainDomain: 'disdik.purwakartakab.go.id' },
  { nama: 'DINAS PENANAMAN MODAL DAN PELAYANAN TERPADU SATU PINTU', singkatan: 'DPMPTSP', kategori: 'DINAS', mainDomain: 'dpmptsp.purwakartakab.go.id' },
  { nama: 'DINAS PERUMAHAN DAN KAWASAN PERMUKIMAN', singkatan: 'DISPERKIM', kategori: 'DINAS', mainDomain: 'disperkim.purwakartakab.go.id' },
  { nama: 'BADAN PERENCANAAN PEMBANGUNAN, PENELITIAN DAN PENGEMBANGAN DAERAH', singkatan: 'BAPPELITBANGDA', kategori: 'BADAN', mainDomain: 'bappelitbangda.purwakartakab.go.id' },
  { nama: 'DINAS KETENAGAKERJAAN DAN TRANSMIGRASI', singkatan: 'DISNAKERTRANS', kategori: 'DINAS', mainDomain: 'disnakertrans.purwakartakab.go.id' },
  { nama: 'DINAS ARSIP DAN PERPUSTAKAAN', singkatan: 'DISIPUSDA', kategori: 'DINAS', mainDomain: 'disipusda.purwakartakab.go.id' },
  { nama: 'DINAS KESEHATAN', singkatan: 'DINKES', kategori: 'DINAS', mainDomain: 'dinkes.purwakartakab.go.id' },
  { nama: 'INSPEKTORAT', singkatan: 'INSPEKTORAT', kategori: 'INSPEKTORAT', mainDomain: 'inspektorat.purwakartakab.go.id' },
  { nama: 'DINAS KOPRASI, USAHA KECIL DAN MENENGAH, PERDAGANGAN DAN PERINDUSTRIAN', singkatan: 'DKUPP', kategori: 'DINAS', mainDomain: 'dkupp.purwakartakab.go.id' },
  { nama: 'DINAS KEPEMUDAAN, OLAHRAGA, PARIWISATA DAN KEBUDAYAAN', singkatan: 'DISPORAPARBUD', kategori: 'DINAS', mainDomain: 'disporaparbud.purwakartakab.go.id' },
  { nama: 'DINAS PANGAN DAN PERTANIAN', singkatan: 'DISPANGTAN', kategori: 'DINAS', mainDomain: 'dispangtan.purwakartakab.go.id' },
  { nama: 'DINAS PENGENDALIAN PENDUDUK DAN KELUARGA BERENCANA', singkatan: 'DPPKB', kategori: 'DINAS', mainDomain: 'dppkb.purwakartakab.go.id' },
  { nama: 'DINAS SOSIAL, PEMBERDAYAAN PEREMPUAN DAN PERLINDUNGAN ANAK', singkatan: 'DINSOS P3A', kategori: 'DINAS', mainDomain: 'dinsos.purwakartakab.go.id' },
  { nama: 'DINAS PERIKANAN DAN PETERNAKAN', singkatan: 'DISKANAK', kategori: 'DINAS', mainDomain: 'diskanak.purwakartakab.go.id' },
  { nama: 'BADAN PENANGGULANGAN BENCANA DAERAH', singkatan: 'BPBD', kategori: 'BADAN', mainDomain: 'bpbd.purwakartakab.go.id' },
  { nama: 'DINAS LINGKUNGAN HIDUP', singkatan: 'DLH', kategori: 'DINAS', mainDomain: 'dlh.purwakartakab.go.id' },
  { nama: 'DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL', singkatan: 'DISDUKCAPIL', kategori: 'DINAS', mainDomain: 'disdukcapil.purwakartakab.go.id' },
  { nama: 'SATUAN POLISI PAMONG PRAJA', singkatan: 'SATPOL PP', kategori: 'SATPOL_PP', mainDomain: 'satpolpp.purwakartakab.go.id' },
  { nama: 'DINAS PERHUBUNGAN', singkatan: 'DISHUB', kategori: 'DINAS', mainDomain: 'dishub.purwakartakab.go.id' },
  { nama: 'DINAS PEKERJAAN UMUM DAN TATA RUANG', singkatan: 'DPUTR', kategori: 'DINAS', mainDomain: 'dputr.purwakartakab.go.id' },
  { nama: 'DINAS PEMBERDAYAAN MASYARAKAT DAN DESA', singkatan: 'DPMD', kategori: 'DINAS', mainDomain: 'dpmd.purwakartakab.go.id' },
  { nama: 'BADAN KEUANGAN DAN ASET DAERAH', singkatan: 'BKAD', kategori: 'BADAN', mainDomain: 'bkad.purwakartakab.go.id' },
  { nama: 'BADAN KESATUAN BANGSA DAN POLITIK', singkatan: 'BAKESBANGPOL', kategori: 'BADAN', mainDomain: 'bakesbangpol.purwakartakab.go.id' },
  { nama: 'SEKRETARIAT DPRD', singkatan: 'SETWAN', kategori: 'SEKRETARIAT', mainDomain: 'dprd.purwakartakab.go.id' },
  { nama: 'RSUD BAYU ASIH', singkatan: 'RSUD', kategori: 'RSUD', mainDomain: 'rsudbayuasih.purwakartakab.go.id' },
  { nama: 'DINAS PEMADAM KEBAKARAN DAN PENYELAMATAN', singkatan: 'DAMKAR', kategori: 'DINAS', mainDomain: 'damkar.purwakartakab.go.id' },
  { nama: 'KECAMATAN JATILUHUR', singkatan: 'KEC. JATILUHUR', kategori: 'KECAMATAN', mainDomain: 'kecjatiluhur.purwakartakab.go.id' },
  { nama: 'KECAMATAN PURWAKARTA', singkatan: 'KEC. PURWAKARTA', kategori: 'KECAMATAN', mainDomain: 'kecpurwakarta.purwakartakab.go.id' },
  { nama: 'KECAMATAN BUNGURSARI', singkatan: 'KEC. BUNGURSARI', kategori: 'KECAMATAN', mainDomain: 'kecbungursari.purwakartakab.go.id' },
  { nama: 'KECAMATAN DARANGDAN', singkatan: 'KEC. DARANGDAN', kategori: 'KECAMATAN', mainDomain: 'kecdarangdan.purwakartakab.go.id' },
  { nama: 'KECAMATAN KIARAPEDES', singkatan: 'KEC. KIARAPEDES', kategori: 'KECAMATAN', mainDomain: 'keckiarapedes.purwakartakab.go.id' },
  { nama: 'KECAMATAN BABAKANCIKAO', singkatan: 'KEC. BABAKANCIKAO', kategori: 'KECAMATAN', mainDomain: 'kecbabakancikao.purwakartakab.go.id' },
  { nama: 'KECAMATAN SUKATANI', singkatan: 'KEC. SUKATANI', kategori: 'KECAMATAN', mainDomain: 'kecsukatani.purwakartakab.go.id' },
];

// 109 Subdomain APLIKASI (2 domain portal utama juga dipakai untuk layanan aplikasi agar distinct total = 144, website = 37, aplikasi = 109)
export const SUBDOMAIN_APPS_BY_OPD = {
  'DINAS KOMUNIKASI DAN INFORMATIKA': [
    'satupeta.purwakartakab.go.id',
    'kaneron.purwakartakab.go.id',
    'opendata.purwakartakab.go.id',
    'satudata.purwakartakab.go.id',
    'pisa.purwakartakab.go.id',
    'csirt.purwakartakab.go.id',
    'repository.purwakartakab.go.id',
    'sidaraantik.purwakartakab.go.id',
    'cctv.purwakartakab.go.id',
    'ppid.purwakartakab.go.id',
    'oganlopian.purwakartakab.go.id',
    'smartcity.purwakartakab.go.id',
    'sso.purwakartakab.go.id',
    'mail.purwakartakab.go.id',
    'cloud.purwakartakab.go.id',
  ], // 15
  'SEKRETARIAT DAERAH': [
    'jdih.purwakartakab.go.id',
    'istimewa.purwakartakab.go.id',
    'bagorganisasi.purwakartakab.go.id',
    'sip.purwakartakab.go.id',
    'sianaksultan.purwakartakab.go.id',
    'yanliksmart.purwakartakab.go.id',
    'lpse.purwakartakab.go.id',
    'sirup.purwakartakab.go.id',
    'prokompim.purwakartakab.go.id',
    'e-sakip.purwakartakab.go.id',
  ], // 10
  'BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA': [
    'simpeg.purwakartakab.go.id',
    'ekinerja.purwakartakab.go.id',
    'presensi.purwakartakab.go.id',
    'siasn.purwakartakab.go.id',
    'diklat.purwakartakab.go.id',
    'casn.purwakartakab.go.id',
    'epangkat.purwakartakab.go.id',
    'silka.purwakartakab.go.id',
    'cuti.purwakartakab.go.id',
    'talent.purwakartakab.go.id',
  ], // 10
  'BADAN PENDAPATAN DAERAH': [
    'bphtb.purwakartakab.go.id',
    'epbb.purwakartakab.go.id',
    'epajak.purwakartakab.go.id',
    'simpatda.purwakartakab.go.id',
    'esptpd.purwakartakab.go.id',
    'pad.purwakartakab.go.id',
    'reklame.purwakartakab.go.id',
    'cekpajak.purwakartakab.go.id',
    'qrispajak.purwakartakab.go.id',
  ], // 9
  'DINAS PENDIDIKAN': [
    'ppdb.purwakartakab.go.id',
    'simdik.purwakartakab.go.id',
    'siboedi.purwakartakab.go.id',
    'gurubelajar.purwakartakab.go.id',
    'paud.purwakartakab.go.id',
    'beasiswa.purwakartakab.go.id',
    'tatanen.purwakartakab.go.id',
    'dapodik.purwakartakab.go.id',
  ], // 8
  'DINAS PENANAMAN MODAL DAN PELAYANAN TERPADU SATU PINTU': [
    'mpp.purwakartakab.go.id',
    'sipinter.purwakartakab.go.id',
    'sicantik.purwakartakab.go.id',
    'investasi.purwakartakab.go.id',
    'perizinan.purwakartakab.go.id',
    'skm-mpp.purwakartakab.go.id',
    'simbg-mpp.purwakartakab.go.id',
  ], // 7
  'DINAS PERUMAHAN DAN KAWASAN PERMUKIMAN': [
    'simperkim.purwakartakab.go.id',
    'rutilahu.purwakartakab.go.id',
    'psu.purwakartakab.go.id',
    'sigperkim.purwakartakab.go.id',
    'rusunawa.purwakartakab.go.id',
  ], // 5
  'BADAN PERENCANAAN PEMBANGUNAN, PENELITIAN DAN PENGEMBANGAN DAERAH': [
    'emonev.purwakartakab.go.id',
    'musrenbang.purwakartakab.go.id',
    'inovasi.purwakartakab.go.id',
    'eplanning.purwakartakab.go.id',
    'litbang.purwakartakab.go.id',
  ], // 5
  'DINAS KETENAGAKERJAAN DAN TRANSMIGRASI': [
    'bursakerja.purwakartakab.go.id',
    'siloker.purwakartakab.go.id',
    'blk.purwakartakab.go.id',
    'ak1.purwakartakab.go.id',
    'sitrans.purwakartakab.go.id',
  ], // 5
  'DINAS ARSIP DAN PERPUSTAKAAN': [
    'srikandi.purwakartakab.go.id',
    'ipus.purwakartakab.go.id',
    'inlislite.purwakartakab.go.id',
    'sikn.purwakartakab.go.id',
    'arsip.purwakartakab.go.id',
  ], // 5
  // Total top 10 = 79, sisa 30 subdomain tersebar di OPD lainnya:
  'INSPEKTORAT': [
    'simpelhp.purwakartakab.go.id',
    'siimutapip.purwakartakab.go.id',
    'wbs.purwakartakab.go.id',
  ], // 3
  'BADAN KEUANGAN DAN ASET DAERAH': [
    'survei-bkad.purwakartakab.go.id',
    'siberkahbmd.purwakartakab.go.id',
    'simda.purwakartakab.go.id',
    'sipkd.purwakartakab.go.id',
  ], // 4
  'DINAS KESEHATAN': [
    'simpus.purwakartakab.go.id',
    'psc119.purwakartakab.go.id',
    'stunting.purwakartakab.go.id',
    'sigizi.purwakartakab.go.id',
  ], // 4
  'DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL': [
    'siakad-capil.purwakartakab.go.id',
    'silancar.purwakartakab.go.id',
    'antriancapil.purwakartakab.go.id',
  ], // 3
  'DINAS KOPRASI, USAHA KECIL DAN MENENGAH, PERDAGANGAN DAN PERINDUSTRIAN': [
    'umkm.purwakartakab.go.id',
    'hargapangan.purwakartakab.go.id',
    'sikoperasi.purwakartakab.go.id',
  ], // 3
  'DINAS KEPEMUDAAN, OLAHRAGA, PARIWISATA DAN KEBUDAYAAN': [
    'visitpurwakarta.purwakartakab.go.id',
    'pariwisata.purwakartakab.go.id',
  ], // 2
  'DINAS PANGAN DAN PERTANIAN': [
    'simtani.purwakartakab.go.id',
    'ketahananpangan.purwakartakab.go.id',
  ], // 2
  'DINAS SOSIAL, PEMBERDAYAAN PEREMPUAN DAN PERLINDUNGAN ANAK': [
    'dtks.purwakartakab.go.id',
    'bansos.purwakartakab.go.id',
  ], // 2
  'DINAS LINGKUNGAN HIDUP': [
    'banksampah.purwakartakab.go.id',
  ], // 1
  'DINAS PERHUBUNGAN': [
    'kir.purwakartakab.go.id',
    'atcs.purwakartakab.go.id',
  ], // 2
  'DINAS PEKERJAAN UMUM DAN TATA RUANG': [
    'simtaru.purwakartakab.go.id',
    'jalanjembatan.purwakartakab.go.id',
  ], // 2
  'RSUD BAYU ASIH': [
    'simrs.purwakartakab.go.id',
    // 2 shared domain portal (agar distinct total domain_name = 144 seperti screenshot KPI)
    'diskominfo.purwakartakab.go.id',
  ], // 2 -> wait, keep RSUD clean, assign shared portal to existing OPD below
};

// Perbaiki agar tidak membingungkan: 109 APLIKASI unik (2 portal yang sekaligus WEBSITE & APLIKASI adalah diskominfo & setda)
SUBDOMAIN_APPS_BY_OPD['RSUD BAYU ASIH'] = ['simrs.purwakartakab.go.id', 'antrianrsud.purwakartakab.go.id'];

// Daftar 18 IP server berbeda (sesuai KPI Total Server = 18 di Halaman 2)
export const SERVER_IPS = [
  '163.53.193.214',
  '103.133.27.167',
  '103.133.25.212',
  '180.250.108.162',
  '36.66.125.18',
  '103.133.27.168',
  '103.133.27.170',
  '103.133.25.210',
  '103.133.25.215',
  '103.133.25.220',
  '163.53.193.215',
  '163.53.193.218',
  '180.250.108.165',
  '36.66.125.20',
  '103.144.82.14',
  '103.144.82.22',
  '202.152.34.91',
  '103.28.148.77',
];

// Baris prioritas untuk Halaman 2 agar persis seperti screenshot referensi
export const KATALOG_FEATURED_ROWS = [
  { nama: 'SEKRETARIAT DAERAH', url: 'setda.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Aktif', server_ip: '163.53.193.214', lokasi: 'Luar Diskominfo' },
  { nama: 'SEKRETARIAT DAERAH', url: 'sip.purwakartakab.go.id', layanan: 'Layanan Administrasi', status: 'Aktif', server_ip: '163.53.193.214', lokasi: 'Luar Diskominfo' },
  { nama: 'SEKRETARIAT DAERAH', url: 'sianaksultan.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Aktif', server_ip: '103.133.25.212', lokasi: 'Diskominfo' },
  { nama: 'SEKRETARIAT DAERAH', url: 'yanliksmart.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Aktif', server_ip: '103.133.27.167', lokasi: 'Diskominfo' },
  { nama: 'SEKRETARIAT DAERAH', url: 'jdih.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Aktif', server_ip: '163.53.193.214', lokasi: 'Luar Diskominfo' },
  { nama: 'SEKRETARIAT DAERAH', url: 'istimewa.purwakartakab.go.id', layanan: 'Layanan Administrasi', status: 'Aktif', server_ip: '103.133.27.167', lokasi: 'Diskominfo' },
  { nama: 'SEKRETARIAT DAERAH', url: 'bagorganisasi.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Aktif', server_ip: '103.133.27.167', lokasi: 'Diskominfo' },
  { nama: 'INSPEKTORAT', url: 'inspektorat.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Aktif', server_ip: '163.53.193.214', lokasi: 'Luar Diskominfo' },
  { nama: 'INSPEKTORAT', url: 'simpelhp.purwakartakab.go.id', layanan: 'Layanan Administrasi', status: 'Aktif', server_ip: '163.53.193.214', lokasi: 'Luar Diskominfo' },
  { nama: 'INSPEKTORAT', url: 'siimutapip.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Aktif', server_ip: '163.53.193.214', lokasi: 'Luar Diskominfo' },
  // Featured Mati rows (sesuai screenshot Subdomain Mati)
  { nama: 'BADAN KEUANGAN DAN ASET DAERAH', url: 'survei-bkad.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Mati', server_ip: '180.250.108.162', lokasi: 'Diskominfo' },
  { nama: 'BADAN KEUANGAN DAN ASET DAERAH', url: 'siberkahbmd.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Mati', server_ip: '-', lokasi: 'Diskominfo' },
  { nama: 'BADAN PENDAPATAN DAERAH', url: 'bphtb.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Mati', server_ip: '36.66.125.18', lokasi: 'Diskominfo' },
  { nama: 'BADAN PENDAPATAN DAERAH', url: 'epbb.purwakartakab.go.id', layanan: 'Layanan Publik', status: 'Mati', server_ip: '36.66.125.18', lokasi: 'Diskominfo' },
];

// 17 Kecamatan resmi di Kabupaten Purwakarta + contoh desa sample (Halaman 3: Desa.id)
export const KECAMATAN_DESA_SAMPLE = [
  { kecamatan: 'BABAKANCIKAO', desa: ['Babakancikao', 'Cicadas', 'Cilangkap', 'Cigelan', 'Hegarmanah', 'Kadumekar', 'Maracang', 'Mulyamekar'] },
  { kecamatan: 'BOJONG', desa: ['Bojong Barat', 'Bojong Timur', 'Cibingbin', 'Cihanjawar', 'Cikeris', 'Cileunca', 'Cipeundeuy', 'Kertasari'] },
  { kecamatan: 'BUNGURSARI', desa: ['Bungursari', 'Cibening', 'Cibodas', 'Cibungur', 'Cikopo', 'Cinangka', 'Ciungwanara', 'Dangdeur'] },
  { kecamatan: 'CAMPAKA', desa: ['Benteng', 'Campaka', 'Campakasari', 'Cijunti', 'Cikumpay', 'Cimahi', 'Cirende', 'Cisaat'] },
  { kecamatan: 'CIBATU', desa: ['Cibatu', 'Cibukamanah', 'Cikadu', 'Cilandak', 'Cipancur', 'Ciparungsari', 'Cipinang', 'Karyamekar'] },
  { kecamatan: 'DARANGDAN', desa: ['Cilingga', 'Darangdan', 'Depok', 'Gununghejo', 'Legoksari', 'Linggamukti', 'Linggasari', 'Mekarsari'] },
  { kecamatan: 'JATILUHUR', desa: ['Bunder', 'Cibinong', 'Cikaobandung', 'Cilegong', 'Cisalada', 'Jatiluhur', 'Jatimekar', 'Kembangkuning'] },
  { kecamatan: 'KIARAPEDES', desa: ['Cibeber', 'Ciracas', 'Gardu', 'Kiarapedes', 'Margaluyu', 'Mekarjaya', 'Parakan Garokgek', 'Pusakamulya'] },
  { kecamatan: 'MANIIS', desa: ['Cijati', 'Ciramahilir', 'Citamiang', 'Gunungkarung', 'Pasirjambu', 'Sinargalih', 'Sukamukti', 'Tegaldatar'] },
  { kecamatan: 'PASAWAHAN', desa: ['Cihuni', 'Ciherang', 'Cidahu', 'Kertajaya', 'Lebakanyar', 'Margasari', 'Pasawahan', 'Pasawahan Kidul'] },
  { kecamatan: 'PLERED', desa: ['Anjun', 'Babakansari', 'Cibogogirang', 'Cibogohilir', 'Citeko', 'Citeko Kaler', 'Gandasoli', 'Linggarsari'] },
  { kecamatan: 'PONDOKSALAM', desa: ['Bungurjaya', 'Galudra', 'Gurudug', 'Parakansalam', 'Pondokbungur', 'Salamjaya', 'Salammulya', 'Situ'] },
  { kecamatan: 'PURWAKARTA', desa: ['Citalang', 'Nagri Kaler', 'Nagri Kidul', 'Nagri Tengah', 'Ciseureuh', 'Munjuljaya', 'Sindangkasih', 'Tegalmunjul'] },
  { kecamatan: 'SUKASARI', desa: ['Ciririp', 'Kertamanah', 'Kutamanah', 'Parungbanteng', 'Sukasari'] },
  { kecamatan: 'SUKATANI', desa: ['Cianting', 'Cianting Utara', 'Cibodas', 'Cijantung', 'Cilalawi', 'Cipicung', 'Malangnengah', 'Sukatani'] },
  { kecamatan: 'TEGALWARU', desa: ['Batutumpang', 'Cadassari', 'Cadasmekar', 'Cisarua', 'Citalang', 'Galumpit', 'Karoya', 'Tegalwaru'] },
  { kecamatan: 'WANAYASA', desa: ['Babakan', 'Ciawi', 'Cibuntu', 'Legokhuni', 'Nagrog', 'Nangerang', 'Raharja', 'Wanayasa'] },
];
