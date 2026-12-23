import React, { useEffect, useRef, useState } from 'react';
import InfoTip from './InfoTip.jsx';

/**
 * KpiBookShelf — Rak Buku Hardcover 3D Editorial (gaya video [the corner]):
 * 1. Sebelum terlihat, 4 buku hardcover berwarna tertutup meluncur masuk dari kiri & kanan.
 * 2. Begitu user mencapai panel ini (IntersectionObserver), sampul depan 3D masing-masing buku
 *    otomatis berputar membuka (rotateY 0deg -> -174deg) memperlihatkan isi halaman kertas
 *    krim yang memuat seluruh data KPI secara penuh tanpa perlu hover.
 * 3. Ringan untuk laptop low-spec: murni CSS 3D transform sekali jalan (0% CPU saat diam).
 */
export default function KpiBookShelf({
  ariaLabel = 'Ringkasan data',
  editionPrefix = 'PWK',
  items = [],
}) {
  const shelfRef = useRef(null);
  const [entered, setEntered] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setEntered(true);
      setOpened(true);
      return undefined;
    }

    const el = shelfRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setEntered(true);
      setOpened(true);
      return undefined;
    }

    let openTimer = 0;
    const triggerSequence = () => {
      setEntered(true);
      // Buku masuk dalam keadaan tertutup dulu dari kiri/kanan, lalu otomatis membuka sampulnya
      openTimer = window.setTimeout(() => {
        setOpened(true);
      }, 420);
    };

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
      const initTimer = window.setTimeout(triggerSequence, 80);
      return () => {
        window.clearTimeout(initTimer);
        window.clearTimeout(openTimer);
      };
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          triggerSequence();
          io.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(openTimer);
    };
  }, []);

  return (
    <section
      ref={shelfRef}
      className={`kpi-bookshelf-stage ${entered ? 'is-entered' : ''} ${opened ? 'is-opened' : ''}`}
      aria-label={ariaLabel}
    >
      <div className="kpi-bookshelf-grid">
        {items.map((item, idx) => {
          const fromSide = idx % 2 === 0 ? 'from-left' : 'from-right';
          const enterDelay = Math.floor(idx / 2) * 110 + (idx % 2) * 60;
          const openDelay = idx * 110;
          const editionNo = String(idx + 1).padStart(2, '0');

          return (
            <div
              key={item.id || item.label}
              className={`kpi-book-slot ${fromSide}`}
              style={{
                '--enter-delay': `${enterDelay}ms`,
                '--open-delay': `${openDelay}ms`,
              }}
            >
              <div className={`kpi-book-3d is-tone-${item.tone || 'blue'}`}>
                {/* Sisi Kanan: Blok Kertas Isi Buku (Kertas Krim Berlapis, Menampilkan Data KPI) */}
                <div className="kpi-book-paper-block">
                  {/* Lapisan tebal tumpukan halaman kertas di tepi kanan & bawah */}
                  <div className="kpi-book-page-edges" aria-hidden="true" />

                  <div className="kpi-book-paper-sheet">
                    {/* Bayangan lipatan tengah jilid buku (gutter) */}
                    <div className="kpi-book-gutter" aria-hidden="true" />

                    <div className="kpi-paper-top">
                      <span className="kpi-paper-chapter">
                        {editionPrefix} · {editionNo}
                      </span>
                      <div className="kpi-paper-tools">
                        {item.percent && (
                          <span className="kpi-paper-pct">{item.percent}</span>
                        )}
                        {item.tip && <InfoTip text={item.tip} />}
                      </div>
                    </div>

                    <div className="kpi-paper-label">{item.label}</div>

                    <div className="kpi-paper-metric">
                      <strong className="kpi-paper-value">{item.value}</strong>
                      {item.unit && <span className="kpi-paper-unit">{item.unit}</span>}
                    </div>

                    <p className="kpi-paper-helper">{item.helper}</p>

                    <div className="kpi-paper-folio" aria-hidden="true">
                      <span className="kpi-paper-rule" />
                      <small>HAL. {editionNo}</small>
                    </div>
                  </div>
                </div>

                {/* Sampul Depan Hardcover 3D yang Berengsel di Punggung Tengah (Tertutup -> Terbuka ke Kiri) */}
                <div className="kpi-book-cover-hinge" aria-hidden="true">
                  {/* Wajah Luar Hardcover (terlihat saat buku masih tertutup sebelum terbuka) */}
                  <div className="kpi-book-cover-front">
                    <div className="kpi-book-cover-spine">
                      <span>{editionPrefix}·{editionNo}</span>
                    </div>
                    <div className="kpi-book-cover-face">
                      <span className="kpi-cover-edition">EDISI {editionNo}</span>
                      <span className="kpi-cover-icon">{item.icon}</span>
                      <strong className="kpi-cover-title">{item.label}</strong>
                      <span className="kpi-cover-brand">KAB. PURWAKARTA</span>
                    </div>
                  </div>

                  {/* Wajah Dalam Sampul Kiri (Endpaper berwarna + halaman kiri editorial saat terbuka) */}
                  <div className="kpi-book-cover-inside">
                    <div className="kpi-inside-frame">
                      <span className="kpi-inside-kicker">{editionPrefix} · VOL {editionNo}</span>
                      <span className="kpi-inside-icon">{item.icon}</span>
                      <strong className="kpi-inside-title">{item.label}</strong>
                      <span className="kpi-inside-rule" />
                      <small className="kpi-inside-sub">Diskominfo Purwakarta</small>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bayangan Lantai Studio Halus */}
              <div className="kpi-book-floor-shadow" aria-hidden="true" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
