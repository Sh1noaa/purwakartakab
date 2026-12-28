import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import TopNavBar, { PAGES } from './components/TopNavBar.jsx';
import MobileBottomNav from './components/MobileBottomNav.jsx';
import GuideBanner from './components/GuideBanner.jsx';
import BackToTopButton from './components/BackToTopButton.jsx';
import DataMasterPage from './pages/DataMasterPage.jsx';

const SubdomainPage = lazy(() => import('./pages/SubdomainPage.jsx'));
const KatalogAplikasiPage = lazy(() => import('./pages/KatalogAplikasiPage.jsx'));
const DesaPage = lazy(() => import('./pages/DesaPage.jsx'));
const AdminPortalPage = lazy(() => import('./pages/AdminPortalPage.jsx'));

// Path tersembunyi khusus administrator (tidak pernah ditampilkan di navigasi publik)
const HIDDEN_ADMIN_PATH = '/gerbang-kelola-pwk';

function resolvePageFromPath(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === HIDDEN_ADMIN_PATH) return 'admin';
  if (clean === '/subdomain') return 'subdomain';
  if (clean === '/katalog') return 'katalog';
  if (clean === '/desa') return 'desa';
  return 'master';
}

function readInitialQuery() {
  if (typeof window === 'undefined') return '';
  try {
    return new URLSearchParams(window.location.search).get('q') || '';
  } catch {
    return '';
  }
}

