import React from 'react';

const GUIDE_TEXT = {
  subdomain: [
    ['1. Pindah Halaman', 'Klik menu biru di atas'],
    ['2. Saring Data', 'Pilih kategori atau klik batang grafik'],
    ['3. Buka Website', 'Klik alamat biru di tabel untuk langsung membuka'],
  ],
  katalog: [
    ['1. Cek Status', 'Hijau = Aktif (bisa dibuka), Merah = Mati'],
    ['2. Filter Cepat', 'Klik jenis layanan atau alamat server (IP)'],
    ['3. Unduh Data', 'Klik tombol Unduh Excel (CSV) di kanan atas'],
  ],
  desa: [
    ['1. Lihat Cakupan', 'Grafik lingkaran & batang menunjukkan % desa aktif'],
    ['2. Pilih Kecamatan', 'Klik nama kecamatan di daftar kanan'],
    ['3. Cek Domain', 'Klik link *.desa.id atau tombol Salin pada tabel'],
  ],
};

export default function GuideBanner({ activePage, onDismiss }) {
  const items = GUIDE_TEXT[activePage] || GUIDE_TEXT.subdomain;

  return (
    <div className="guide-bar" role="region" aria-label="Panduan singkat penggunaan">
      <div className="guide-bar-main">
        <span className="guide-badge">Cara Pakai</span>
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
