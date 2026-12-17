import React, { useMemo, useRef, useEffect, useId } from 'react';
import { MAP_COLS, MAP_ROWS, LAND_DOTS, WATER_DOTS } from '../utils/purwakartaMapDots.js';

const CELL = 7;
const SVG_W = MAP_COLS * CELL;
const SVG_H = MAP_ROWS * CELL;

function buildDotPath(coords) {
  let d = '';
  for (let i = 0; i < coords.length; i++) {
    const x = coords[i][0] * CELL + CELL * 0.5;
    const y = coords[i][1] * CELL + CELL * 0.5;
    d += `M${x} ${y}h0.01`;
  }
  return d;
}

/**
 * Hero editorial Kabupaten Purwakarta:
 * - Peta dot-matrix di belakang teks (tanpa arrow/pin), dengan foto Taman Air Mancur Sri Baduga
 *   di sisi kanan yang memudar sangat halus ke kiri menyatu ke titik-titik peta
 * - Efek hover bulat kecil super ringan (GPU transform translate3d tanpa SVG re-masking) sehingga lancar di laptop spesifikasi rendah
 * - Hiasan balon percakapan publik + grid abu-abu halus khusus di area balon dengan linear-gradient fade
 */
export default function PurwakartaHero({
  headlinePrefix = 'Portal',
  headlineHighlight = 'Data Subdomain',
  headlineLine2 = 'Kabupaten Purwakarta',
  subtitle = 'Temukan alamat website resmi, layanan online, dan kontak penanggung jawab (PIC) seluruh dinas serta instansi di purwakartakab.go.id.',
  ctaLabel = 'Jelajahi Direktori',
  onCtaClick,
  themeTone = 'blue', // 'blue' | 'violet' | 'green'
  bubbles = {
    left: 'Cari website resmi dinas Purwakarta?',
    right: 'Semua resmi & ada kontak PIC.',
  },
}) {
  const uid = useId().replace(/:/g, '');
  const photoSilMaskId = `pwkPhotoSil-${uid}`;
  const photoDotsMaskId = `pwkPhotoDots-${uid}`;
  const photoFadeMaskId = `pwkPhotoFade-${uid}`;
  const photoFadeGradId = `pwkPhotoFadeGrad-${uid}`;

  const wrapRef = useRef(null);
  const orbRef = useRef(null);
  const rafPendingRef = useRef(0);
  const latestPosRef = useRef({ x: 0, y: 0, active: false });

  const { landPath, waterPath, rightPhotoDotsPath } = useMemo(() => {
    // Mulai dari kolom 28 agar masker titik tidak memotong tajam di tengah peta
    const rightLand = LAND_DOTS.filter(([col]) => col >= 28);
    const rightWater = WATER_DOTS.filter(([col]) => col >= 28);
    return {
      landPath: buildDotPath(LAND_DOTS),
      waterPath: buildDotPath(WATER_DOTS),
      rightPhotoDotsPath: buildDotPath([...rightLand, ...rightWater]),
    };
  }, []);

  useEffect(() => {
    return () => {
      if (rafPendingRef.current) cancelAnimationFrame(rafPendingRef.current);
    };
  }, []);

  const scheduleOrbUpdate = () => {
    if (rafPendingRef.current) return;
    rafPendingRef.current = requestAnimationFrame(() => {
      rafPendingRef.current = 0;
      const orb = orbRef.current;
      if (!orb) return;
      const { x, y, active } = latestPosRef.current;
      if (active) {
        orb.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        orb.style.opacity = '1';
      } else {
        orb.style.opacity = '0';
      }
    });
  };

  const handleHeroPointerMove = (e) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const insideMap = px >= -10 && px <= rect.width + 10 && py >= -10 && py <= rect.height + 10;

    latestPosRef.current = { x: px, y: py, active: insideMap };
    scheduleOrbUpdate();
  };

  const handleHeroPointerLeave = () => {
    latestPosRef.current = { ...latestPosRef.current, active: false };
    scheduleOrbUpdate();
  };

  return (
    <section
      className={`pwk-hero-card pwk-hero-tone-${themeTone}`}
      aria-label={`${headlinePrefix} ${headlineHighlight}`}
      onPointerMove={handleHeroPointerMove}
      onPointerEnter={handleHeroPointerMove}
      onPointerLeave={handleHeroPointerLeave}
    >
      {/* Zona Balon Percakapan Kiri + Grid Halus Bergradasi Linear (Tanpa Warna Biru Blok) */}
      {bubbles?.left && (
        <div className="hero-chat-zone hero-chat-left" aria-hidden="true">
          <div className="hero-chat-grid" />
          <div className="hero-speech-bubble is-tail-left">
            <span className="hero-speech-text">{bubbles.left}</span>
            <svg
              className="hero-speech-tail"
              width="24"
              height="18"
              viewBox="0 0 24 18"
              fill="none"
            >
              <path
                d="M16 0C16 7.5 11.2 13.8 2 16.5C5.6 11.4 6.8 6.4 6.4 0H16Z"
                fill="#fffef7"
              />
              <path
                d="M6.4 0C6.8 6.4 5.6 11.4 2 16.5C11.2 13.8 16 7.5 16 0"
                stroke="#e2e8f0"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}

      {/* Zona Balon Percakapan Kanan + Grid Halus Bergradasi Linear (Tanpa Warna Biru Blok) */}
      {bubbles?.right && (
        <div className="hero-chat-zone hero-chat-right" aria-hidden="true">
          <div className="hero-chat-grid" />
          <div className="hero-speech-bubble is-tail-right">
            <span className="hero-speech-text">{bubbles.right}</span>
            <svg
              className="hero-speech-tail"
              width="24"
              height="18"
              viewBox="0 0 24 18"
              fill="none"
            >
              <path
                d="M8 0C8 7.5 12.8 13.8 22 16.5C18.4 11.4 17.2 6.4 17.6 0H8Z"
                fill="#fffef7"
              />
              <path
                d="M17.6 0C17.2 6.4 18.4 11.4 22 16.5C12.8 13.8 8 7.5 8 0"
                stroke="#e2e8f0"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}

      {/* Lapisan Belakang: Peta Dot-Matrix Purwakarta (Tanpa Arrow/Pin, Ringan di Semua Perangkat) */}
      <div className="pwk-hero-map-bg" aria-hidden="true">
        <div ref={wrapRef} className="pwk-map-svg-wrap">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="pwk-dot-map-svg"
            role="img"
            aria-label="Peta dot-matrix wilayah Kabupaten Purwakarta"
          >
            <defs>
              {/* Gradasi panjang dan super halus dari kanan ke kiri agar transisi foto tidak tajam */}
              <linearGradient id={photoFadeGradId} x1="32%" y1="0%" x2="84%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="22%" stopColor="#ffffff" stopOpacity="0.08" />
                <stop offset="46%" stopColor="#ffffff" stopOpacity="0.28" />
                <stop offset="68%" stopColor="#ffffff" stopOpacity="0.62" />
                <stop offset="86%" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
              </linearGradient>
              <mask id={photoFadeMaskId}>
                <rect x="0" y="0" width={SVG_W} height={SVG_H} fill={`url(#${photoFadeGradId})`} />
              </mask>

              {/* Masker siluet lembut sisi kanan peta */}
              <mask id={photoSilMaskId}>
                <rect x="0" y="0" width={SVG_W} height={SVG_H} fill="#000000" />
                <g mask={`url(#${photoFadeMaskId})`}>
                  <path
                    d={rightPhotoDotsPath}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="8.6"
                    strokeLinecap="round"
                  />
                </g>
              </mask>

              {/* Masker titik-titik asli peta bagian kanan untuk menjaga tekstur dot-matrix */}
              <mask id={photoDotsMaskId}>
                <rect x="0" y="0" width={SVG_W} height={SVG_H} fill="#000000" />
                <g mask={`url(#${photoFadeMaskId})`}>
                  <path
                    d={rightPhotoDotsPath}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="4.7"
                    strokeLinecap="round"
                  />
                </g>
              </mask>
            </defs>

            {/* Layer dasar: Titik-titik daratan & Waduk Jatiluhur Purwakarta */}
            <path
              d={landPath}
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="4.0"
              strokeLinecap="round"
            />
            <path
              d={waterPath}
              fill="none"
              stroke="#bfdbfe"
              strokeWidth="3.8"
              strokeLinecap="round"
            />

            {/* Foto Taman Air Mancur Sri Baduga dengan transisi kanan-ke-kiri yang sangat halus */}
            <g mask={`url(#${photoSilMaskId})`} pointerEvents="none" opacity="0.54">
              <image
                href="/assets/sri-baduga.webp"
                x="230"
                y="34"
                width="392"
                height="346"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
            <g mask={`url(#${photoDotsMaskId})`} pointerEvents="none" opacity="0.72">
              <image
                href="/assets/sri-baduga.webp"
                x="230"
                y="34"
                width="392"
                height="346"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
          </svg>

          {/* Orb hover bulat kecil GPU-accelerated (0 SVG re-masking, super ringan di laptop kentang) */}
          <div ref={orbRef} className="pwk-map-hover-orb" />
        </div>
      </div>

      {/* Lapisan Depan: Teks Utama Diposisikan ke Bawah di Depan Peta */}
      <div className="pwk-hero-head">
        <h1 className="pwk-hero-title">
          <span className="pwk-hero-title-row">
            {headlinePrefix && <span>{headlinePrefix}</span>}
            <mark className="pwk-hero-title-badge">{headlineHighlight}</mark>
          </span>
          <span>{headlineLine2}</span>
        </h1>
        <p className="pwk-hero-sub">{subtitle}</p>
        {onCtaClick && (
          <button type="button" className="pwk-hero-cta" onClick={onCtaClick}>
            {ctaLabel}
          </button>
        )}
      </div>
    </section>
  );
}
