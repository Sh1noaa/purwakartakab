import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import MasterFolderGrid from './MasterFolderGrid.jsx';
import { toSafeExternalUrl } from '../utils/format.js';

// 7 kartu logo OPD resmi yang mekar di tengah lalu masuk ke dalam folder OPD saat scroll ke bawah
const HERO_OPD_CARDS = [
  {
    abbr: 'BPBD',
    name: 'Badan Penanggulangan Bencana Daerah',
    logo: '/assets/logo-dinas/bpbd.png',
    bg: 'linear-gradient(155deg, #fff7ed 0%, #ffedd5 100%)',
    accent: '#c2410c',
    fanX: -278,
    fanY: 26,
    fanRot: -11,
    stackRot: -5,
  },
  {
    abbr: 'DUKCAPIL',
    name: 'Dinas Kependudukan & Capil',
    logo: '/assets/logo-dinas/disdukcapil.jpg',
    bg: 'linear-gradient(155deg, #eff6ff 0%, #dbeafe 100%)',
    accent: '#1d4ed8',
    fanX: -186,
    fanY: 10,
    fanRot: -7,
    stackRot: -3,
  },
  {
    abbr: 'DINKES',
    name: 'Dinas Kesehatan',
    logo: '/assets/logo-dinas/dinkes.jpg',
    bg: 'linear-gradient(155deg, #ecfdf5 0%, #d1fae5 100%)',
    accent: '#047857',
    fanX: -94,
    fanY: 0,
    fanRot: -3.2,
    stackRot: -1.5,
  },
  {
    abbr: 'DISDIK',
    name: 'Dinas Pendidikan',
    logo: '/assets/logo-dinas/disdik.png',
    bg: 'linear-gradient(155deg, #f0f9ff 0%, #bae6fd 100%)',
    accent: '#0369a1',
    fanX: 0,
    fanY: -6,
    fanRot: 0,
    stackRot: 0,
  },
  {
    abbr: 'DPUTR',
    name: 'Dinas PUTR',
    logo: '/assets/logo-dinas/dputr.jpg',
    bg: 'linear-gradient(155deg, #fefce8 0%, #fef08a 100%)',
    accent: '#a16207',
    fanX: 94,
    fanY: 0,
    fanRot: 3.2,
    stackRot: 1.8,
  },
  {
    abbr: 'BKAD',
    name: 'Badan Keuangan & Aset',
    logo: '/assets/logo-dinas/bkad.jpg',
    bg: 'linear-gradient(155deg, #f5f3ff 0%, #ede9fe 100%)',
    accent: '#6d28d9',
    fanX: 186,
    fanY: 10,
    fanRot: 7,
    stackRot: 3.5,
  },
  {
    abbr: 'DISHUB',
    name: 'Dinas Perhubungan',
    logo: '/assets/logo-dinas/dishub.jpg',
    bg: 'linear-gradient(155deg, #f0fdfa 0%, #ccfbf1 100%)',
    accent: '#0f766e',
    fanX: 278,
    fanY: 26,
    fanRot: 11,
    stackRot: 5,
  },
];

const HEADLINE_LINE_1 = ['Satu', 'portal', 'untuk', 'data'];
const HEADLINE_LINE_2 = ['master', 'Purwakarta.'];

const SEARCH_EXAMPLES = [
  'Cari Dinas Pendidikan (DISDIK)...',
  'Cari Puskesmas Bojong...',
  'Cari Kecamatan Jatiluhur...',
  'Cari Kelurahan Nagri Kaler...',
  'Cari Badan Pendapatan Daerah...',
];

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x) * (1 - x);
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function mapRange(val, inMin, inMax) {
  return clamp01((val - inMin) / (inMax - inMin));
}

