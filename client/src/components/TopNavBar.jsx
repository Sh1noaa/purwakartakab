import React from 'react';

export const PAGES = [
  {
    id: 'subdomain',
    path: '/',
    label: 'Data Subdomain',
    fullLabel: 'Data Subdomain Purwakarta',
    searchHint: 'Cari website, layanan, atau dinas...',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
    ),
  },
  {
    id: 'katalog',
    path: '/katalog',
    label: 'Katalog Aplikasi',
    fullLabel: 'Katalog Aplikasi Kab. Purwakarta',
    searchHint: 'Cari aplikasi atau layanan publik...',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    id: 'desa',
    path: '/desa',
    label: 'Website Desa.id',
    fullLabel: 'Direktori Website Desa.id',
    searchHint: 'Cari nama desa atau kecamatan...',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export default function TopNavBar({
  activePage,
  onNavigate,
  searchQuery,
  onSearchChange,
  showGuide,
  onToggleGuide,
}) {
  const current = PAGES.find((p) => p.id === activePage) || PAGES[0];

  return (
    <header className="nav-header" role="banner">
      <div className="nav-inner">
        {/* Kiri: Logo Diskominfo Purwakarta HD */}
        <button
          type="button"
          className="nav-brand"
          onClick={() => onNavigate('subdomain')}
          title="Kembali ke halaman Data Subdomain"
        >
          <span className="nav-brand-badge">
            <img
              src="/assets/logo-diskominfo-mark.png"
              alt="Logo Diskominfo Purwakarta"
              className="nav-brand-logo"
            />
          </span>
          <span className="nav-brand-text">
            <span className="nav-brand-name">Diskominfo</span>
            <span className="nav-brand-sub">Kab. Purwakarta</span>
          </span>
        </button>

        {/* Tengah: Floating Pill Navbar (ikon + label jelas) */}
        <nav className="nav-pill-group" aria-label="Pilih Halaman Dashboard">
          {PAGES.map((page) => {
            const isActive = activePage === page.id;
            return (
              <button
                key={page.id}
                type="button"
                className={`nav-pill-item ${isActive ? 'is-active' : ''}`}
                onClick={() => onNavigate(page.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                {page.icon}
                <span>{page.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Kanan: Pencarian Sederhana + Panduan (?) + Status DB + Lambang Purwakarta HD */}
        <div className="nav-actions">
          <div className="nav-search" role="search">
            <svg
              className="nav-search-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              className="nav-search-input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={current.searchHint}
              aria-label={current.searchHint}
            />
            {searchQuery && (
              <button
                type="button"
                className="nav-search-clear"
                onClick={() => onSearchChange('')}
                aria-label="Hapus pencarian"
                title="Hapus pencarian"
              >
                ×
              </button>
            )}
          </div>

          <button
            type="button"
            className={`nav-icon-btn ${showGuide ? 'is-active' : ''}`}
            onClick={onToggleGuide}
            aria-pressed={showGuide}
            aria-label="Tampilkan atau sembunyikan panduan singkat"
            title={showGuide ? 'Sembunyikan panduan cara pakai' : 'Tampilkan panduan cara pakai'}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.1-2.5 3.6" strokeLinecap="round" />
              <circle cx="12" cy="17" r="0.8" fill="currentColor" />
            </svg>
          </button>

          <div
            className="nav-seal-btn"
            title="Pemerintah Kabupaten Purwakarta"
            aria-label="Lambang Kabupaten Purwakarta"
          >
            <img
              src="/assets/logo-purwakarta.png"
              alt="Lambang Kabupaten Purwakarta"
              className="nav-seal-img"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
