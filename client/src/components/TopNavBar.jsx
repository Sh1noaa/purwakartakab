import React, { useState, useEffect, useRef } from 'react';

export const PAGES = [
  {
    id: 'master',
    path: '/',
    label: 'Data Master',
    fullLabel: 'Data Master Purwakarta',
    searchHint: 'Cari OPD, kecamatan, kelurahan, desa...',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 7a2 2 0 0 1 2-2h4.6a2 2 0 0 1 1.6.8l1.2 1.6a2 2 0 0 0 1.6.8H19a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'subdomain',
    path: '/subdomain',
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
  onSearchSubmit,
  hideSearchAtTop = false,
  showGuide,
  onToggleGuide,
}) {
  const current = PAGES.find((p) => p.id === activePage) || PAGES[0];
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobilePastHero, setMobilePastHero] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchInputRef = useRef(null);
  const navSearchWrapRef = useRef(null);
  const headerRef = useRef(null);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [activePage]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onOutsideClick = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
      e.preventDefault();
      // Jika sedang di atas halaman Data Master (pencarian di hero), fokuskan input pencarian hero
      const heroInput = document.querySelector('.mstage-search-input');
      if (hideSearchAtTop && !isScrolled && heroInput && window.innerWidth > 880) {
        heroInput.focus();
      } else {
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hideSearchAtTop, isScrolled]);

  useEffect(() => {
    let rafId = null;
    const updateScroll = () => {
      rafId = null;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      if (window.innerWidth <= 880) {
        setIsScrolled(false);
        setMobilePastHero(y > 320);
        return;
      }
      setMobilePastHero(false);
      setIsScrolled((prev) => (prev ? y > 12 : y > 24));
    };

    const onScrollOrResize = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const isMasterTop = hideSearchAtTop && !isScrolled && !mobilePastHero;

  // Pastikan kolom pencarian navbar yang tersembunyi di puncak Data Master tidak bisa di-Tab (React 18 tidak meneruskan prop inert)
  useEffect(() => {
    const el = navSearchWrapRef.current;
    if (!el) return;
    el.inert = isMasterTop;
  }, [isMasterTop]);

  return (
    <header
      ref={headerRef}
      className={`nav-header ${isScrolled ? 'is-scrolled' : ''} ${isMasterTop ? 'is-master-top' : ''} ${mobileMenuOpen ? 'is-mobile-open' : ''}`}
      role="banner"
    >
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>
      <div className="nav-inner">
        {/* Kiri: Logo Diskominfo Purwakarta HD */}
        <button
          type="button"
          className="nav-brand"
          onClick={() => onNavigate('master')}
          title="Kembali ke halaman utama Data Master"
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
          {isMasterTop && (
            <span className="nav-mobile-page-pill" aria-hidden="true">
              {current.label}
            </span>
          )}
          <div
            ref={navSearchWrapRef}
            className="nav-search"
            role="search"
            aria-hidden={isMasterTop || undefined}
          >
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
              ref={searchInputRef}
              type="search"
              className="nav-search-input"
              tabIndex={isMasterTop ? -1 : 0}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  e.preventDefault();
                  onSearchSubmit?.();
                }
              }}
              placeholder={current.searchHint}
              aria-label={current.searchHint}
            />
            {searchQuery ? (
              <button
                type="button"
                className="nav-search-clear"
                tabIndex={isMasterTop ? -1 : 0}
                onClick={() => onSearchChange('')}
                aria-label="Hapus pencarian"
                title="Hapus pencarian"
              >
                ×
              </button>
            ) : (
              <kbd className="nav-search-kbd" aria-hidden="true" title="Tekan / untuk langsung mencari">
                /
              </kbd>
            )}
          </div>

          <button
            type="button"
            className={`nav-icon-btn nav-help-btn ${showGuide ? 'is-active' : ''}`}
            onClick={onToggleGuide}
            aria-pressed={showGuide}
            aria-label="Panduan cara pakai portal"
            title={showGuide ? 'Sembunyikan panduan cara pakai' : 'Tampilkan panduan cara pakai'}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.1-2.5 3.6" strokeLinecap="round" />
              <circle cx="12" cy="17" r="0.8" fill="currentColor" />
            </svg>
            <span className="nav-help-label">Panduan</span>
          </button>

          <a
            href="https://purwakartakab.go.id"
            target="_blank"
            rel="noopener noreferrer"
            className="nav-seal-link"
            title="Portal Resmi Pemerintah Kabupaten Purwakarta (buka di tab baru)"
            aria-label="Portal Resmi Pemerintah Kabupaten Purwakarta"
          >
            <img
              src="/assets/logo-purwakarta.png"
              alt="Lambang Kabupaten Purwakarta"
              className="nav-seal-img"
            />
          </a>

          <button
            type="button"
            className={`nav-icon-btn nav-hamburger-btn ${mobileMenuOpen ? 'is-open' : ''}`}
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            title={mobileMenuOpen ? 'Tutup menu' : 'Menu halaman'}
          >
            <span className="nav-hamburger-lines" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      {/* Menu Hamburger Mobile dengan Animasi Smooth */}
      <div
        id="mobile-nav-drawer"
        className={`nav-mobile-drawer ${mobileMenuOpen ? 'is-open' : ''}`}
        aria-hidden={!mobileMenuOpen}
      >
        <div className="nav-mobile-drawer-inner">
          <nav className="nav-mobile-list" aria-label="Menu Navigasi Mobile">
            {PAGES.map((page) => {
              const isActive = activePage === page.id;
              return (
                <button
                  key={page.id}
                  type="button"
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  className={`nav-mobile-item ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    onNavigate(page.id);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className="nav-mobile-item-icon">{page.icon}</span>
                  <span className="nav-mobile-item-label">{page.label}</span>
                  {isActive && <span className="nav-mobile-active-dot" aria-hidden="true" />}
                </button>
              );
            })}
            <div className="nav-mobile-divider" aria-hidden="true" />
            <button
              type="button"
              tabIndex={mobileMenuOpen ? 0 : -1}
              className={`nav-mobile-item nav-mobile-guide ${showGuide ? 'is-active' : ''}`}
              onClick={() => {
                onToggleGuide?.();
                setMobileMenuOpen(false);
              }}
            >
              <span className="nav-mobile-item-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                  <circle cx="12" cy="12" r="9.5" />
                  <path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.1-2.5 3.6" strokeLinecap="round" />
                  <circle cx="12" cy="17" r="0.8" fill="currentColor" />
                </svg>
              </span>
              <span className="nav-mobile-item-label">
                {showGuide ? 'Sembunyikan Panduan' : 'Panduan Cara Pakai'}
              </span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