function getLayoutPosInSticky(el, ancestor) {
  let x = 0;
  let y = 0;
  let cur = el;
  while (cur && cur !== ancestor) {
    x += cur.offsetLeft;
    y += cur.offsetTop;
    cur = cur.offsetParent;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

export default function MasterScrollStage({
  counts = {},
  activeJenis = 'all',
  loading = false,
  searchQuery = '',
  searchResultCount = null,
  searchPreviewRows = [],
  searchSuggestions = [],
  searchLoading = false,
  onSearchChange,
  onSearchSubmit,
  onSelectJenis,
  onNavigate,
  onScrollToTable,
  foldersAnchorRef,
}) {
  const trackRef = useRef(null);
  const stickyRef = useRef(null);
  const deckOriginRef = useRef(null);
  const opdStageRef = useRef(null);
  const opdCardRef = useRef(null);
  const cardRefs = useRef([]);
  const introCopyRef = useRef(null);
  const introFootRef = useRef(null);
  const foldersLayerRef = useRef(null);
  const scrollHintRef = useRef(null);
  const searchAnchorRef = useRef(null);
  const [desktopPortalRect, setDesktopPortalRect] = useState(null);

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
      : false
  );
  const [entered, setEntered] = useState(false);
  const [typedPlaceholder, setTypedPlaceholder] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Animasi ketik (typewriter) di kolom pencarian agar user langsung paham kolom aktif bisa diketik
  useEffect(() => {
    if (searchQuery || searchFocused) return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setTypedPlaceholder(SEARCH_EXAMPLES[0]);
      return undefined;
    }

    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timerId = 0;

    const step = () => {
      const phrase = SEARCH_EXAMPLES[phraseIdx];
      if (!deleting) {
        charIdx += 1;
        setTypedPlaceholder(phrase.slice(0, charIdx));
        if (charIdx >= phrase.length) {
          deleting = true;
          timerId = window.setTimeout(step, 1500);
          return;
        }
        timerId = window.setTimeout(step, 52);
      } else {
        charIdx -= 1;
        setTypedPlaceholder(phrase.slice(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % SEARCH_EXAMPLES.length;
          timerId = window.setTimeout(step, 320);
          return;
        }
        timerId = window.setTimeout(step, 28);
      }
    };

    timerId = window.setTimeout(step, 450);
    return () => window.clearTimeout(timerId);
  }, [searchQuery, searchFocused]);

  // Deteksi desktop vs mobile & prefers-reduced-motion agar folder selalu terlihat dan dapat diklik
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 960px)');
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setIsDesktop(mq.matches);
    const onReduceChange = () => setPrefersReducedMotion(mqReduce.matches);
    onChange();
    onReduceChange();
    mq.addEventListener('change', onChange);
    mqReduce.addEventListener('change', onReduceChange);
    return () => {
      mq.removeEventListener('change', onChange);
      mqReduce.removeEventListener('change', onReduceChange);
    };
  }, []);

  // Trigger animasi masuk (00:00 -> 00:02.0) segera setelah mount
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setEntered(true);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Hitung target posisi (dx, dy) tepat ke mulut folder OPD via layout offset (kebal transform)
  const measureFlightTarget = useCallback(() => {
    const originEl = deckOriginRef.current;
    const opdEl = opdStageRef.current;
    const stickyEl = stickyRef.current;
    if (!originEl || !opdEl || !stickyEl) {
      return { dx: -395, dy: 24 };
    }
    const o = getLayoutPosInSticky(originEl, stickyEl);
    const t = getLayoutPosInSticky(opdEl, stickyEl);
    const oCx = o.x + o.w / 2;
    const oCy = o.y + o.h / 2;
    const tCx = t.x + t.w / 2;
    const tCy = t.y + t.h * 0.40;
    return {
      dx: tCx - oCx,
      dy: tCy - oCy,
    };
  }, []);

  // Scroll-scrubbed GPU loop (ZERO React setState saat scroll, 60-144Hz delta-time normalized,
  // dan ONE-WAY: animasi hanya berjalan saat scroll ATAS -> BAWAH; rewind
  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!isDesktop || reducedMotion) {
      return undefined;
    }

    let targetP = 0;
    let smoothP = 0;
    let prevP = 0;
    let rafId = 0;
    let running = false;
    let cachedTarget = null;
    let cachedTrackTop = 0;
    let cachedTravel = 1;
    let lastNow = performance.now();
    const mountTime = lastNow;

    const refreshMetrics = () => {
      const track = trackRef.current;
      const sticky = stickyRef.current;
      if (!track || !sticky) return;
      cachedTrackTop = track.getBoundingClientRect().top + window.scrollY;
      cachedTravel = Math.max(1, track.offsetHeight - sticky.offsetHeight);
      cachedTarget = measureFlightTarget();
    };

    const computeScrollP = () => {
      const scrolled = window.scrollY - (cachedTrackTop - 82);
      return clamp01(scrolled / cachedTravel);
    };

    const setFolderDomState = (receiving, received, flying) => {
      const cardEl = opdCardRef.current;
      const stickyEl = stickyRef.current;
      if (cardEl) {
        cardEl.classList.toggle('is-receiving', receiving);
        cardEl.classList.toggle('is-received', received);
      }
      if (stickyEl) {
        stickyEl.classList.toggle('is-flying', flying);
      }
    };

    // Render frame animasi mulus dua arah (atas -> bawah & bawah -> atas)
    const applyFrame = (p, introT, goingDown) => {
      const riseT = easeOutCubic(mapRange(introT, 0.0, 0.42));
      const fanOpenT = easeOutBack(mapRange(introT, 0.34, 0.92));

      const gatherT = easeInOutCubic(mapRange(p, 0.02, 0.36));
      const foldersInT = easeOutCubic(mapRange(p, 0.30, 0.64));
      const flyT = easeInOutCubic(mapRange(p, 0.40, 0.84));
      const tuckFadeT = easeInOutCubic(mapRange(p, 0.77, 0.93));

      if (!cachedTarget) cachedTarget = measureFlightTarget();
      const target = cachedTarget;

      // 1. Intro headline & CTA
      const introFade = 1 - easeInOutCubic(mapRange(p, 0.02, 0.32));
      const introLift = -42 * easeInOutCubic(mapRange(p, 0.02, 0.34));
      if (introCopyRef.current) {
        introCopyRef.current.style.opacity = introFade.toFixed(3);
        introCopyRef.current.style.transform = `translate3d(0, ${introLift.toFixed(1)}px, 0)`;
        introCopyRef.current.style.pointerEvents = introFade > 0.25 ? 'auto' : 'none';
        introCopyRef.current.inert = introFade <= 0.25;
      }
      if (introFootRef.current) {
        introFootRef.current.style.opacity = introFade.toFixed(3);
        introFootRef.current.style.transform = `translate3d(0, ${(introLift * 0.75).toFixed(1)}px, 0)`;
        introFootRef.current.style.pointerEvents = introFade > 0.25 ? 'auto' : 'none';
        introFootRef.current.inert = introFade <= 0.25;
      }
      if (scrollHintRef.current) {
        const hintAlpha = (1 - easeOutCubic(mapRange(p, 0.0, 0.14))) * easeOutCubic(mapRange(introT, 0.7, 1.0));
        scrollHintRef.current.style.opacity = hintAlpha.toFixed(3);
        scrollHintRef.current.style.pointerEvents = hintAlpha > 0.1 ? 'auto' : 'none';
        scrollHintRef.current.inert = hintAlpha <= 0.1;
      }

      // 2. Layer 5 Folder 3D Kaca Buram
      if (foldersLayerRef.current) {
        const folderY = (1 - foldersInT) * 72;
        const folderScale = 0.94 + 0.06 * foldersInT;
        foldersLayerRef.current.style.opacity = foldersInT.toFixed(3);
        foldersLayerRef.current.style.transform = `translate3d(0, ${folderY.toFixed(1)}px, 0) scale(${folderScale.toFixed(4)})`;
        foldersLayerRef.current.style.pointerEvents = foldersInT > 0.65 ? 'auto' : 'none';
        foldersLayerRef.current.inert = foldersInT <= 0.65;
      }

      // 3. 7 Kartu Logo OPD (Mekar <-> Kumpul <-> Meluncur Melengkung Masuk/Keluar Folder OPD)
      const spreadFactor = fanOpenT * (1 - gatherT);
      const entryY = (1 - riseT) * 136;
      const arcLift = -Math.sin(flyT * Math.PI) * 28;
      const cardOpacityVal = clamp01(riseT * (1 - tuckFadeT)).toFixed(3);

      for (let idx = 0; idx < HERO_OPD_CARDS.length; idx++) {
        const el = cardRefs.current[idx];
        if (!el) continue;
        const card = HERO_OPD_CARDS[idx];

        const cardDelay = idx * 0.022;
        const localFly = easeInOutCubic(mapRange(p, 0.38 + cardDelay, 0.80 + cardDelay * 0.7));
        const localArc = -Math.sin(localFly * Math.PI) * (22 + (idx % 3) * 6);

        const fanPartX = card.fanX * spreadFactor;
        const fanPartY = card.fanY * spreadFactor;
        const stackOffsetX = (idx - 3) * 3.5 * gatherT * (1 - localFly);
        const stackOffsetY = Math.abs(idx - 3) * 1.5 * gatherT * (1 - localFly);
        const pocketSpreadX = (idx - 3) * 5 * localFly;

        const tx = fanPartX + stackOffsetX + target.dx * localFly + pocketSpreadX;
        const ty = entryY + fanPartY + stackOffsetY + target.dy * localFly + localArc + arcLift * 0.12;
        const rot =
          card.fanRot * spreadFactor +
          card.stackRot * gatherT * (1 - localFly) +
          (idx - 3) * 3.2 * localFly;
        const scale = (0.86 + 0.14 * riseT) * (1 - 0.56 * localFly);

        el.style.opacity = cardOpacityVal;
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      }

      // 4. Toggle kelas DOM folder OPD secara langsung (ZERO React re-render!)
      const receiveProgress = mapRange(p, 0.44, 0.94);
      const isReceiving = receiveProgress > 0.05 && receiveProgress < 0.82;
      const isReceived = receiveProgress >= 0.82 && goingDown;
      const isFlying = p > 0.25 && p < 0.95;
      setFolderDomState(isReceiving, isReceived, isFlying);
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const introT = clamp01((now - mountTime) / 1350);
      targetP = computeScrollP();

      const goingDown = targetP >= prevP - 0.0005;
      prevP = targetP;

      const alpha = 1 - Math.exp(-16 * dt);
      smoothP += (targetP - smoothP) * alpha;
      if (Math.abs(targetP - smoothP) < 0.0008) smoothP = targetP;

      applyFrame(smoothP, introT, goingDown);

      if (introT < 1 || Math.abs(targetP - smoothP) > 0.0008) {
        rafId = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    function kick() {
      if (running) return;
      lastNow = performance.now();
      running = true;
      rafId = requestAnimationFrame(tick);
    }

    const handleResize = () => {
      refreshMetrics();
      kick();
    };

    refreshMetrics();
    targetP = computeScrollP();
    smoothP = targetP;
    prevP = targetP;
    kick();

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', handleResize);
    };
  }, [isDesktop, measureFlightTarget]);

  // Hitung koordinat portal hasil pencarian cepat di desktop agar tidak terpotong overflow: hidden pada .mstage-sticky
  useLayoutEffect(() => {
    if (!isDesktop || prefersReducedMotion || !searchQuery.trim()) {
      setDesktopPortalRect(null);
      return undefined;
    }

    const updateRect = () => {
      const anchor = searchAnchorRef.current;
      const foot = introFootRef.current;
      if (!anchor) return;
      if (foot && foot.inert) {
        setDesktopPortalRect(null);
        return;
      }
      const rect = anchor.getBoundingClientRect();
      if (rect.width <= 0 || rect.bottom < 0 || rect.top > window.innerHeight) {
        setDesktopPortalRect(null);
        return;
      }
      setDesktopPortalRect({
        top: Math.round(rect.bottom + 8),
        left: Math.round(rect.left),
        width: Math.round(rect.width),
      });
    };

    updateRect();
    window.addEventListener('scroll', updateRect, { passive: true });
    window.addEventListener('resize', updateRect, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateRect);
      window.removeEventListener('resize', updateRect);
    };
  }, [isDesktop, prefersReducedMotion, searchQuery]);

  const scrollToFoldersEnd = () => {
    const track = trackRef.current;
    if (!track || !isDesktop) {
      foldersAnchorRef?.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const stickyH = stickyRef.current?.offsetHeight || window.innerHeight - 96;
    const endY = track.offsetTop + Math.max(0, track.offsetHeight - stickyH) - 72;
    window.scrollTo({ top: endY, behavior: 'smooth' });
  };

  const renderInstantSearchResults = () => {
    if (!searchQuery.trim()) return null;
    const topRows = Array.isArray(searchPreviewRows) ? searchPreviewRows.slice(0, 4) : [];
    const suggestions = Array.isArray(searchSuggestions) ? searchSuggestions : [];

    return (
      <div className="mstage-instant-panel" role="region" aria-label="Hasil pencarian cepat">
        {searchLoading ? (
          <div className="mstage-instant-status">Mencari data yang cocok…</div>
        ) : topRows.length === 0 ? (
          <div className="mstage-instant-empty">
            <div className="mstage-instant-status">
              Tidak ada hasil tepat untuk “{searchQuery.trim()}”
            </div>
            {suggestions.length > 0 && (
              <div className="fuzzy-suggest-box is-inline">
                <span className="fuzzy-suggest-label">Mungkin maksud Anda:</span>
                <div className="fuzzy-suggest-chips">
                  {suggestions.map((s) => (
                    <button
                      key={`${s.query}-${s.label}`}
                      type="button"
                      className="fuzzy-suggest-chip"
                      onClick={() => onSearchChange?.(s.query)}
                    >
                      <span>{s.label}</span>
                      {s.sub && <small>{s.sub}</small>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <ul className="mstage-instant-list">
              {topRows.map((row) => {
                const extHref = row.domain ? toSafeExternalUrl(row.domain) : null;
                const actionHint =
                  row.jenis === 'OPD'
                    ? 'Subdomain →'
                    : row.jenis === 'Kecamatan'
                    ? 'Desa.id →'
                    : extHref
                    ? 'Buka Web ↗'
                    : 'Lihat ↓';
                return (
                  <li key={row.id || row.namaInstansi} className="mstage-instant-item">
                    <button
                      type="button"
                      className="mstage-instant-main"
                      onClick={() => {
                        if (row.jenis === 'OPD' && onNavigate) {
                          onNavigate('subdomain', { search: row.singkatan || row.namaInstansi });
                        } else if (row.jenis === 'Kecamatan' && onNavigate) {
                          const kecQuery = String(row.namaInstansi || '').replace(/^Kecamatan\s+/i, '').trim();
                          onNavigate('desa', { search: kecQuery });
                        } else if (extHref) {
                          window.open(extHref, '_blank', 'noopener,noreferrer');
                        } else {
                          onSearchSubmit?.();
                        }
                      }}
                    >
                      <span className="mstage-instant-name">{row.namaInstansi}</span>
                      <span className="mstage-instant-meta">
                        <span className="mstage-instant-badge">{row.jenis}</span>
                        <span className="mstage-instant-action">{actionHint}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              className="mstage-search-preview-btn"
              onClick={() => onSearchSubmit?.()}
            >
              Lihat semua {searchResultCount ?? topRows.length} hasil di daftar ↓
            </button>
          </>
        )}
      </div>
    );
  };

  // MODE MOBILE / TABLET (< 960px) ATAU REDUCED MOTION: Bersih, semua folder langsung tampil & bisa diklik
  if (!isDesktop || prefersReducedMotion) {
    return (
      <div className="mstage-mobile-stack">
        <section className={`mstage-mobile-hero ${entered ? 'is-entered' : ''}`} aria-label="Pengantar Data Master Purwakarta">
          <div className="mstage-intro-copy">
            <h1 className="mstage-headline">
              <span className="mstage-headline-row">
                {HEADLINE_LINE_1.map((w, i) => (
                  <span key={w} className="mstage-word" style={{ '--w-idx': i }}>
                    {w}
                  </span>
                ))}
              </span>
              <span className="mstage-headline-row">
                {HEADLINE_LINE_2.map((w, i) => (
                  <span
                    key={w}
                    className={`mstage-word ${w.includes('Purwakarta') ? 'is-accent' : ''}`}
                    style={{ '--w-idx': i + 4 }}
                  >
                    {w}
                  </span>
                ))}
              </span>
            </h1>
          </div>

          <div className="mstage-mobile-fan" aria-hidden="true">
            {HERO_OPD_CARDS.slice(1, 6).map((card, i) => (
              <div
                key={card.abbr}
                className={`mstage-opd-card is-mobile ${i === 2 ? 'is-center' : ''}`}
                style={{
                  '--m-idx': i,
                  '--m-rot': `${(i - 2) * 3.5}deg`,
                  '--m-y': `${Math.abs(i - 2) * 6}px`,
                }}
              >
                <div className="mstage-opd-logo-frame is-mobile">
                  <img src={card.logo} alt={card.name} loading="eager" decoding="async" />
                </div>
                <span className="mstage-opd-abbr">{card.abbr}</span>
              </div>
            ))}
          </div>

          <div className="mstage-intro-foot">
            <form
              className="mstage-search-box"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit?.();
              }}
            >
              <div className="mstage-search-top">
                <div className="mstage-search-field">
                  <input
                    type="search"
                    className="mstage-search-input"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                    onChange={(e) => onSearchChange?.(e.target.value)}
                    placeholder={searchFocused ? 'Ketik nama OPD, kecamatan, desa, puskesmas...' : ''}
                    aria-label="Cari Data Master Purwakarta"
                  />
                  {!searchQuery && !searchFocused && (
                    <span className="mstage-typed-placeholder" aria-hidden="true">
                      <span>{typedPlaceholder}</span>
                      <span className="mstage-typed-caret" />
                    </span>
                  )}
                </div>
                {searchQuery && (
                  <button
                    type="button"
                    className="mstage-search-clear"
                    onClick={() => onSearchChange?.('')}
                    aria-label="Hapus pencarian"
                  >
                    ×
                  </button>
                )}
              </div>
              <div className="mstage-search-bar">
                <span className="mstage-search-scope">
                  <img src="/assets/logo-purwakarta.png" alt="" aria-hidden="true" />
                  <span>Data Master Purwakarta</span>
                </span>
                <button type="submit" className="mstage-search-submit" aria-label="Cari sekarang">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                  </svg>
                  <span>Cari</span>
                </button>
              </div>
            </form>
            {searchQuery.trim() ? (
              renderInstantSearchResults()
            ) : (
              <p className="mstage-search-hint">
                Klik kolom di atas untuk mencari OPD, kecamatan, desa, atau puskesmas
              </p>
            )}
          </div>
        </section>

        <div ref={foldersAnchorRef} style={{ scrollMarginTop: '92px' }}>
          <MasterFolderGrid
            counts={counts}
            activeJenis={activeJenis}
            loading={loading}
            onSelectJenis={onSelectJenis}
          />
        </div>
      </div>
    );
  }

  // MODE DESKTOP (>= 960px): Borderless White Stage + One-Way Scroll Choreography 00:00 -> 00:06.5
  return (
    <section
      ref={trackRef}
      className={`mstage-scroll-track ${entered ? 'is-entered' : ''}`}
      aria-label="Halaman Utama Data Master Kabupaten Purwakarta"
    >
      <div ref={stickyRef} className="mstage-sticky">
        {/* LAPISAN 1: Intro Editorial */}
        <div ref={introCopyRef} className="mstage-intro-copy">
          <h1 className="mstage-headline">
            <span className="mstage-headline-row">
              {HEADLINE_LINE_1.map((w, i) => (
                <span key={w} className="mstage-word" style={{ '--w-idx': i }}>
                  {w}
                </span>
              ))}
            </span>
            <span className="mstage-headline-row">
              {HEADLINE_LINE_2.map((w, i) => (
                <span
                  key={w}
                  className={`mstage-word ${w.includes('Purwakarta') ? 'is-accent' : ''}`}
                  style={{ '--w-idx': i + 4 }}
                >
                  {w}
                </span>
              ))}
            </span>
          </h1>
        </div>

        {/* LAPISAN 2: 5 Folder 3D Kaca Buram */}
        <div ref={foldersLayerRef} className="mstage-folders-layer">
          <div ref={foldersAnchorRef} className="mstage-folders-inner">
            <MasterFolderGrid
              counts={counts}
              activeJenis={activeJenis}
              loading={loading}
              onSelectJenis={onSelectJenis}
              opdStageRef={opdStageRef}
              opdCardRef={opdCardRef}
              embedded={true}
            />
          </div>
        </div>

        {/* LAPISAN 3: Deck 7 Kartu Logo OPD (Putih Bersih + Border Hitam Smooth) */}
        <div ref={deckOriginRef} className="mstage-deck-stage" aria-hidden="true">
          {HERO_OPD_CARDS.map((card, idx) => (
            <div
              key={card.abbr}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className="mstage-opd-card"
              style={{
                zIndex: idx === 3 ? 14 : 10 + (3 - Math.abs(idx - 3)),
              }}
            >
              <div className="mstage-opd-logo-frame">
                <img src={card.logo} alt={card.name} loading="eager" decoding="async" />
              </div>
              <span className="mstage-opd-abbr">{card.abbr}</span>
            </div>
          ))}
        </div>

        {/* LAPISAN 4: Pencarian Utama (pindah ke navbar saat scroll) */}
        <div ref={introFootRef} className="mstage-intro-foot">
          <div ref={searchAnchorRef} className="mstage-search-anchor">
            <form
              className="mstage-search-box"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit?.();
              }}
            >
              <div className="mstage-search-top">
                <div className="mstage-search-field">
                  <input
                    type="search"
                    className="mstage-search-input"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                    onChange={(e) => onSearchChange?.(e.target.value)}
                    placeholder={searchFocused ? 'Ketik nama OPD, kecamatan, kelurahan, desa, puskesmas...' : ''}
                    aria-label="Cari Data Master Purwakarta"
                  />
                  {!searchQuery && !searchFocused && (
                    <span className="mstage-typed-placeholder" aria-hidden="true">
                      <span>{typedPlaceholder}</span>
                      <span className="mstage-typed-caret" />
                    </span>
                  )}
                </div>
                {searchQuery ? (
                  <button
                    type="button"
                    className="mstage-search-clear"
                    onClick={() => onSearchChange?.('')}
                    aria-label="Hapus pencarian"
                  >
                    ×
                  </button>
                ) : (
                  <kbd className="nav-search-kbd" aria-hidden="true" title="Tekan / untuk langsung mencari">
                    /
                  </kbd>
                )}
              </div>
              <div className="mstage-search-bar">
                <span className="mstage-search-scope">
                  <img src="/assets/logo-purwakarta.png" alt="" aria-hidden="true" />
                  <span>Data Master · Purwakarta</span>
                </span>
                <button
                  type="submit"
                  className="mstage-search-submit"
                  aria-label="Cari data sekarang"
                  title="Tekan Enter atau klik untuk lihat hasil"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" strokeLinecap="round" />
                  </svg>
                  <span>Cari</span>
                </button>
              </div>
            </form>
            {searchQuery.trim() &&
              desktopPortalRect &&
              createPortal(
                <div
                  className="mstage-instant-portal"
                  style={{
                    top: `${desktopPortalRect.top}px`,
                    left: `${desktopPortalRect.left}px`,
                    width: `${desktopPortalRect.width}px`,
                    '--portal-top': `${desktopPortalRect.top}px`,
                  }}
                >
                  {renderInstantSearchResults()}
                </div>,
                document.body
              )}
          </div>
          <p
            className="mstage-search-hint"
            style={searchQuery.trim() ? { visibility: 'hidden' } : undefined}
            aria-hidden={Boolean(searchQuery.trim())}
          >
            Klik kolom di atas untuk mencari OPD, kecamatan, desa, atau puskesmas
          </p>
        </div>

        {!searchQuery.trim() && (
          <button
            ref={scrollHintRef}
            type="button"
            className="mstage-scroll-cue"
            onClick={scrollToFoldersEnd}
            aria-label="Gulir ke folder kategori Data Master"
          >
            <span>Gulir ke bawah untuk lihat kategori folder</span>
            <span className="mstage-scroll-arrow" aria-hidden="true">↓</span>
          </button>
        )}
      </div>
    </section>
  );
}
