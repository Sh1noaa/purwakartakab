import React from 'react';

const FOLDER_DEFS = [
  {
    key: 'OPD',
    title: 'OPD',
    unit: 'instansi',
    tone: 'blue',
    desc: 'Dinas, Badan, Sekretariat, Inspektorat, RSUD & Satpol PP',
    peeks: [
      { type: 'logo', src: '/assets/logo-dinas/bapenda.jpg', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-dinas/disdik.png', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-dinas/dputr.jpg', bg: '#ffffff' },
    ],
    stickerLeft: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3.5" y="7" width="17" height="12.5" rx="2.5" fill="#dbeafe" stroke="#0b5cad" strokeWidth="1.9" />
        <path d="M8.5 7V5.2A1.7 1.7 0 0 1 10.2 3.5h3.6a1.7 1.7 0 0 1 1.7 1.7V7" stroke="#0b5cad" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M3.5 12h17" stroke="#0b5cad" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="1.4" fill="#0b5cad" />
      </svg>
    ),
    stickerRight: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 20h18" stroke="#0b5cad" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M5 20V9l7-4 7 4v11" fill="#dbeafe" stroke="#0b5cad" strokeWidth="1.9" strokeLinejoin="round" />
        <path d="M9.5 20v-5h5v5" fill="#ffffff" stroke="#0b5cad" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="12" cy="10.5" r="1.4" fill="#0b5cad" />
      </svg>
    ),
  },
  {
    key: 'Kecamatan',
    title: 'Kecamatan',
    unit: 'kecamatan',
    tone: 'cyan',
    desc: 'Wilayah administrasi kecamatan di Kabupaten Purwakarta',
    peeks: [
      { type: 'logo', src: '/assets/logo-purwakarta-hd.png', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-purwakarta-hd.png', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-purwakarta-hd.png', bg: '#ffffff' },
    ],
    stickerLeft: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 21s-6.5-5.2-6.5-10.5a6.5 6.5 0 1 1 13 0C18.5 15.8 12 21 12 21Z"
          fill="#cffafe"
          stroke="#0891b2"
          strokeWidth="2"
        />
        <circle cx="12" cy="10.5" r="2.4" fill="#0891b2" />
      </svg>
    ),
    stickerRight: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="#ecfeff" stroke="#0e7490" strokeWidth="1.9" />
        <polygon points="12,6.5 14.4,12 12,17.5 9.6,12" fill="#0891b2" />
        <circle cx="12" cy="12" r="1.5" fill="#ffffff" />
      </svg>
    ),
  },
  {
    key: 'Kelurahan',
    title: 'Kelurahan',
    unit: 'kelurahan',
    tone: 'amber',
    desc: 'Kelurahan resmi di wilayah perkotaan Purwakarta',
    peeks: [
      { type: 'logo', src: '/assets/logo-purwakarta-hd.png', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-purwakarta-hd.png', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-purwakarta-hd.png', bg: '#ffffff' },
    ],
    stickerLeft: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="8" width="7" height="12" rx="1.5" fill="#fde68a" stroke="#b45309" strokeWidth="1.8" />
        <rect x="11" y="4" width="9" height="16" rx="1.5" fill="#fef3c7" stroke="#d97706" strokeWidth="1.8" />
        <path d="M14 8h3M14 11.5h3M14 15h3M7 11.5h1.5M7 15h1.5" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
    stickerRight: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="9" r="3.2" fill="#fde68a" stroke="#b45309" strokeWidth="1.8" />
        <path d="M6.5 19c.8-3 2.8-4.5 5.5-4.5s4.7 1.5 5.5 4.5" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: 'Desa',
    title: 'Desa',
    unit: 'desa',
    tone: 'green',
    desc: 'Desa resmi terdata di 17 kecamatan Purwakarta',
    peeks: [
      { type: 'logo', src: '/assets/logo-purwakarta-hd.png', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-purwakarta-hd.png', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-purwakarta-hd.png', bg: '#ffffff' },
    ],
    stickerLeft: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M3.5 11.5 12 4.5l8.5 7V19.5a1 1 0 0 1-1 1h-5v-5.5h-5v5.5h-5a1 1 0 0 1-1-1v-8Z"
          fill="#d1fae5"
          stroke="#059669"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    ),
    stickerRight: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M19.5 4.5C12.5 4.5 7 9 6 16.5c4.5-.5 11-3.5 13.5-12Z"
          fill="#a7f3d0"
          stroke="#047857"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M5 19.5c2.5-3.5 6-6.5 10.5-9.5" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: 'Puskesmas',
    title: 'Puskesmas',
    unit: 'puskesmas',
    tone: 'violet',
    desc: 'Unit layanan kesehatan masyarakat (Puskesmas) Kabupaten Purwakarta',
    peeks: [
      { type: 'logo', src: '/assets/logo-puskesmas/jatiluhur.png', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-puskesmas/campaka.webp', bg: '#ffffff' },
      { type: 'logo', src: '/assets/logo-puskesmas/plered.webp', bg: '#ffffff' },
    ],
    stickerLeft: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="4.5" fill="#ede9fe" stroke="#6d28d9" strokeWidth="1.9" />
        <path d="M12 8v8M8 12h8" stroke="#6d28d9" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
    stickerRight: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 20s-7-4.5-7-9.6A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7 2.9C19 15.5 12 20 12 20Z"
          fill="#fbcfe8"
          stroke="#be185d"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

/**
 * Grid Kartu Folder 3D Kaca Buram (Frosted Glass) Beranimasi:
 * Mengacu pada desain folder 3D @ilyamiskov:
 * - 3 kartu mini mengintip dari dalam folder dan mengembang naik saat hover/aktif
 * - Penutup kaca buram (frosted glass) membuka miring 3D dengan 2 stiker tepi putih
 * - Judul tebal + pil jumlah rapi di bawah setiap folder
 */
export default function MasterFolderGrid({
  counts = {},
  activeJenis = 'all',
  loading = false,
  onSelectJenis,
  opdStageRef,
  opdCardRef,
  embedded = false,
}) {
  return (
    <section
      className={`${embedded ? 'mfolder-section is-embedded' : 'bento-card mfolder-section'}`}
      aria-label="Ringkasan kategori Data Master"
    >
      <div className="mfolder-section-head">
        <h2 className="flist-section-title">Kategori Data Master</h2>
        <p className="flist-section-hint">
          Pilih folder kategori di bawah untuk melihat daftar <strong>OPD, Kecamatan, Kelurahan, Desa, atau Puskesmas</strong> Kabupaten Purwakarta
        </p>
      </div>

      <div className="mfolder-grid" role="list">
        {FOLDER_DEFS.map((folder, index) => {
          const count = Number(counts[folder.key] ?? 0);
          const isActive = activeJenis === folder.key;
          const isEmpty = !loading && count === 0;
          const isOpd = folder.key === 'OPD';

          return (
            <button
              key={folder.key}
              ref={isOpd ? opdCardRef : undefined}
              type="button"
              role="listitem"
              className={[
                'mfolder-card',
                `is-tone-${folder.tone}`,
                isActive ? 'is-active' : '',
                isEmpty ? 'is-empty' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ '--folder-delay': `${index * 65}ms` }}
              onClick={() => onSelectJenis?.(isActive ? 'all' : folder.key)}
              aria-pressed={isActive}
              title={folder.desc}
            >
              {/* Wadah Folder 3D Kaca Buram */}
              <div
                ref={isOpd ? opdStageRef : undefined}
                className="mfolder-stage"
                aria-hidden="true"
              >
                {/* Lapisan Belakang + Tab Folder */}
                <div className="mfolder-back">
                  <span className="mfolder-tab" />
                </div>

                {/* 3 Kartu Mini di Dalam Folder (Naik & Mekar saat Hover/Aktif) */}
                <div className="mfolder-peeks">
                  {folder.peeks.map((peek, pIdx) => (
                    <span
                      key={pIdx}
                      className={`mfolder-peek mfolder-peek-${pIdx} ${peek.type === 'logo' ? 'has-logo' : 'has-tile'}`}
                      style={{ background: peek.bg, color: peek.color || '#0f172a' }}
                    >
                      {peek.type === 'logo' ? (
                        <img src={peek.src} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <span className="mfolder-peek-tile">
                          <span className="mfolder-peek-label">{peek.label}</span>
                          <span className="mfolder-peek-bar" />
                        </span>
                      )}
                    </span>
                  ))}
                </div>

                {/* Penutup Depan Kaca Buram (Frosted Glass Flap) + 2 Stiker Die-Cut */}
                <div className="mfolder-front">
                  <span className="mfolder-gloss" />
                  <span className="mfolder-sticker mfolder-sticker-left">
                    {folder.stickerLeft}
                  </span>
                  <span className="mfolder-sticker mfolder-sticker-right">
                    {folder.stickerRight}
                  </span>
                </div>
              </div>

              {/* Judul & Pil Jumlah Persis Referensi + Indikator Klik */}
              {isActive && (
                <span className="mfolder-active-badge" aria-hidden="true">
                  Dipilih ✓
                </span>
              )}
              <div className="mfolder-meta">
                <span className="mfolder-title">{folder.title}</span>
                <span className="mfolder-count-pill">
                  <span>{loading ? '...' : `${count} ${folder.unit}`}</span>
                  <span className="mfolder-pill-arrow" aria-hidden="true">→</span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
