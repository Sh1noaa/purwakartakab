  import React from 'react';

const GUIDE_TEXT = {
  master: [
    ['1. Pilih Folder Kategori', 'Klik folder OPD, Kecamatan, Kelurahan, Desa, atau Puskesmas untuk menyaring daftar'],
    ['2. Cari Instansi', 'Ketik nama dinas, kecamatan, atau kelurahan pada kolom pencarian di atas'],
    ['3. Jelajahi Halaman Lain', 'Gunakan menu atas untuk membuka Data Subdomain, Katalog Aplikasi, atau Website Desa.id'],
  ],
  subdomain: [
    ['1. Pilih Menu', 'Gunakan menu navigasi untuk melihat Data Subdomain, Katalog Aplikasi, atau Website Desa.id'],
    ['2. Saring Daftar', 'Pilih jenis website, dinas tertentu, atau klik batang grafik'],
    ['3. Info & Kontak PIC', 'Klik baris website di daftar untuk melihat info lengkap & kontak penanggung jawab'],
  ],
  katalog: [
    ['1. Pilih Sektor Layanan', 'Saring berdasarkan Layanan Publik atau Administrasi Pemerintahan'],
    ['2. Lihat Detail & PIC', 'Klik baris aplikasi di tabel untuk melihat deskripsi layanan & kontak PIC'],
    ['3. Salin & Kunjungi', 'Salin alamat URL atau buka website aplikasi langsung dari panel detail'],
  ],
  desa: [
    ['1. Cek Website Desa', 'Lihat daftar website resmi desa (*.desa.id) di seluruh kecamatan Purwakarta'],
    ['2. Pilih Kecamatan', 'Klik nama kecamatan di grafik atau daftar kecamatan di bawah untuk menyaring desanya'],
    ['3. Info & Kontak Desa', 'Klik alamat website desa di daftar untuk melihat detail & kontak pengelola'],
  ],
};

export default function GuideBanner({ activePage, onDismiss }) {
  const items = GUIDE_TEXT[activePage] || GUIDE_TEXT.subdomain;

  return (
    <div className="guide-bar" role="region" aria-label="Panduan singkat penggunaan">
      <div className="guide-bar-main">
        <span className="guide-badge">Panduan</span>
        <div className="guide-steps">
          {items.map(([title, desc]) => (
            <span key={title}>
              <strong>{title}:</strong> {desc}
            </span>
          ))}
        </div>
      </div>
      <button type="button" className="guide-close" onClick={onDismiss}>
        Mengerti ✕
      </button>
    </div>
  );
}
