import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { toReadableName, toSafeExternalUrl } from '../utils/format.js';
import { getOpdLogo, DEFAULT_DINAS_LOGO } from '../utils/opdLogos.js';

const DISPLAY_LABEL_MAP = {
  BAPENDA: 'Bapenda',
  DISDIK: 'Disdik',
  BKPSDM: 'BKPSDM',
  BAPPERIDA: 'Bapperida',
  DISNAKERTRANS: 'Disnakertrans',
  DISARPUS: 'Disarpus',
  DPUTR: 'DPUTR',
  DISPORAPARBUD: 'Disporaparbud',
  DINKES: 'Dinkes',
  DLH: 'DLH',
  DISDUKCAPIL: 'Disdukcapil',
  DKUPP: 'DKUPP',
  BKAD: 'BKAD',
  BPBD: 'BPBD',
  DISHUB: 'Dishub',
  'DINSOS P3A': 'Dinsos P3A',
  DPMD: 'DPMD',
  DPPKB: 'DPPKB',
  BAKESBANGPOL: 'Bakesbangpol',
  'KEC. DARANGDAN': 'Kec. Darangdan',
  'KEC. PONDOKSALAM': 'Kec. Pondoksalam',
  'KEC. KIARAPEDES': 'Kec. Kiarapedes',
  'KEC. BUNGURSARI': 'Kec. Bungursari',
  'KEC. BABAKANCIKAO': 'Kec. Babakancikao',
  'KEC. SUKASARI': 'Kec. Sukasari',
};

function formatDinasDisplay(singkatan, fallbackName) {
  const key = String(singkatan || '').trim().toUpperCase();
  if (DISPLAY_LABEL_MAP[key]) return DISPLAY_LABEL_MAP[key];
  return singkatan || toReadableName(fallbackName);
}

/**
 * Panel showcase bersih bergaya orbital arc (100% mengikuti referensi visual):
 * - Tanpa teks "Info Singkat" dan tanpa gradient
 * - Kiri: Headline besar 2 baris, deskripsi ringkas, search pill berbingkai tegas, pintasan & aksi
 * - Kanan: Daftar logo dinas melengkung (arc / tidak sejajar), pudar halus di atas & bawah,
 *          animasi otomatis atas -> bawah + dapat di-scroll manual
 */
