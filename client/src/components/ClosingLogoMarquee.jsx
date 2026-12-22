import React, { useMemo } from 'react';
import { getOpdLogo } from '../utils/opdLogos.js';

const MARQUEE_DINAS = [
  { singkatan: 'BAPENDA', label: 'Bapenda' },
  { singkatan: 'DISDIK', label: 'Disdik' },
  { singkatan: 'BKPSDM', label: 'BKPSDM' },
  { singkatan: 'BAPPERIDA', label: 'Bapperida' },
  { singkatan: 'DISNAKERTRANS', label: 'Disnakertrans' },
  { singkatan: 'DISARPUS', label: 'Disarpus' },
  { singkatan: 'DPUTR', label: 'DPUTR' },
  { singkatan: 'DISPORAPARBUD', label: 'Disporaparbud' },
  { singkatan: 'DINKES', label: 'Dinkes' },
  { singkatan: 'DLH', label: 'DLH' },
  { singkatan: 'DISDUKCAPIL', label: 'Disdukcapil' },
  { singkatan: 'DKUPP', label: 'DKUPP' },
  { singkatan: 'BKAD', label: 'BKAD' },
  { singkatan: 'BPBD', label: 'BPBD' },
  { singkatan: 'DISHUB', label: 'Dishub' },
  { singkatan: 'DINSOS P3A', label: 'Dinsos P3A' },
  { singkatan: 'DPMD', label: 'DPMD' },
  { singkatan: 'DPPKB', label: 'DPPKB' },
  { singkatan: 'BAKESBANGPOL', label: 'Bakesbangpol' },
  { singkatan: 'KEC. DARANGDAN', label: 'Kec. Darangdan' },
  { singkatan: 'KEC. BUNGURSARI', label: 'Kec. Bungursari' },
];

/**
 * Seksi penutup paling bawah bergaya Mobbin (Gambar 3):
 * - Headline besar 2 baris di tengah + subjudul singkat + 2 tombol pill (hitam & putih)
 * - 3 baris marquee horizontal logo-logo instansi Purwakarta bergerak bolak-balik secara mulus
 */
export default function ClosingLogoMarquee({
  activePage = 'subdomain',
  onNavigate,
  onSelectSingkatan,
}) {
  const rows = useMemo(() => {
    const withLogo = MARQUEE_DINAS.map((item) => ({
      ...item,
      logo: getOpdLogo(item.singkatan, item.label),
    }));
    const row1 = withLogo.slice(0, 7);
    const row2 = withLogo.slice(7, 14);
    const row3 = withLogo.slice(14, 21);
    return [row1, row2, row3];
  }, []);

  const primaryAction =
    activePage === 'master'
      ? { label: 'Lihat Data Subdomain', target: 'subdomain' }
      : activePage === 'katalog'
      ? { label: 'Data Subdomain', target: 'subdomain' }
      : { label: 'Lihat Katalog Aplikasi', target: 'katalog' };

  const secondaryAction =
    activePage === 'master'
      ? { label: 'Katalog Aplikasi →', target: 'katalog' }
      : activePage === 'desa'
      ? { label: 'Data Subdomain →', target: 'subdomain' }
      : { label: 'Direktori Desa.id →', target: 'desa' };

  return (
    <section className="closing-marquee-card" aria-label="Akses seluruh layanan digital Purwakarta">
      <img
        src="/assets/deco-3d/vault.png"
        alt=""
        aria-hidden="true"
        className="deco-3d deco-marquee-left"
      />
      <img
        src="/assets/deco-3d/certificate.png"
        alt=""
        aria-hidden="true"
        className="deco-3d deco-marquee-right"
      />
      <div className="closing-marquee-head">
        <h2 className="closing-marquee-title">
          <span>Akses seluruh layanan</span>
          <span>dalam satu tempat.</span>
        </h2>
        <p className="closing-marquee-sub">
          Direktori terbuka untuk seluruh website resmi instansi, katalog aplikasi publik, dan website desa Kabupaten Purwakarta.
        </p>

        <div className="closing-marquee-actions">
          <button
            type="button"
            className="closing-btn-dark"
            onClick={() => onNavigate?.(primaryAction.target)}
          >
            {primaryAction.label}
          </button>
          <button
            type="button"
            className="closing-btn-outline"
            onClick={() => onNavigate?.(secondaryAction.target)}
          >
            {secondaryAction.label}
          </button>
        </div>
      </div>

      {/* 3 Baris Marquee Horizontal Logo Instansi (Arah Bergantian) */}
      <div className="closing-marquee-wall" aria-label="Logo dinas dan instansi Purwakarta">
        {rows.map((rowItems, rowIdx) => (
          <div
            key={rowIdx}
            className={`closing-marquee-track ${rowIdx % 2 === 1 ? 'is-reverse' : ''}`}
          >
            <div className="closing-marquee-inner">
              {[...rowItems, ...rowItems].map((item, idx) => {
                const isDuplicate = idx >= rowItems.length;
                const handleChipClick = () => {
                  if (typeof onSelectSingkatan === 'function') {
                    onSelectSingkatan(item.singkatan);
                  } else if (typeof onNavigate === 'function') {
                    onNavigate('subdomain', { search: item.singkatan });
                  }
                };
                return (
                  <button
                    key={`${item.singkatan}-${idx}`}
                    type="button"
                    className="closing-brand-chip"
                    onClick={handleChipClick}
                    title={`Lihat layanan ${item.label}`}
                    aria-hidden={isDuplicate ? 'true' : undefined}
                    tabIndex={isDuplicate ? -1 : undefined}
                  >
                    <span className="closing-brand-icon" aria-hidden="true">
                      <img src={item.logo} alt="" loading="lazy" decoding="async" />
                    </span>
                    <span className="closing-brand-name">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
