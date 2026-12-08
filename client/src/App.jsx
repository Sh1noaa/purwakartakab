import React, { useState, useEffect, useCallback } from 'react';
import TopNavBar, { PAGES } from './components/TopNavBar.jsx';
import GuideBanner from './components/GuideBanner.jsx';
import SubdomainPage from './pages/SubdomainPage.jsx';
import KatalogAplikasiPage from './pages/KatalogAplikasiPage.jsx';
import DesaPage from './pages/DesaPage.jsx';
import { getHealth } from './services/api.js';

function resolvePageFromPath(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/katalog') return 'katalog';
  if (clean === '/desa') return 'desa';
  return 'subdomain';
}

export default function App() {
  const [activePage, setActivePage] = useState(() => resolvePageFromPath(window.location.pathname));
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [resetSignal, setResetSignal] = useState(0);
  const [showGuide, setShowGuide] = useState(true);
  const [dbStatus, setDbStatus] = useState('checking');
  const [dbMeta, setDbMeta] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    const controller = new AbortController();
    getHealth(controller.signal)
      .then((res) => {
        setDbStatus(res?.ok ? 'ok' : 'error');
        setDbMeta(res || null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setDbStatus('error');
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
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

  return (
    <div className="app-shell">
      <div className="app-frame">
        <TopNavBar
          activePage={activePage}
          onNavigate={handleNavigate}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onReset={handleReset}
          dbStatus={dbStatus}
          dbMeta={dbMeta}
          showGuide={showGuide}
          onToggleGuide={() => setShowGuide((v) => !v)}
        />

        <main className="app-content">
          {showGuide && (
            <GuideBanner activePage={activePage} onDismiss={() => setShowGuide(false)} />
          )}

          {activePage === 'subdomain' && (
            <SubdomainPage
              searchQuery={debouncedSearch}
              onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
              resetSignal={resetSignal}
              onRequestReset={handleReset}
            />
          )}
          {activePage === 'katalog' && (
            <KatalogAplikasiPage
              searchQuery={debouncedSearch}
              onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
              resetSignal={resetSignal}
              onRequestReset={handleReset}
            />
          )}
          {activePage === 'desa' && (
            <DesaPage
              searchQuery={debouncedSearch}
              onClearSearch={() => { setSearchQuery(''); setDebouncedSearch(''); }}
              resetSignal={resetSignal}
              onRequestReset={handleReset}
            />
          )}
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
            <span>Portal Data purwakartakab.go.id · Terhubung ke MySQL Laragon (data contoh)</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