export default function InfoSingkatShowcase({
  opdItems = [],
  chartRows = [],
  kpi = {},
  tabCounts = {},
  singleOpdItem = null,
  isFiltered = false,
  topics = [],
  onSelectTopic,
  onToggleOpd,
  onChangeType,
  onScrollToTable,
  onReset,
}) {
  const [tickerQuery, setTickerQuery] = useState('');
  const [isPaused, setIsPaused] = useState(false);

  const scrollerRef = useRef(null);
  const itemRefs = useRef([]);
  const resumeTimerRef = useRef(null);

  const tickerItems = useMemo(() => {
    const countMap = new Map(chartRows.map((r) => [r.opdId, r]));
    const base = opdItems.map((o) => {
      const live = countMap.get(o.key);
      const totalDomain = live ? live.totalDomain : o.totalWebsite ?? 0;
      const totalSub = live ? live.totalSubdomain : o.totalAplikasi ?? 0;
      const totalAll = live ? live.totalAll : o.count ?? totalDomain + totalSub;
      const readable = toReadableName(o.label);
      const displayName = formatDinasDisplay(o.singkatan, o.label);
      return {
        id: o.key,
        singkatan: o.singkatan || readable,
        displayName,
        fullName: readable,
        totalDomain,
        totalSubdomain: totalSub,
        totalAll,
        logo: getOpdLogo(o.singkatan, o.label),
      };
    });

    base.sort((a, b) => b.totalAll - a.totalAll || a.displayName.localeCompare(b.displayName));

    const q = tickerQuery.trim().toLowerCase();
    if (q) {
      return base.filter(
        (item) =>
          item.displayName.toLowerCase().includes(q) ||
          item.singkatan.toLowerCase().includes(q) ||
          item.fullName.toLowerCase().includes(q)
      );
    }

    // Sebar instansi yang memakai logo default secara merata agar tidak menumpuk berurutan
    const customLogos = base.filter((i) => i.logo !== DEFAULT_DINAS_LOGO);
    const defaultLogos = base.filter((i) => i.logo === DEFAULT_DINAS_LOGO);
    const interleaved = [];
    const step = Math.max(2, Math.floor(customLogos.length / Math.max(1, defaultLogos.length)));
    let dIdx = 0;
    for (let i = 0; i < customLogos.length; i++) {
      interleaved.push(customLogos[i]);
      if ((i + 1) % step === 0 && dIdx < defaultLogos.length) {
        interleaved.push(defaultLogos[dIdx++]);
      }
    }
    while (dIdx < defaultLogos.length) {
      interleaved.push(defaultLogos[dIdx++]);
    }
    return interleaved;
  }, [opdItems, chartRows, tickerQuery]);

  const shouldLoop = tickerItems.length >= 6 && !tickerQuery.trim();
  const renderedItems = useMemo(
    () => (shouldLoop ? [...tickerItems, ...tickerItems, ...tickerItems] : tickerItems),
    [tickerItems, shouldLoop]
  );

  // Hitung lengkungan arc horizontal (translateX) & opacity setiap item berdasarkan jarak dari tengah viewport
  const applyArcTransforms = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const viewH = el.clientHeight;
    if (viewH <= 0) return;

    const isNarrow = window.innerWidth < 640;
    const maxCurvePx = isNarrow ? 42 : 96;
    const centerY = el.scrollTop + viewH / 2;
    const halfH = viewH / 2;

    const nodes = itemRefs.current;
    for (let i = 0; i < renderedItems.length; i++) {
      const node = nodes[i];
      if (!node) continue;
      const itemCenter = node.offsetTop + node.offsetHeight / 2;
      const dist = (itemCenter - centerY) / halfH; // -1 (atas) .. 0 (tengah) .. +1 (bawah)
      const absD = Math.abs(dist);
      const clamped = Math.min(1.25, absD);

      // Lengkungan halus ke kanan di ujung atas & bawah, paling menonjol ke kiri di tengah
      const arcX = Math.round(clamped * clamped * maxCurvePx * 10) / 10;
      const opacity = Math.max(0.05, 1 - Math.pow(Math.min(1.08, absD), 1.65) * 0.94);
      const scale = 1 - Math.min(1, absD) * 0.055;

      node.style.transform = `translate3d(${arcX}px, 0, 0) scale(${scale.toFixed(3)})`;
      node.style.opacity = opacity.toFixed(3);
    }
  }, [renderedItems.length]);

  // Set posisi awal di salinan tengah & hitung arc awal
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;

    const init = () => {
      if (shouldLoop) {
        const singleHeight = el.scrollHeight / 3;
        if (singleHeight > 0 && el.scrollTop < singleHeight * 0.4) {
          // Mulai tepat di jajaran logo dinas yang beragam (Bapenda, Disdik, Bapperida, Disarpus, DPUTR, dll.)
          el.scrollTop = singleHeight + 28;
        }
      } else {
        el.scrollTop = 0;
      }
      applyArcTransforms();
    };

    const raf = requestAnimationFrame(init);
    window.addEventListener('resize', applyArcTransforms, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', applyArcTransforms);
    };
  }, [shouldLoop, renderedItems.length, applyArcTransforms]);

  const pauseTemporarily = useCallback(() => {
    setIsPaused(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => setIsPaused(false), 1800);
  }, []);

  // Animasi otomatis halus dari ATAS ke BAWAH (item mengalir turun di sepanjang lengkungan arc)
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !shouldLoop || isPaused) return undefined;

    let rafId = 0;
    let lastTs = 0;
    let frac = 0;

    const tick = (ts) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(48, ts - lastTs);
      lastTs = ts;

      const singleHeight = el.scrollHeight / 3;
      if (singleHeight > 0) {
        frac += dt * 0.045;
        if (frac >= 1) {
          const step = Math.floor(frac);
          frac -= step;
          let nextTop = el.scrollTop - step;
          if (nextTop <= singleHeight * 0.32) {
            nextTop += singleHeight;
          }
          el.scrollTop = nextTop;
          applyArcTransforms();
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [shouldLoop, isPaused, applyArcTransforms]);

  // Saat user scroll manual, tetap bungkus infinite loop + perbarui kurva arc real-time
  const handleContainerScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;

    if (shouldLoop) {
      const singleHeight = el.scrollHeight / 3;
      if (singleHeight > 0) {
        if (el.scrollTop < singleHeight * 0.22) {
          el.scrollTop += singleHeight;
        } else if (el.scrollTop > singleHeight * 1.98) {
          el.scrollTop -= singleHeight;
        }
      }
    }
    applyArcTransforms();
  }, [shouldLoop, applyArcTransforms]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const singleOpdMainHref = singleOpdItem?.mainDomain
    ? toSafeExternalUrl(singleOpdItem.mainDomain)
    : null;

  const headlineTop = singleOpdItem
    ? `${formatDinasDisplay(singleOpdItem.singkatan, singleOpdItem.label)}.`
    : `${kpi.totalKeseluruhan || 101}+ layanan.`;
  const headlineBottom = singleOpdItem
    ? `${singleOpdItem.count ?? 0} layanan resmi.`
    : 'Satu portal.';

  return (
    <section aria-label="Jelajah instansi dan layanan digital Purwakarta">
      <article className="bento-card info-showcase-card">
        <div className="info-showcase-grid">
          {/* Kolom Kiri: Headline Besar + Deskripsi Ringkas + Search Pill + Aksi & Kebutuhan */}
          <div className="info-showcase-left">
            <h2 className="info-showcase-title">
              <span>{headlineTop}</span>
              <span>{headlineBottom}</span>
            </h2>

            <p className="info-showcase-desc">
              {singleOpdItem ? (
                <>
                  <strong>{toReadableName(singleOpdItem.label)}</strong> memiliki{' '}
                  {singleOpdItem.totalWebsite} website utama dan {singleOpdItem.totalAplikasi} subdomain aplikasi.
                  {singleOpdItem.picNama ? ` PIC: ${singleOpdItem.picNama}.` : ''}
                </>
              ) : (
                <>
                  Portal resmi Purwakarta menghimpun seluruh alamat website &amp; aplikasi publik dari{' '}
                  {kpi.totalOpd || 25} dinas dan instansi.
                </>
              )}
            </p>

            {/* Kolom Pencarian Pill Persis Referensi */}
            <div className="info-showcase-search">
              <input
                type="search"
                className="info-showcase-input"
                value={tickerQuery}
                onChange={(e) => setTickerQuery(e.target.value)}
                placeholder="Cari dinas..."
                aria-label="Cari dinas atau instansi"
              />
              {tickerQuery ? (
                <button
                  type="button"
                  className="info-showcase-clear"
                  onClick={() => setTickerQuery('')}
                  aria-label="Hapus pencarian"
                >
                  ×
                </button>
              ) : (
                <svg
                  className="info-showcase-search-icon"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                </svg>
              )}
            </div>

            {/* Pintasan Kebutuhan Layanan Cepat (Minimalis) */}
            {topics.length > 0 && (
              <div className="info-showcase-topics">
                <div className="info-showcase-chips">
                  {topics.map((topic) => {
                    const isActive =
                      singleOpdItem &&
                      String(singleOpdItem.singkatan || '').toUpperCase() === topic.singkatan.toUpperCase();
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        className={`info-showcase-chip ${isActive ? 'is-active' : ''}`}
                        onClick={() => onSelectTopic?.(topic)}
                        title={`Tampilkan layanan ${topic.label} (${topic.singkatan})`}
                      >
                        {topic.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Aksi Cepat Kontekstual */}
            <div className="info-showcase-actions">
              {singleOpdItem && singleOpdMainHref && (
                <a
                  href={singleOpdMainHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="info-showcase-action-primary"
                >
                  Kunjungi Website Utama ↗
                </a>
              )}
              {singleOpdItem && singleOpdItem.totalAplikasi > 0 ? (
                <button
                  type="button"
                  className="info-showcase-action-ghost"
                  onClick={() => {
                    onChangeType?.('subdomain');
                    onScrollToTable?.();
                  }}
                >
                  ↓ Lihat {singleOpdItem.totalAplikasi} Aplikasinya
                </button>
              ) : (
                <button
                  type="button"
                  className="info-showcase-action-ghost"
                  onClick={() => onScrollToTable?.()}
                >
                  ↓ Lihat Daftar Lengkap ({tabCounts.all ?? kpi.totalKeseluruhan ?? 0})
                </button>
              )}
              {isFiltered && (
                <button
                  type="button"
                  className="info-showcase-action-ghost"
                  onClick={onReset}
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Orbital Arc Logo List (Melengkung, Tidak Sejajar, Auto Atas -> Bawah + Scrollable) */}
          <div
            className="info-showcase-right"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div
              ref={scrollerRef}
              className={`dinas-arc-viewport ${!shouldLoop ? 'is-centered' : ''}`}
              onScroll={handleContainerScroll}
              onWheel={pauseTemporarily}
              onTouchStart={pauseTemporarily}
              role="region"
              aria-label="Daftar instansi Pemerintah Kabupaten Purwakarta"
              tabIndex={0}
            >
              {renderedItems.length === 0 ? (
                <div className="dinas-ticker-empty">
                  Tidak ada dinas yang cocok dengan “{tickerQuery}”
                </div>
              ) : (
                <ul className="dinas-arc-list" role="list">
                  {renderedItems.map((item, index) => {
                    const isActive = singleOpdItem?.key === item.id;
                    return (
                      <li
                        key={`${item.id}-${index}`}
                        ref={(node) => {
                          itemRefs.current[index] = node;
                        }}
                        className="dinas-arc-item"
                      >
                        <button
                          type="button"
                          className={`dinas-arc-btn ${isActive ? 'is-active' : ''}`}
                          onClick={() => onToggleOpd?.(item.id)}
                          title={`${item.fullName} · ${item.totalDomain} website utama, ${item.totalSubdomain} aplikasi`}
                        >
                          <span className="dinas-arc-logo-wrap" aria-hidden="true">
                            <img
                              src={item.logo}
                              alt=""
                              className="dinas-arc-logo"
                              loading="eager"
                              decoding="async"
                              onError={(e) => {
                                if (!e.currentTarget.src.endsWith('purwakarta.png')) {
                                  e.currentTarget.src = DEFAULT_DINAS_LOGO;
                                }
                              }}
                            />
                          </span>
                          <span className="dinas-arc-name">{item.displayName}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
