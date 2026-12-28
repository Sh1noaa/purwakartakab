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

function buildGearPath(teeth, rOuter, rRoot, rHole) {
  const step = (Math.PI * 2) / teeth;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.56;
    const a4 = a0 + step * 0.70;

    const p0x = Math.cos(a0) * rRoot;
    const p0y = Math.sin(a0) * rRoot;
    const p1x = Math.cos(a1) * rRoot;
    const p1y = Math.sin(a1) * rRoot;
    const p2x = Math.cos(a2) * rOuter;
    const p2y = Math.sin(a2) * rOuter;
    const p3x = Math.cos(a3) * rOuter;
    const p3y = Math.sin(a3) * rOuter;
    const p4x = Math.cos(a4) * rRoot;
    const p4y = Math.sin(a4) * rRoot;

    d += i === 0 ? `M ${p0x.toFixed(2)} ${p0y.toFixed(2)} ` : `L ${p0x.toFixed(2)} ${p0y.toFixed(2)} `;
    d += `L ${p1x.toFixed(2)} ${p1y.toFixed(2)} `;
    d += `L ${p2x.toFixed(2)} ${p2y.toFixed(2)} `;
    d += `L ${p3x.toFixed(2)} ${p3y.toFixed(2)} `;
    d += `L ${p4x.toFixed(2)} ${p4y.toFixed(2)} `;
  }
  d += 'Z ';
  // Lubang tengah (evenodd)
  d += `M ${rHole} 0 A ${rHole} ${rHole} 0 1 0 ${-rHole} 0 A ${rHole} ${rHole} 0 1 0 ${rHole} 0 Z`;
  return d;
}

const BIG_GEAR_PATH = buildGearPath(8, 96, 74, 34);
const SMALL_GEAR_PATH = buildGearPath(6, 70, 52, 23);

function formatDinasDisplay(singkatan, fallbackName) {
  const key = String(singkatan || '').trim().toUpperCase();
  if (DISPLAY_LABEL_MAP[key]) return DISPLAY_LABEL_MAP[key];
  return singkatan || toReadableName(fallbackName);
}

