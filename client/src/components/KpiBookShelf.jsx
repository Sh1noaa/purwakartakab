import React, { useEffect, useRef, useState, lazy, Suspense } from 'react';
import InfoTip from './InfoTip.jsx';

const KpiBookShelf3D = lazy(() => import('./KpiBookShelf3D.jsx'));

/**
 * KpiBookShelf — Rak Buku 3D WebGL (Three.js) Satu Baris Ringkas:
 * - Desktop (>= 720px): Model 3D buku hardcover asli dengan pencahayaan studio & bayangan lantai.
 *   Awalnya 4 buku berdiri tertutup rapat di tengah (punggung berwarna menghadap kamera seperti video referensi).
 *   Saat user mencapai panel ini, buku 1-2 bergeser ke kiri & buku 3-4 ke kanan dalam 1 baris,
 *   lalu sampul hardcover 3D otomatis terbuka memperlihatkan blok halaman kertas krim berisi data KPI.
 * - Mobile (< 720px): Grid ringkas 2x2 halaman kertas buku terbuka agar teks tetap besar & tajam.
 */
export default function KpiBookShelf({
  ariaLabel = 'Ringkasan data',
  editionPrefix = 'PWK',
  items = [],
}) {
  const shelfRef = useRef(null);
  const [opened, setOpened] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const [isWide, setIsWide] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 720 : true
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 720px)');
    const onChange = () => setIsWide(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setOpened(true);
      return undefined;
    }

    const el = shelfRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setOpened(true);
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      const t = window.setTimeout(() => setOpened(true), 240);
      return () => window.clearTimeout(t);
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setOpened(true);
          io.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: '0px 0px -30px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [replayKey]);

  const handleReplay = () => {
    setOpened(false);
    setReplayKey((k) => k + 1);
    window.setTimeout(() => setOpened(true), 260);
  };

  return (
    <section
      ref={shelfRef}
      className={`kpi-bookshelf-studio ${opened ? 'is-opened' : ''}`}
      aria-label={ariaLabel}
    >
      {/* Data teks ramah pembaca layar (screen reader) & SEO */}
      <dl className="sr-only">
        {items.map((item) => (
          <div key={item.id || item.label}>
            <dt>{item.label}</dt>
            <dd>
              {item.value} {item.unit || ''} {item.percent ? `(${item.percent})` : ''} — {item.helper}
            </dd>
          </div>
        ))}
      </dl>

      {isWide ? (
        <div className="kpi-bookshelf-3d-wrap">
          <Suspense
            fallback={
              <div className="kpi-bookshelf-loading" aria-hidden="true">
                Memuat rak buku 3D...
              </div>
            }
          >
            <KpiBookShelf3D
              items={items}
              editionPrefix={editionPrefix}
              opened={opened}
              replayKey={replayKey}
            />
          </Suspense>

          <div className="kpi-bookshelf-studio-foot">
            <span className="kpi-studio-hint">
              Klik buku mana saja untuk menutup atau membuka sampul 3D
            </span>
            <button
              type="button"
              className="kpi-studio-replay"
              onClick={handleReplay}
              title="Putar ulang animasi buku 3D"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>Putar Ulang</span>
            </button>
          </div>
        </div>
      ) : (
        /* Mode HP (< 720px): Grid ringkas 2x2 halaman kertas buku terbuka */
        <div className="kpi-book-mobile-grid">
          {items.map((item, idx) => {
            const editionNo = String(idx + 1).padStart(2, '0');
            return (
              <article
                key={item.id || item.label}
                className={`kpi-book-mob-card is-tone-${item.tone || 'blue'}`}
                style={{ '--mob-delay': `${idx * 75}ms` }}
              >
                <div className="kpi-book-mob-spine" aria-hidden="true" />
                <div className="kpi-book-mob-paper">
                  <div className="kpi-book-mob-top">
                    <span className="kpi-book-mob-code">
                      {editionPrefix}·{editionNo}
                    </span>
                    <div className="kpi-book-mob-right">
                      {item.percent && <span className="kpi-book-mob-pct">{item.percent}</span>}
                      {item.tip && <InfoTip text={item.tip} />}
                    </div>
                  </div>
                  <div className="kpi-book-mob-label">{item.label}</div>
                  <div className="kpi-book-mob-val-row">
                    <strong>{item.value}</strong>
                    {item.unit && <span>{item.unit}</span>}
                  </div>
                  <p className="kpi-book-mob-helper">{item.helper}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
