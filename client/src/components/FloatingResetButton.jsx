import React from 'react';

/**
 * Tombol Reset Filter melayang di pojok kanan bawah saat ada filter/instansi yang aktif,
 * didesain bersih terang selaras tema masing-masing panel (non-gelap).
 */
export default function FloatingResetButton({
  visible = false,
  label = '',
  theme = 'blue',
  onReset,
}) {
  if (!visible || typeof onReset !== 'function') return null;

  return (
    <div className="floating-reset-wrap" role="region" aria-label="Reset filter aktif">
      <button
        type="button"
        className={`floating-reset-btn is-theme-${theme}`}
        onClick={onReset}
        title="Hapus semua filter dan tampilkan seluruh data kembali"
      >
        <span className="floating-reset-icon" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="floating-reset-copy">
          <strong>Reset Filter</strong>
          {label && <small>{label}</small>}
        </span>
      </button>
    </div>
  );
}
