import React from 'react';

const GUIDE_TEXT = {
  subdomain: [
    ['1. Pilih Menu', 'Gunakan menu di atas untuk melihat Website Dinas, Katalog Aplikasi, atau Website Desa'],
    ['2. Saring Daftar', 'Pilih jenis website, dinas tertentu, atau klik batang grafik'],
    ['3. Info & Kontak PIC', 'Klik baris website di tabel untuk melihat info lengkap & kontak penanggung jawab'],
  ],
  katalog: [
    ['1. Cek Ketersediaan', 'Hijau = Aktif (bisa diakses), Merah = Sedang Tidak Aktif'],
    ['2. Saring Cepat', 'Klik jenis layanan atau klik aplikasi di tabel untuk melihat detail & kontak PIC'],
    ['3. Simpan Daftar', 'Klik tombol Unduh Excel untuk menyimpan daftar layanan ke perangkat Anda'],
  ],
  desa: [
    ['1. Cek Website Desa', 'Lihat desa mana saja di Purwakarta yang sudah memiliki website resmi'],
    ['2. Pilih Kecamatan', 'Klik nama kecamatan di daftar kanan untuk melihat daftar desanya'],
    ['3. Info & Kontak Desa', 'Klik alamat website desa di tabel untuk melihat detail & kontak pengelola'],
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
