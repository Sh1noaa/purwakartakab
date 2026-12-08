import React from 'react';

export default function ExportButton({ onClick, exporting = false, label = 'Unduh Excel (CSV)' }) {
  return (
    <button
      type="button"
      className="btn-pill-dark"
      onClick={onClick}
      disabled={exporting}
      title="Simpan daftar yang tampil sekarang ke file Excel / CSV"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="7 10 12 15 17 10" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="12" y1="15" x2="12" y2="3" strokeLinecap="round" />
      </svg>
      <span>{exporting ? 'Menyiapkan...' : label}</span>
    </button>
  );
}
