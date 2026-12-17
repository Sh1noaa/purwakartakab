import React, { useMemo, useRef, useState, useEffect, useId } from 'react';
import { MAP_COLS, MAP_ROWS, LAND_DOTS, WATER_DOTS } from '../utils/purwakartaMapDots.js';

const CELL = 7;
const SVG_W = MAP_COLS * CELL;
const SVG_H = MAP_ROWS * CELL;

// Radius lingkaran hover kecil (~6–7 titik) agar halus dan tidak mencolok
const HOVER_RADIUS = 46;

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
 * - Peta dot-matrix di belakang teks (agak ke atas), dengan foto Taman Air Mancur Sri Baduga
 *   yang di-crop bagian kirinya dan dipetakan lembut langsung ke titik-titik peta sisi kanan
 * - Efek hover bulat kecil & lembut (tidak terlalu ke-highlight, kursor normal)
 * - Hiasan balon percakapan publik + grid abu-abu halus khusus di area balon dengan linear-gradient fade
 * - Teks judul berlatar warna pembeda per halaman (biru / ungu / hijau sesuai palet kartu)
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
  const hoverMaskId = `pwkHoverMask-${uid}`;
  const hoverGradId = `pwkHoverGrad-${uid}`;
  const auraGradId = `pwkAuraGrad-${uid}`;
  const photoSilMaskId = `pwkPhotoSil-${uid}`;
  const photoDotsMaskId = `pwkPhotoDots-${uid}`;
  const photoFadeMaskId = `pwkPhotoFade-${uid}`;
  const photoFadeGradId = `pwkPhotoFadeGrad-${uid}`;

  const [isHovering, setIsHovering] = useState(false);

  const svgRef = useRef(null);
  const spotCircleRef = useRef(null);
  const auraCircleRef = useRef(null);
  const targetRef = useRef({ x: SVG_W * 0.5, y: SVG_H * 0.45, r: 0 });
  const currentRef = useRef({ x: SVG_W * 0.5, y: SVG_H * 0.45, r: 0 });

  const { landPath, waterPath, rightPhotoDotsPath } = useMemo(() => {
    const rightLand = LAND_DOTS.filter(([col]) => col >= 44);
    const rightWater = WATER_DOTS.filter(([col]) => col >= 44);
    return {
      landPath: buildDotPath(LAND_DOTS),
      waterPath: buildDotPath(WATER_DOTS),
      rightPhotoDotsPath: buildDotPath([...rightLand, ...rightWater]),
    };
  }, []);

  // Interpolasi 60fps untuk lingkaran hover lembut (tanpa React re-render per frame)
  useEffect(() => {
    let rafId = 0;
    const loop = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;
      const dx = tgt.x - cur.x;
      const dy = tgt.y - cur.y;
      const dr = tgt.r - cur.r;

      if (Math.abs(dx) > 0.12 || Math.abs(dy) > 0.12 || Math.abs(dr) > 0.12) {
        cur.x += dx * 0.16;
        cur.y += dy * 0.16;
        cur.r += dr * 0.14;
        const rVal = Math.max(0, cur.r);
        if (spotCircleRef.current) {
          spotCircleRef.current.setAttribute('cx', cur.x.toFixed(1));
          spotCircleRef.current.setAttribute('cy', cur.y.toFixed(1));
          spotCircleRef.current.setAttribute('r', rVal.toFixed(1));
        }
        if (auraCircleRef.current) {
          auraCircleRef.current.setAttribute('cx', cur.x.toFixed(1));
          auraCircleRef.current.setAttribute('cy', cur.y.toFixed(1));
          auraCircleRef.current.setAttribute('r', (rVal * 1.15).toFixed(1));
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleHeroPointerMove = (e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const sx = ((e.clientX - rect.left) / rect.width) * SVG_W;
    const sy = ((e.clientY - rect.top) / rect.height) * SVG_H;

    const insideMap = sx >= -12 && sx <= SVG_W + 12 && sy >= -12 && sy <= SVG_H + 12;
    if (insideMap) {
      targetRef.current = { x: sx, y: sy, r: HOVER_RADIUS };
      if (!isHovering) setIsHovering(true);
    } else if (isHovering) {
      targetRef.current = { ...targetRef.current, r: 0 };
      setIsHovering(false);
    }
  };

  const handleHeroPointerLeave = () => {
    targetRef.current = { ...targetRef.current, r: 0 };
    setIsHovering(false);
  };

  // Dua pin ikonik di peta Purwakarta (Kawasan Jatiluhur ↔ Pusat Pemerintahan Purwakarta)
  const pinLeft = { x: 25 * CELL, y: 31 * CELL };
  const pinRight = { x: 56 * CELL, y: 24 * CELL };
  const arcPath = `M ${pinLeft.x} ${pinLeft.y} Q ${(pinLeft.x + pinRight.x) / 2} ${Math.min(pinLeft.y, pinRight.y) - 68} ${pinRight.x} ${pinRight.y}`;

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

      {/* Lapisan Belakang: Peta Dot-Matrix Purwakarta (Posisi Sedikit ke Atas) */}
      <div className="pwk-hero-map-bg" aria-hidden="true">
        <div className="pwk-map-svg-wrap">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="pwk-dot-map-svg"
            role="img"
            aria-label="Peta interaktif dot-matrix wilayah Kabupaten Purwakarta"
          >
            <defs>
              {/* Gradasi lembut untuk hover bulat kecil */}
              <radialGradient id={hoverGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                <stop offset="55%" stopColor="#ffffff" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={auraGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.07" />
                <stop offset="65%" stopColor="#60a5fa" stopOpacity="0.025" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
              </radialGradient>
              <mask id={hoverMaskId}>
                <rect x="0" y="0" width={SVG_W} height={SVG_H} fill="#000000" />
                <circle
                  ref={spotCircleRef}
                  cx={SVG_W * 0.5}
                  cy={SVG_H * 0.45}
                  r="0"
                  fill={`url(#${hoverGradId})`}
                />
              </mask>

              {/* Gradasi transisi sisi kiri foto Sri Baduga agar menyatu halus ke titik peta */}
              <linearGradient id={photoFadeGradId} x1="48%" y1="0%" x2="64%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="45%" stopColor="#ffffff" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
              </linearGradient>
              <mask id={photoFadeMaskId}>
                <rect x="0" y="0" width={SVG_W} height={SVG_H} fill={`url(#${photoFadeGradId})`} />
              </mask>

              {/* Masker siluet utuh sisi kanan peta (dari titik-titik peta yang saling menyatu) agar foto jelas & tidak burik */}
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

            {/* Aura bulat super tipis di bawah kursor */}
            <circle
              ref={auraCircleRef}
              cx={SVG_W * 0.5}
              cy={SVG_H * 0.45}
              r="0"
              fill={`url(#${auraGradId})`}
              pointerEvents="none"
            />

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

            {/* Foto Taman Air Mancur Sri Baduga: siluet halus + penguat titik peta sisi kanan (crop kiri, jelas & tajam) */}
            <g mask={`url(#${photoSilMaskId})`} pointerEvents="none" opacity="0.54">
              <image
                href="/assets/sri-baduga.webp"
                x="244"
                y="34"
                width="378"
                height="346"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>
            <g mask={`url(#${photoDotsMaskId})`} pointerEvents="none" opacity="0.72">
              <image
                href="/assets/sri-baduga.webp"
                x="244"
                y="34"
                width="378"
                height="346"
                preserveAspectRatio="xMidYMid slice"
              />
            </g>

            {/* Layer hover bulat lembut: tidak terlalu ke-highlight */}
            <g mask={`url(#${hoverMaskId})`} pointerEvents="none">
              <path
                d={landPath}
                fill="none"
                stroke="#3b82f6"
                strokeOpacity="0.62"
                strokeWidth="4.35"
                strokeLinecap="round"
              />
              <path
                d={waterPath}
                fill="none"
                stroke="#0284c7"
                strokeOpacity="0.58"
                strokeWidth="4.15"
                strokeLinecap="round"
              />
            </g>

            {/* Garis lengkung koneksi layanan digital antar wilayah Purwakarta */}
            <path
              d={arcPath}
              fill="none"
              stroke="#1d63ed"
              strokeWidth="2.0"
              strokeDasharray="4 6"
              strokeLinecap="round"
              opacity={isHovering ? '0.82' : '0.68'}
              style={{ transition: 'opacity 0.25s ease' }}
            />

            {/* Pin Kiri (Kawasan Jatiluhur) */}
            <g transform={`translate(${pinLeft.x}, ${pinLeft.y})`}>
              <circle r="11" fill="rgba(29, 99, 237, 0.13)" className="pwk-pin-pulse" />
              <circle r="6" fill="#1d63ed" stroke="#ffffff" strokeWidth="2.2" />
            </g>

            {/* Pin Kanan (Pusat Pemerintahan Kab. Purwakarta) */}
            <g transform={`translate(${pinRight.x}, ${pinRight.y})`}>
              <circle r="13" fill="rgba(29, 99, 237, 0.14)" className="pwk-pin-pulse" />
              <circle r="6.5" fill="#1d63ed" stroke="#ffffff" strokeWidth="2.2" />
            </g>
          </svg>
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