export default function App() {
  const [activePage, setActivePage] = useState(() => resolvePageFromPath(window.location.pathname));
  const [searchQuery, setSearchQuery] = useState(() => readInitialQuery());
  const [debouncedSearch, setDebouncedSearch] = useState(() => readInitialQuery().trim());
  const [resetSignal, setResetSignal] = useState(0);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Sinkronkan kata kunci pencarian (?q=) ke URL agar bisa di-refresh & dibagikan
  useEffect(() => {
    if (activePage === 'admin') return;
    try {
      const url = new URL(window.location.href);
      if (debouncedSearch) {
        url.searchParams.set('q', debouncedSearch);
      } else {
        url.searchParams.delete('q');
      }
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // Abaikan jika URL API tidak tersedia
    }
  }, [debouncedSearch, activePage]);

  useEffect(() => {
    if (activePage === 'admin') return;
    const pageMeta = PAGES.find((p) => p.id === activePage) || PAGES[0];
    document.title = `${pageMeta.fullLabel} - Diskominfo Purwakarta`;
  }, [activePage]);

  useEffect(() => {
    const onPopState = () => {
      const nextQ = readInitialQuery();
      setActivePage(resolvePageFromPath(window.location.pathname));
      setSearchQuery(nextQ);
      setDebouncedSearch(nextQ.trim());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Animasi scroll-reveal halus dari bawah ke atas (one-shot IntersectionObserver, ringan di semua perangkat)
  useEffect(() => {
    if (activePage === 'admin') return undefined;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    let io = null;
    let retryTimer = 0;

    const attachReveal = () => {
      const stack = document.querySelector('.page-transition-stage .page-stack');
      if (!stack) {
        retryTimer = window.setTimeout(attachReveal, 80);
        return;
      }

      const targets = Array.from(stack.children).filter(
        (el) =>
          !el.classList.contains('floating-reset-wrap') &&
          !el.classList.contains('active-filter-bar') &&
          !el.classList.contains('alert-banner')
      );

      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
      );

      const vh = window.innerHeight || 800;
      targets.forEach((el, idx) => {
        const rect = el.getBoundingClientRect();
        // Elemen pertama
        if (idx === 0 || rect.top < vh * 0.92) {
          el.classList.remove('scroll-reveal-item');
          el.classList.add('is-visible');
        } else {
          el.classList.add('scroll-reveal-item');
          io.observe(el);
        }
      });
    };

    const rafId = requestAnimationFrame(attachReveal);
    return () => {
      cancelAnimationFrame(rafId);
      if (retryTimer) window.clearTimeout(retryTimer);
      if (io) io.disconnect();
    };
  }, [activePage]);

  const handleNavigate = useCallback((pageId, opts = {}) => {
    const target = PAGES.find((p) => p.id === pageId) || PAGES[0];
    const nextSearch = typeof opts?.search === 'string' ? opts.search : '';
    setActivePage(target.id);
    setSearchQuery(nextSearch);
    setDebouncedSearch(nextSearch.trim());
    const nextUrl = nextSearch ? `${target.path}?q=${encodeURIComponent(nextSearch.trim())}` : target.path;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    if (nextSearch) {
      setTimeout(() => {
        const tbl = document.querySelector('.table-card');
        if (tbl) tbl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 280);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSearchSubmit = useCallback(() => {
    setDebouncedSearch(searchQuery.trim());
    requestAnimationFrame(() => {
      const tbl = document.querySelector('.table-card');
      if (tbl) {
        tbl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }, [searchQuery]);

  const handleReset = useCallback(() => {
    setSearchQuery('');
    setDebouncedSearch('');
    setResetSignal((n) => n + 1);
  }, []);

  // Halaman admin terisolasi penuh
  if (activePage === 'admin') {
    return (
      <Suspense fallback={<div className="panel-empty" style={{ paddingTop: '4rem' }}>Memuat portal pengelolaan...</div>}>
        <AdminPortalPage />
      </Suspense>
    );
  }

  return (
    <div className="app-shell">
      <div className="app-frame">
        <TopNavBar
          activePage={activePage}
          onNavigate={handleNavigate}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={handleSearchSubmit}
          hideSearchAtTop={activePage === 'master'}
          showGuide={showGuide}
          onToggleGuide={() => setShowGuide((v) => !v)}
        />

        <main id="main-content" className="app-content" tabIndex={-1}>
          {showGuide && (
            <GuideBanner activePage={activePage} onDismiss={() => setShowGuide(false)} />
          )}

          <div key={activePage} className="page-transition-stage">
            <Suspense fallback={<div className="bento-card panel-empty">Memuat halaman...</div>}>
              {activePage === 'master' && (
                <DataMasterPage
                  searchQuery={debouncedSearch}
                  rawSearchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onSearchSubmit={handleSearchSubmit}
                  onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
                  resetSignal={resetSignal}
                  onRequestReset={handleReset}
                  onNavigate={handleNavigate}
                />
              )}
              {activePage === 'subdomain' && (
                <SubdomainPage
                  searchQuery={debouncedSearch}
                  onSearchChange={setSearchQuery}
                  onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
                  resetSignal={resetSignal}
                  onRequestReset={handleReset}
                  onNavigate={handleNavigate}
                />
              )}
              {activePage === 'katalog' && (
                <KatalogAplikasiPage
                  searchQuery={debouncedSearch}
                  onSearchChange={setSearchQuery}
                  onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
                  resetSignal={resetSignal}
                  onRequestReset={handleReset}
                  onNavigate={handleNavigate}
                />
              )}
              {activePage === 'desa' && (
                <DesaPage
                  searchQuery={debouncedSearch}
                  onSearchChange={setSearchQuery}
                  onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
                  resetSignal={resetSignal}
                  onRequestReset={handleReset}
                  onNavigate={handleNavigate}
                />
              )}
            </Suspense>
          </div>
        </main>

        {/* Footer resmi menampilkan kedua logo HD secara utuh & jelas */}
        <footer className="app-footer" role="contentinfo">
          <div className="footer-logos">
            <img
              src="/assets/logo-purwakarta.png"
              alt="Lambang Pemerintah Kabupaten Purwakarta"
              className="footer-logo-pwk"
            />
            <span className="footer-divider" aria-hidden="true" />
            <img
              src="/assets/logo-diskominfo.png"
              alt="Logo Resmi Diskominfo Purwakarta"
              className="footer-logo-disk"
            />
          </div>
          <div className="footer-copy">
            <strong>Dinas Komunikasi dan Informatika Kabupaten Purwakarta</strong>
            <span>Pemerintah Kabupaten Purwakarta · purwakartakab.go.id</span>
          </div>
        </footer>
      </div>
      <BackToTopButton />
      <MobileBottomNav activePage={activePage} onNavigate={handleNavigate} />
    </div>
  );
}
