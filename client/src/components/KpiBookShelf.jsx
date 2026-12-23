import React, { useEffect, useRef, useState } from 'react';
import InfoTip from './InfoTip.jsx';

/**
 * KpiBookShelf — Panel Ringkasan KPI bergaya Buku Hardcover Editorial 3D
 * (mengacu gaya visual rak buku berdiri di video referensi):
 * - Saat user menggulir mencapai panel ini (IntersectionObserver), buku masuk
 *   halus dari kiri (buku 1-2) dan kanan (buku 3-4), lalu otomatis memutar/membuka
 *   sampul depannya untuk menampilkan seluruh data KPI tanpa perlu hover.
 * - Ringan untuk laptop low-spec: murni CSS transform + opacity sekali jalan (0% CPU saat diam).
 */
export default function KpiBookShelf({
  ariaLabel = 'Ringkasan data',
  editionPrefix = 'PWK',
  items = [],
}) {
  const shelfRef = useRef(null);
  const [opened, setOpened] = useState(false);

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

    // Jika panel sudah terlihat di layar saat awal muat, langsung buka halus
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      const t = window.setTimeout(() => setOpened(true), 120);
      return () => window.clearTimeout(t);
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setOpened(true);
          io.disconnect();
        }
      },
      { threshold: 0.18, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={shelfRef}
      className={`kpi-bookshelf-stage ${opened ? 'is-opened' : ''}`}
      aria-label={ariaLabel}
    >
      <div className="kpi-bookshelf-grid">
        {items.map((item, idx) => {
          const fromSide = idx < 2 ? 'from-left' : 'from-right';
          // Buku kiri (0,1) & buku kanan (2,3) masuk simetris dari kedua sisi lalu membuka sampulnya
          const delayMs = idx === 0 || idx === 3 ? 40 : 150;
          const editionNo = String(idx + 1).padStart(2, '0');

          return (
            <div
              key={item.id || item.label}
              className={`kpi-book-slot ${fromSide}`}
              style={{ '--book-delay': `${delayMs}ms` }}
            >
              <article className={`kpi-book-card is-tone-${item.tone || 'blue'}`}>
                {/* Punggung Buku (Spine) dengan lekukan jilid & kode edisi */}
                <div className="kpi-book-spine" aria-hidden="true">
                  <span className="kpi-book-spine-code">
                    {editionPrefix}·{editionNo}
                  </span>
                </div>

                {/* Sampul Depan Buku yang Terbuka Otomatis Menampilkan Data KPI */}
                <div className="kpi-book-cover">
                  <div className="kpi-book-head">
                    <span className="kpi-book-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <div className="kpi-book-meta-right">
                      {item.percent && (
                        <span className="kpi-book-pct">{item.percent}</span>
                      )}
                      {item.tip && <InfoTip text={item.tip} />}
                    </div>
                  </div>

                  <div className="kpi-book-title-row">
                    <span className="kpi-book-label">{item.label}</span>
                  </div>

                  <div className="kpi-book-metric">
                    <span className="kpi-book-value">{item.value}</span>
                    {item.unit && <span className="kpi-book-unit">{item.unit}</span>}
                  </div>

                  <p className="kpi-book-helper">{item.helper}</p>

                  {/* Garis dekoratif bawah khas sampul buku editorial */}
                  <div className="kpi-book-foot-rule" aria-hidden="true">
                    <span />
                    <small>VOL. {editionNo}</small>
                  </div>
                </div>

                {/* Sisi Halaman Kertas Krim di Kanan Buku */}
                <div className="kpi-book-pages" aria-hidden="true" />
              </article>

              {/* Bayangan Lantai Rak Studio */}
              <div className="kpi-book-shadow" aria-hidden="true" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
