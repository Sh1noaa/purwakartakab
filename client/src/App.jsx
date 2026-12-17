import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import TopNavBar, { PAGES } from './components/TopNavBar.jsx';
import GuideBanner from './components/GuideBanner.jsx';
import SubdomainPage from './pages/SubdomainPage.jsx';

const KatalogAplikasiPage = lazy(() => import('./pages/KatalogAplikasiPage.jsx'));
const DesaPage = lazy(() => import('./pages/DesaPage.jsx'));
const AdminPortalPage = lazy(() => import('./pages/AdminPortalPage.jsx'));

// Path tersembunyi khusus administrator (tidak pernah ditampilkan di navigasi publik)
const HIDDEN_ADMIN_PATH = '/gerbang-kelola-pwk';

function resolvePageFromPath(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === HIDDEN_ADMIN_PATH) return 'admin';
  if (clean === '/katalog') return 'katalog';
  if (clean === '/desa') return 'desa';
  return 'subdomain';
}

export default function App() {
  const [activePage, setActivePage] = useState(() => resolvePageFromPath(window.location.pathname));
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [resetSignal, setResetSignal] = useState(0);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    if (activePage === 'admin') return;
    const pageMeta = PAGES.find((p) => p.id === activePage) || PAGES[0];
    document.title = `${pageMeta.fullLabel} — Diskominfo Purwakarta`;
  }, [activePage]);

  useEffect(() => {
    const onPopState = () => {
      setActivePage(resolvePageFromPath(window.location.pathname));
      setSearchQuery('');
      setDebouncedSearch('');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = useCallback((pageId) => {
    const target = PAGES.find((p) => p.id === pageId) || PAGES[0];
    setActivePage(target.id);
    setSearchQuery('');
    setDebouncedSearch('');
    if (window.location.pathname !== target.path) {
      window.history.pushState({}, '', target.path);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleReset = useCallback(() => {
    setSearchQuery('');
    setDebouncedSearch('');
    setResetSignal((n) => n + 1);
  }, []);

  // Halaman admin terisolasi penuh (tanpa navbar/footer publik, di-lazy-load agar tidak terbawa di bundle publik)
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
          showGuide={showGuide}
          onToggleGuide={() => setShowGuide((v) => !v)}
        />

        <main className="app-content">
          {showGuide && (
            <GuideBanner activePage={activePage} onDismiss={() => setShowGuide(false)} />
          )}

          <Suspense fallback={<div className="bento-card panel-empty">Memuat halaman...</div>}>
            {activePage === 'subdomain' && (
              <SubdomainPage
                searchQuery={debouncedSearch}
                onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
                resetSignal={resetSignal}
                onRequestReset={handleReset}
                onNavigate={handleNavigate}
              />
            )}
            {activePage === 'katalog' && (
              <KatalogAplikasiPage
                searchQuery={debouncedSearch}
                onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
                resetSignal={resetSignal}
                onRequestReset={handleReset}
                onNavigate={handleNavigate}
              />
            )}
            {activePage === 'desa' && (
              <DesaPage
                searchQuery={debouncedSearch}
                onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
                resetSignal={resetSignal}
                onRequestReset={handleReset}
                onNavigate={handleNavigate}
              />
            )}
          </Suspense>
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
    </div>
  );
}
