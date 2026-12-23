import React, { useRef, useEffect } from 'react';
import { MAP_COLS, MAP_ROWS, LAND_DOTS, WATER_DOTS } from '../utils/purwakartaMapDots.js';
import HeroBackdropArt from './HeroBackdropArt.jsx';

const CELL = 7;
const MAP_W = MAP_COLS * CELL; // 616
const MAP_H = MAP_ROWS * CELL; // 532

const LAND_R = 2.05;
const WATER_R = 1.95;
const PHOTO_R = 2.45;

// Parameter fisika repulsion titik yang kuat namun tetap halus & ringan di laptop kentang
const REPEL_RADIUS = 150; // Radius pengaruh kursor (~11 titik)
const REPEL_RADIUS_SQ = REPEL_RADIUS * REPEL_RADIUS;
const MAX_PUSH = 50; // Jarak dorong maksimum titik menjauh dari kursor (lebih terasa kuat)
const LERP_SPEED = 0.2; // Kehalusan gerak menjauh & kembali ke posisi asal

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/* kssx */
export default function PurwakartaHero({
  headlinePrefix = 'Portal',
  headlineHighlight = 'Data Subdomain',
  headlineLine2 = 'Kabupaten Purwakarta',
  subtitle = 'Temukan alamat website resmi, layanan online, dan kontak penanggung jawab (PIC) seluruh dinas serta instansi di purwakartakab.go.id.',
  ctaLabel = 'Jelajahi Direktori',
  onCtaClick,
  themeTone = 'blue', // 'blue' | 'violet' | 'green'
}) {
  const heroRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    if (!canvas || !hero) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(MAP_W * dpr);
    canvas.height = Math.round(MAP_H * dpr);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // 1. Siapkan array datar (Float32Array) untuk semua titik agar kalkulasi super cepat (< 0.5ms/frame)
    const landCount = LAND_DOTS.length;
    const waterCount = WATER_DOTS.length;
    const totalCount = landCount + waterCount;

    const homeX = new Float32Array(totalCount);
    const homeY = new Float32Array(totalCount);
    const curX = new Float32Array(totalCount);
    const curY = new Float32Array(totalCount);
    const isWater = new Uint8Array(totalCount);

    for (let i = 0; i < landCount; i++) {
      const x = LAND_DOTS[i][0] * CELL + CELL * 0.5;
      const y = LAND_DOTS[i][1] * CELL + CELL * 0.5;
      homeX[i] = x;
      homeY[i] = y;
      curX[i] = x;
      curY[i] = y;
      isWater[i] = 0;
    }
    for (let i = 0; i < waterCount; i++) {
      const idx = landCount + i;
      const x = WATER_DOTS[i][0] * CELL + CELL * 0.5;
      const y = WATER_DOTS[i][1] * CELL + CELL * 0.5;
      homeX[idx] = x;
      homeY[idx] = y;
      curX[idx] = x;
      curY[idx] = y;
      isWater[idx] = 1;
    }

    // Bucket warna titik: awalnya semua daratan = #cbd5e1, waduk = #bfdbfe
    // Setelah foto Sri Baduga termuat, titik sisi kanan mengambil warna asli foto sehingga foto murni terbentuk dari titik-titik saja
    let colorBuckets = [
      { color: '#cbd5e1', radius: LAND_R, indices: Array.from({ length: landCount }, (_, i) => i) },
      { color: '#bfdbfe', radius: WATER_R, indices: Array.from({ length: waterCount }, (_, i) => landCount + i) },
    ];

    const drawFrame = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, MAP_W, MAP_H);

      // Gambar seluruh titik dalam batch warna (tanpa gambar real di belakang titik)
      for (let b = 0; b < colorBuckets.length; b++) {
        const bucket = colorBuckets[b];
        const idxs = bucket.indices;
        const r = bucket.radius;
        ctx.fillStyle = bucket.color;
        ctx.beginPath();
        for (let j = 0; j < idxs.length; j++) {
          const i = idxs[j];
          const x = curX[i];
          const y = curY[i];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    // Gambar frame awal langsung sebelum foto selesai dimuat
    drawFrame();

    // Muat foto Taman Air Mancur Sri Baduga & bangun cache siluet + warna titik sisi kanan
    let disposed = false;
    const img = new Image();
    img.src = '/assets/sri-baduga.webp';
    img.onload = () => {
      if (disposed) return;

      // Render foto ke offscreen canvas dengan posisi crop sisi kiri (x=230, y=34, w=392, h=346, slice cover)
      const imgBoxX = 230;
      const imgBoxY = 34;
      const imgBoxW = 392;
      const imgBoxH = 346;

      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = MAP_W;
      sampleCanvas.height = MAP_H;
      const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
      if (!sCtx) return;

      // Hitung aspect-ratio cover (sama dengan preserveAspectRatio="xMidYMid slice")
      const scale = Math.max(imgBoxW / img.naturalWidth, imgBoxH / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const drawX = imgBoxX + (imgBoxW - drawW) / 2;
      const drawY = imgBoxY + (imgBoxH - drawH) / 2;

      sCtx.save();
      sCtx.beginPath();
      sCtx.rect(imgBoxX, imgBoxY, imgBoxW, imgBoxH);
      sCtx.clip();
      sCtx.drawImage(img, drawX, drawY, drawW, drawH);
      sCtx.restore();

      const pixels = sCtx.getImageData(0, 0, MAP_W, MAP_H).data;

      // Kelompokkan warna tiap titik sisi kanan sesuai foto Sri Baduga (murni titik tanpa gambar latar)
      const landPlain = [];
      const waterPlain = [];
      const photoBucketMap = new Map();

      for (let i = 0; i < totalCount; i++) {
        const hx = homeX[i];
        const hy = homeY[i];
        const fade = smoothstep(MAP_W * 0.34, MAP_W * 0.82, hx);

        if (fade > 0.05 && hx >= imgBoxX && hx < imgBoxX + imgBoxW && hy >= imgBoxY && hy < imgBoxY + imgBoxH) {
          const px = Math.min(MAP_W - 1, Math.max(0, Math.round(hx)));
          const py = Math.min(MAP_H - 1, Math.max(0, Math.round(hy)));
          const off = (py * MAP_W + px) * 4;
          const alpha = pixels[off + 3];

          if (alpha > 20) {
            const baseR = isWater[i] ? 191 : 203;
            const baseG = isWater[i] ? 219 : 213;
            const baseB = isWater[i] ? 254 : 225;
            const blend = fade * 0.94;
            const r = Math.round(baseR + (pixels[off] - baseR) * blend);
            const g = Math.round(baseG + (pixels[off + 1] - baseG) * blend);
            const b = Math.round(baseB + (pixels[off + 2] - baseB) * blend);

            // Kuantisasi halus ke kelipatan 20 agar warna foto tetap jelas dari titik-titiknya sambil tetap ringan
            const qr = Math.min(255, Math.round(r / 20) * 20);
            const qg = Math.min(255, Math.round(g / 20) * 20);
            const qb = Math.min(255, Math.round(b / 20) * 20);
            const key = `rgb(${qr},${qg},${qb})`;
            let list = photoBucketMap.get(key);
            if (!list) {
              list = [];
              photoBucketMap.set(key, list);
            }
            list.push(i);
            continue;
          }
        }

        if (isWater[i]) waterPlain.push(i);
        else landPlain.push(i);
      }

      const nextBuckets = [
        { color: '#cbd5e1', radius: LAND_R, indices: landPlain },
        { color: '#bfdbfe', radius: WATER_R, indices: waterPlain },
      ];
      photoBucketMap.forEach((indices, color) => {
        nextBuckets.push({ color, radius: PHOTO_R, indices });
      });
      colorBuckets = nextBuckets;
      drawFrame();
    };

    // 2. Fisika titik menjauh dari kursor (hanya aktif saat hover & terlihat di layar -> 0% CPU saat diam/offscreen)
    const pointer = { x: -9999, y: -9999, active: false };
    let rafId = 0;
    let isHeroVisible = true;
    let io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          isHeroVisible = Boolean(entries[0]?.isIntersecting);
          if (!isHeroVisible && rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { rootMargin: '80px 0px' }
      );
      io.observe(hero);
    }

    const tick = () => {
      rafId = 0;
      let stillMoving = false;
      const px = pointer.x;
      const py = pointer.y;
      const active = pointer.active;

      for (let i = 0; i < totalCount; i++) {
        const hx = homeX[i];
        const hy = homeY[i];
        let tx = hx;
        let ty = hy;

        if (active) {
          const dx = hx - px;
          const dy = hy - py;
          const distSq = dx * dx + dy * dy;
          if (distSq < REPEL_RADIUS_SQ && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / REPEL_RADIUS;
            const push = falloff * falloff * MAX_PUSH;
            tx = hx + (dx / dist) * push;
            ty = hy + (dy / dist) * push;
          }
        }

        const nx = curX[i] + (tx - curX[i]) * LERP_SPEED;
        const ny = curY[i] + (ty - curY[i]) * LERP_SPEED;

        if (Math.abs(tx - nx) > 0.06 || Math.abs(ty - ny) > 0.06) {
          curX[i] = nx;
          curY[i] = ny;
          stillMoving = true;
        } else {
          curX[i] = tx;
          curY[i] = ty;
        }
      }

      drawFrame();

      if (stillMoving || active) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (!rafId && !reducedMotion && isHeroVisible) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e) => {
      if (reducedMotion || e.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const sx = ((e.clientX - rect.left) / rect.width) * MAP_W;
      const sy = ((e.clientY - rect.top) / rect.height) * MAP_H;
      const inside = sx >= -REPEL_RADIUS && sx <= MAP_W + REPEL_RADIUS && sy >= -REPEL_RADIUS && sy <= MAP_H + REPEL_RADIUS;
      pointer.x = sx;
      pointer.y = sy;
      pointer.active = inside;
      startLoop();
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      startLoop(); // Jalankan hingga seluruh titik kembali mulus ke posisi asal lalu berhenti otomatis
    };

    hero.addEventListener('pointermove', handlePointerMove, { passive: true });
    hero.addEventListener('pointerenter', handlePointerMove, { passive: true });
    hero.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    return () => {
      disposed = true;
      if (io) io.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      hero.removeEventListener('pointermove', handlePointerMove);
      hero.removeEventListener('pointerenter', handlePointerMove);
      hero.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, []);

  return (
    <section
      ref={heroRef}
      className={`pwk-hero-card pwk-hero-tone-${themeTone}`}
      aria-label={`${headlinePrefix} ${headlineHighlight}`}
    >
      {/* Dekorasi Vektor Asimetris Unik Sesuai Tema Halaman (Orbit / Flow Wireframe / Kontur Topografi) */}
      <HeroBackdropArt themeTone={themeTone} />

      {/* Lapisan Belakang: Peta Dot-Matrix Purwakarta Interaktif (Titik Menjauh Smooth dari Kursor) */}
      <div className="pwk-hero-map-bg" aria-hidden="true">
        <div className="pwk-map-svg-wrap">
          <canvas
            ref={canvasRef}
            className="pwk-dot-map-svg"
          />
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