// Panel showcase bersih bergaya orbital arc (100% mengikuti referensi visual):
export default function InfoSingkatShowcase({
  opdItems = [],
  chartRows = [],
  kpi = {},
  tabCounts = {},
  singleOpdItem = null,
  isFiltered = false,
  loading = false,
  topics = [],
  onSelectTopic,
  onToggleOpd,
  onChangeType,
  onScrollToTable,
  onReset,
}) {
  const [tickerQuery, setTickerQuery] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isMobileSmile, setIsMobileSmile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 900 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 900px)');
    const sync = () => setIsMobileSmile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const sectionRef = useRef(null);
  const scrollerRef = useRef(null);
  const itemRefs = useRef([]);
  const itemCentersRef = useRef([]);
  const resumeTimerRef = useRef(null);
  const bigGearRef = useRef(null);
  const smallGearRef = useRef(null);
  const gearAngleRef = useRef(0);
  const lastScrollTopRef = useRef(null);

  // Jeda animasi otomatis saat section di luar viewport atau tab tidak aktif (0% CPU di laptop low-spec)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      (entries) => setIsInView(Boolean(entries[0]?.isIntersecting)),
      { rootMargin: '120px 0px' }
    );
    io.observe(el);
    const onVis = () => {
      if (document.hidden) setIsInView(false);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const rotateGearsByDelta = useCallback((scrollDelta) => {
    // Abaikan lompatan wrap-around infinite loop agar putaran roda gigi tetap mulus
    if (Math.abs(scrollDelta) > 220 || scrollDelta === 0) return;
    // Saat scrollTop turun (logo mengalir ke bawah di sisi kiri roda), roda besar berputar berlawanan jarum jam
    gearAngleRef.current += scrollDelta * 0.24;
    const bigDeg = gearAngleRef.current;
    // Rasio gigi 8:6 agar gigi roda kecil bertaut tepat berlawanan arah
    const smallDeg = -bigDeg * (8 / 6) + 22;
    if (bigGearRef.current) {
      bigGearRef.current.setAttribute('transform', `translate(198 188) rotate(${bigDeg.toFixed(2)})`);
    }
    if (smallGearRef.current) {
      smallGearRef.current.setAttribute('transform', `translate(124 316) rotate(${smallDeg.toFixed(2)})`);
    }
  }, []);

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

  // Cache posisi pusat item sekali saat mount/resize agar tidak memicu layout reflow di setiap frame (60fps)
  const measureItemCenters = useCallback(() => {
    const nodes = itemRefs.current;
    const centers = new Float32Array(renderedItems.length);
    for (let i = 0; i < renderedItems.length; i++) {
      const node = nodes[i];
      if (!node) continue;
      centers[i] = isMobileSmile
        ? node.offsetLeft + node.offsetWidth * 0.5
        : node.offsetTop + node.offsetHeight * 0.5;
    }
    itemCentersRef.current = centers;
  }, [renderedItems.length, isMobileSmile]);

  // Hitung lengkungan arc tanpa layout thrashing:
  // - Desktop (> 900px): vertikal, melengkung ke kiri di tengah (translateX)
  // - Mobile (<= 900px): horizontal, melengkung ke bawah seperti huruf U tersenyum (translateY)
  const applyArcTransforms = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;

    const nodes = itemRefs.current;
    let centers = itemCentersRef.current;
    if (!centers || centers.length !== renderedItems.length) {
      measureItemCenters();
      centers = itemCentersRef.current;
    }

    if (isMobileSmile) {
      const viewW = el.clientWidth;
      if (viewW <= 0) return;
      const centerX = el.scrollLeft + viewW * 0.5;
      const halfW = viewW * 0.5;
      const maxDipY = 44;

      for (let i = 0; i < renderedItems.length; i++) {
        const node = nodes[i];
        if (!node) continue;
        const dist = (centers[i] - centerX) / halfW;
        const absD = Math.abs(dist);
        if (absD > 1.55) {
          if (node.style.opacity !== '0.18') {
            node.style.opacity = '0.18';
          }
          continue;
        }
        const clamped = Math.min(1.12, absD);

        const arcY = Math.round(Math.max(0, 1 - clamped * clamped) * maxDipY * 10) / 10;
        const opacity = Math.max(0.18, 1 - Math.pow(Math.min(1.08, absD), 1.75) * 0.82);
        const scale = 1.04 - Math.min(1, absD) * 0.16;

        node.style.transform = `translate3d(0, ${arcY}px, 0) scale(${scale.toFixed(3)})`;
        node.style.opacity = opacity.toFixed(3);
      }
      return;
    }

    const viewH = el.clientHeight;
    if (viewH <= 0) return;

    const maxCurvePx = 96;
    const centerY = el.scrollTop + viewH * 0.5;
    const halfH = viewH * 0.5;

    for (let i = 0; i < renderedItems.length; i++) {
      const node = nodes[i];
      if (!node) continue;
      const dist = (centers[i] - centerY) / halfH;
      const absD = Math.abs(dist);
      if (absD > 1.48) {
        if (node.style.opacity !== '0.05') {
          node.style.opacity = '0.05';
        }
        continue;
      }
      const clamped = Math.min(1.25, absD);

      const arcX = Math.round(clamped * clamped * maxCurvePx * 10) / 10;
      const opacity = Math.max(0.05, 1 - Math.pow(Math.min(1.08, absD), 1.65) * 0.94);
      const scale = 1 - Math.min(1, absD) * 0.055;

      node.style.transform = `translate3d(${arcX}px, 0, 0) scale(${scale.toFixed(3)})`;
      node.style.opacity = opacity.toFixed(3);
    }
  }, [renderedItems.length, isMobileSmile, measureItemCenters]);

  // Set posisi awal di salinan tengah & hitung arc awal
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;

    const init = () => {
      measureItemCenters();
      if (isMobileSmile) {
        el.scrollTop = 0;
        if (shouldLoop) {
          const singleW = el.scrollWidth / 3;
          if (singleW > 0 && el.scrollLeft < singleW * 0.4) {
            el.scrollLeft = singleW + 20;
          }
        } else {
          el.scrollLeft = 0;
        }
      } else {
        el.scrollLeft = 0;
        if (shouldLoop) {
          const singleHeight = el.scrollHeight / 3;
          if (singleHeight > 0 && el.scrollTop < singleHeight * 0.4) {
            el.scrollTop = singleHeight + 28;
          }
        } else {
          el.scrollTop = 0;
        }
        lastScrollTopRef.current = el.scrollTop;
      }
      applyArcTransforms();
    };

    const onResize = () => {
      measureItemCenters();
      applyArcTransforms();
    };

    const raf = requestAnimationFrame(init);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [shouldLoop, renderedItems.length, isMobileSmile, applyArcTransforms, measureItemCenters]);

  const pauseTemporarily = useCallback(() => {
    setIsPaused(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => setIsPaused(false), 1800);
  }, []);

  const [userPaused, setUserPaused] = useState(() =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );

  // Animasi otomatis: Desktop (atas -> bawah + roda gigi) | Mobile (horizontal mengikuti kurva U tersenyum)
  useEffect(() => {
    const el = scrollerRef.current;
    const reduced = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    if (!el || !shouldLoop || isPaused || userPaused || !isInView || reduced) return undefined;

    let rafId = 0;
    let lastTs = 0;
    let frac = 0;

    const tick = (ts) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(48, ts - lastTs);
      lastTs = ts;

      if (isMobileSmile) {
        const singleW = el.scrollWidth / 3;
        if (singleW > 0) {
          frac += dt * 0.042;
          if (frac >= 1) {
            const step = Math.floor(frac);
            frac -= step;
            let nextLeft = el.scrollLeft + step;
            if (nextLeft >= singleW * 1.95) {
              nextLeft -= singleW;
            }
            el.scrollLeft = nextLeft;
            applyArcTransforms();
          }
        }
      } else {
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
            lastScrollTopRef.current = nextTop;
            rotateGearsByDelta(-step);
            applyArcTransforms();
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [shouldLoop, isPaused, userPaused, isInView, isMobileSmile, applyArcTransforms, rotateGearsByDelta]);

  // Saat user scroll/geser manual, tetap bungkus infinite loop + perbarui kurva arc real-time
  const handleContainerScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;

    if (isMobileSmile) {
      if (shouldLoop) {
        const singleW = el.scrollWidth / 3;
        if (singleW > 0) {
          if (el.scrollLeft < singleW * 0.22) {
            el.scrollLeft += singleW;
          } else if (el.scrollLeft > singleW * 1.98) {
            el.scrollLeft -= singleW;
          }
        }
      }
      applyArcTransforms();
      return;
    }

    const prevTop = lastScrollTopRef.current;
    if (prevTop !== null) {
      rotateGearsByDelta(el.scrollTop - prevTop);
    }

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
    lastScrollTopRef.current = el.scrollTop;
    applyArcTransforms();
  }, [shouldLoop, isMobileSmile, applyArcTransforms, rotateGearsByDelta]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const singleOpdMainHref = singleOpdItem?.mainDomain
    ? toSafeExternalUrl(singleOpdItem.mainDomain)
    : null;

  const totalLayanan = Number(kpi.totalKeseluruhan ?? 0);
  const totalOpdCount = Number(kpi.totalOpd ?? 0);

  const headlineTop = singleOpdItem
    ? `${formatDinasDisplay(singleOpdItem.singkatan, singleOpdItem.label)}.`
    : loading && totalLayanan === 0
    ? 'Memuat layanan…'
    : totalLayanan === 0
    ? '0 layanan.'
    : `${totalLayanan}+ layanan.`;
  const headlineBottom = singleOpdItem
    ? `${singleOpdItem.count ?? 0} layanan resmi.`
    : totalLayanan === 0 && !loading
    ? 'Tidak cocok filter.'
    : 'Satu portal.';

  return (
    <section ref={sectionRef} aria-label="Jelajah instansi dan layanan digital Purwakarta">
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
              ) : totalLayanan === 0 && !loading ? (
                <>
                  Tidak ada layanan yang cocok dengan filter atau kata kunci saat ini. Ubah pencarian atau reset filter untuk melihat seluruh portal.
                </>
              ) : (
                <>
                  Portal resmi Purwakarta menghimpun seluruh alamat website &amp; aplikasi publik dari{' '}
                  {totalOpdCount} dinas dan instansi.
                </>
              )}
            </p>

            {/* Pintasan Kebutuhan Layanan Cepat (Minimalis) */}
            {topics.length > 0 && (
              <div className="info-showcase-topics">
                <div className="info-showcase-chips">
                  {topics.map((topic) => {
                    const isActive =
                      Boolean(
                        singleOpdItem &&
                          String(singleOpdItem.singkatan || '').toUpperCase() === topic.singkatan.toUpperCase()
                      );
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        aria-pressed={isActive}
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

          {/* Kolom Kanan: Orbital Arc Logo List */}
          <div
            className="info-showcase-right"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocusCapture={() => setIsPaused(true)}
            onBlurCapture={() => setIsPaused(false)}
          >
            {shouldLoop && (
              <button
                type="button"
                className={`info-showcase-pause-btn ${userPaused ? 'is-paused' : ''}`}
                onClick={() => setUserPaused((v) => !v)}
                aria-pressed={userPaused}
                aria-label={userPaused ? 'Lanjutkan putaran logo dinas' : 'Jeda putaran logo dinas'}
                title={userPaused ? 'Lanjutkan putaran' : 'Jeda putaran'}
              >
                {userPaused ? (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M8 5.5v13l11-6.5-11-6.5z" />
                  </svg>
                ) : (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                )}
                <span>{userPaused ? 'Putar' : 'Jeda'}</span>
              </button>
            )}
            <div
              ref={scrollerRef}
              className={`dinas-arc-viewport ${isMobileSmile ? 'is-smile-u' : ''} ${!shouldLoop ? 'is-centered' : ''}`}
              onScroll={handleContainerScroll}
              onWheel={pauseTemporarily}
              onTouchStart={pauseTemporarily}
              role="region"
              aria-label="Daftar instansi Pemerintah Kabupaten Purwakarta"
            >
              {renderedItems.length === 0 ? (
                <div className="dinas-ticker-empty">
                  Tidak ada dinas yang tersedia
                </div>
              ) : (
                <ul className="dinas-arc-list" role="list">
                  {renderedItems.map((item, index) => {
                    const isActive = singleOpdItem?.key === item.id;
                    const isClone = shouldLoop && (index < tickerItems.length || index >= tickerItems.length * 2);
                    return (
                      <li
                        key={`${item.id}-${index}`}
                        ref={(node) => {
                          itemRefs.current[index] = node;
                        }}
                        className="dinas-arc-item"
                        aria-hidden={isClone || undefined}
                      >
                        <button
                          type="button"
                          aria-pressed={isActive}
                          className={`dinas-arc-btn ${isActive ? 'is-active' : ''}`}
                          onClick={() => onToggleOpd?.(item.id)}
                          tabIndex={isClone ? -1 : undefined}
                          title={`${item.fullName} · ${item.totalDomain} website utama, ${item.totalSubdomain} aplikasi`}
                        >
                          <span className="dinas-arc-logo-wrap" aria-hidden="true">
                            <img
                              src={item.logo}
                              alt=""
                              className="dinas-arc-logo"
                              loading="lazy"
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

        {/* Mekanisme Roda Gigi Saling Bertaut di Sisi Kanan */}
        <div className="showcase-gears-rig" aria-hidden="true">
          <svg viewBox="0 0 280 460" className="showcase-gears-svg" fill="none">
            {/* Busur lintasan mekanis tipis penunjuk arah putaran ke daftar instansi */}
            <path
              d="M 116 42 A 210 210 0 0 0 116 418"
              stroke="#cbd5e1"
              strokeWidth="1.5"
              strokeDasharray="5 8"
              strokeLinecap="round"
              opacity="0.7"
            />
            {/* Roda Gigi Besar (8 gigi) */}
            <g ref={bigGearRef} transform="translate(198 188) rotate(0)">
              <path
                d={BIG_GEAR_PATH}
                fill="#e2e8f0"
                fillRule="evenodd"
                stroke="#cbd5e1"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle r="52" fill="none" stroke="#cbd5e1" strokeWidth="1.8" strokeDasharray="6 6" />
              <circle r="34" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2.2" />
            </g>
            {/* Roda Gigi Kecil (6 gigi, bertaut presisi dengan roda besar) */}
            <g ref={smallGearRef} transform="translate(124 316) rotate(22)">
              <path
                d={SMALL_GEAR_PATH}
                fill="#edf2f7"
                fillRule="evenodd"
                stroke="#cbd5e1"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <circle r="36" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="5 5" />
              <circle r="23" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
            </g>
          </svg>
        </div>
      </article>
    </section>
  );
}
