import React, { useState, useEffect, useMemo } from 'react';

const BAR_GRADIENTS = [
  'linear-gradient(90deg, #10b981 0%, #34d399 100%)',
  'linear-gradient(90deg, #2563eb 0%, #60a5fa 100%)',
  'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)',
  'linear-gradient(90deg, #f97316 0%, #fb7185 100%)',
  'linear-gradient(90deg, #8b5cf6 0%, #a78bfa 100%)',
  'linear-gradient(90deg, #06b6d4 0%, #38bdf8 100%)',
];

function CardIcon({ kind }) {
  if (kind === 'photo') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M3 20h18M5 20V9l7-4 7 4v11" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9.5 20v-4.5h5V20" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === 'wave') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M3 13h3.5l2.5-6 4 11 2.8-6.5L18 13h3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === 'bars') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <path d="M4 19h16M7 15v-4M12 15V7M17 15v-6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M12 8v8M8 12h8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Panel "Gerbang data instansi daerah."
 * - Kiri: Teks editorial 2-tone sesuai tema, tombol aksi langsung, dan kontrol pilih kartu
 * - Kanan: Tumpukan kartu vertikal 3-slot (mengacu animasi video referensi):
 *   kartu atas & bawah menyempit jadi pil lembut, kartu tengah mengembang halus menampilkan
 *   foto Purwakarta, kurva sebaran wilayah, metrik batang bergradasi, dan layanan puskesmas.
 * - Tanpa logo-logo dinas agar tampilan bersih & tidak overused.
 */
export default function MasterEditorialSpotlight({
  counts = {},
  opdBreakdown = [],
  onSelectJenis,
  onNavigate,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const opdCount = Number(counts.OPD ?? 30);
  const kecCount = Number(counts.Kecamatan ?? 17);
  const kelCount = Number(counts.Kelurahan ?? 9);
  const desaCount = Number(counts.Desa ?? 133);
  const pkmCount = Number(counts.Puskesmas ?? 20);
  const totalUnit = opdCount + kecCount + kelCount + desaCount + pkmCount;

  const opdBars = useMemo(() => {
    const source =
      opdBreakdown.length > 0
        ? opdBreakdown
        : [
            { subJenis: 'Dinas', count: 19 },
            { subJenis: 'Badan', count: 6 },
            { subJenis: 'Sekretariat', count: 2 },
            { subJenis: 'Inspektorat', count: 1 },
            { subJenis: 'RSUD', count: 1 },
            { subJenis: 'Satpol PP', count: 1 },
          ];
    const maxRef = Math.max(opdCount, 1);
    return source.slice(0, 6).map((item, idx) => ({
      label: item.subJenis,
      count: Number(item.count || 0),
      total: maxRef,
      pct: Math.max(12, Math.round((Number(item.count || 0) / Math.max(source[0]?.count || 19, 1)) * 100)),
      gradient: BAR_GRADIENTS[idx % BAR_GRADIENTS.length],
    }));
  }, [opdBreakdown, opdCount]);

  const cards = useMemo(
    () => [
      {
        id: 'photo-opd',
        kind: 'photo',
        shortTitle: 'Profil Wilayah Purwakarta',
        rightMeta: 'Taman Maya Datar',
        rightSub: 'Kab. Purwakarta',
        eyebrow: 'GERBANG DATA KABUPATEN PURWAKARTA',
        titleMain: 'Gerbang data',
        titleMuted: 'instansi daerah.',
        desc: `Telusuri ${totalUnit} unit data master Kabupaten Purwakarta secara terstruktur, mulai dari perangkat daerah, kewilayahan, hingga fasilitas layanan kesehatan publik.`,
        ctaLabel: `Lihat ${opdCount} OPD`,
        action: () => onSelectJenis?.('OPD', true),
        photoSrc: '/assets/spotlight/taman-maya-datar.jpg',
        photoAlt: 'Taman Maya Datar Kabupaten Purwakarta',
        photoTagTop: '2025',
        photoTagSub: 'Resmi',
        photoTitle: 'Satu Pintu Data Master Daerah',
        photoSubtitle: `${opdCount} OPD, ${kecCount} Kecamatan, ${kelCount} Kelurahan, ${desaCount} Desa & ${pkmCount} Puskesmas.`,
      },
      {
        id: 'wave-wilayah',
        kind: 'wave',
        shortTitle: 'Sebaran Wilayah',
        rightMeta: `${kecCount} Kecamatan`,
        rightSub: `${desaCount} Desa · ${kelCount} Kel.`,
        eyebrow: 'STRUKTUR KEWILAYAHAN TERPADU',
        titleMain: 'Terhubung hingga',
        titleMuted: 'tingkat desa.',
        desc: `Seluruh ${kecCount} kecamatan, ${kelCount} kelurahan, dan ${desaCount} desa di Kabupaten Purwakarta terpetakan rapi dan saling terhubung ke direktori website desa resmi.`,
        ctaLabel: 'Lihat Direktori Desa.id',
        action: () => onNavigate?.('desa'),
        waveLeftLabel: 'Total Wilayah',
        waveLeftVal: `${kecCount + kelCount + desaCount} Unit`,
        waveRightLabel: 'Cakupan Desa',
        waveRightVal: `${desaCount} Desa`,
      },
      {
        id: 'bars-opd',
        kind: 'bars',
        shortTitle: 'Komposisi OPD',
        rightMeta: `${opdCount} Instansi`,
        rightSub: '6 Kelompok Unit',
        eyebrow: 'KLASIFIKASI PERANGKAT DAERAH',
        titleMain: 'Terklasifikasi rapi',
        titleMuted: 'per kategori unit.',
        desc: 'Setiap instansi dikelompokkan berdasarkan jenisnya seperti Dinas, Badan, Sekretariat, Inspektorat, RSUD, dan Satpol PP agar masyarakat mudah menemukan instansi yang dituju.',
        ctaLabel: 'Saring Kategori OPD',
        action: () => onSelectJenis?.('OPD', true),
      },
      {
        id: 'photo-pkm',
        kind: 'health',
        shortTitle: 'Layanan Puskesmas',
        rightMeta: `${pkmCount} Puskesmas`,
        rightSub: 'Kesehatan Publik',
        eyebrow: 'JARINGAN KESEHATAN MASYARAKAT',
        titleMain: 'Akses cepat',
        titleMuted: 'layanan puskesmas.',
        desc: `Daftar ${pkmCount} Puskesmas se-Kabupaten Purwakarta lengkap dengan alamat portal resminya untuk memudahkan warga mencari layanan kesehatan terdekat.`,
        ctaLabel: `Lihat ${pkmCount} Puskesmas`,
        action: () => onSelectJenis?.('Puskesmas', true),
        photoSrc: '/assets/spotlight/jembatan-cisomang.webp',
        photoAlt: 'Jembatan Cisomang Kabupaten Purwakarta',
        photoTagTop: `${pkmCount}`,
        photoTagSub: 'Unit',
        photoTitle: 'Jaringan Puskesmas Purwakarta',
        photoSubtitle: 'Tersebar di seluruh kecamatan dengan tautan portal informasi resmi.',
      },
    ],
    [totalUnit, opdCount, kecCount, kelCount, desaCount, pkmCount, onSelectJenis, onNavigate]
  );

  // Auto-cycle halus setiap 4.4 detik (otomatis jeda saat user hover/fokus atau reduced-motion)
  useEffect(() => {
    if (paused) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % cards.length);
    }, 4400);
    return () => window.clearInterval(timer);
  }, [paused, cards.length]);

  const total = cards.length;
  const activeCard = cards[activeIdx] || cards[0];

  const getRelativeSlot = (idx) => {
    const diff = (idx - activeIdx + total) % total;
    if (diff === 0) return 'active';
    if (diff === 1) return 'next';
    if (diff === total - 1) return 'prev';
    return 'hidden';
  };

  return (
    <section
      className="bento-card mspot-section"
      aria-label="Gerbang Data Instansi Daerah Kabupaten Purwakarta"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="mspot-split">
        {/* KOLOM KIRI: Teks Editorial Sesuai Tema + Kontrol Bersih */}
        <div className="mspot-left">
          <div className="mspot-left-copy" key={activeCard.id}>
            <span className="mspot-eyebrow">{activeCard.eyebrow}</span>
            <h2 className="mspot-heading">
              <span className="mspot-heading-dark">{activeCard.titleMain}</span>{' '}
              <span className="mspot-heading-muted">{activeCard.titleMuted}</span>
            </h2>
            <p className="mspot-desc">{activeCard.desc}</p>
          </div>

          <div className="mspot-left-actions">
            <button type="button" className="mspot-cta-btn" onClick={activeCard.action}>
              {activeCard.ctaLabel} →
            </button>

            <div className="mspot-step-arrows">
              <button
                type="button"
                className="mspot-nav-circle"
                onClick={() => setActiveIdx((i) => (i - 1 + total) % total)}
                aria-label="Kartu sebelumnya"
                title="Kartu sebelumnya"
              >
                ↑
              </button>
              <button
                type="button"
                className="mspot-nav-circle"
                onClick={() => setActiveIdx((i) => (i + 1) % total)}
                aria-label="Kartu berikutnya"
                title="Kartu berikutnya"
              >
                ↓
              </button>
            </div>
          </div>

          {/* Indikator Pilihan Kartu Ringkas */}
          <div className="mspot-tabs-list" role="tablist" aria-label="Pilih sorotan data">
            {cards.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIdx}
                className={`mspot-tab-chip ${idx === activeIdx ? 'is-active' : ''}`}
                onClick={() => setActiveIdx(idx)}
              >
                <span className="mspot-tab-dot" aria-hidden="true" />
                <span>{c.shortTitle}</span>
              </button>
            ))}
          </div>
        </div>

        {/* KOLOM KANAN: Tumpukan Kartu Vertikal 3-Slot Smooth (Mengacu Video Referensi) */}
        <div className="mspot-right-stage" aria-live="polite">
          <div className="mspot-stack-viewport">
            {cards.map((card, idx) => {
              const slot = getRelativeSlot(idx);
              const isActive = slot === 'active';
              const isPhotoCard = card.kind === 'photo' || card.kind === 'health';

              return (
                <div
                  key={card.id}
                  role="button"
                  tabIndex={slot === 'hidden' ? -1 : 0}
                  aria-expanded={isActive}
                  aria-label={card.shortTitle}
                  className={`mstack-card is-slot-${slot} ${isPhotoCard ? 'is-photo-type' : 'is-panel-type'}`}
                  onClick={() => {
                    if (!isActive) setActiveIdx(idx);
                  }}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !isActive) {
                      e.preventDefault();
                      setActiveIdx(idx);
                    }
                  }}
                >
                  {isPhotoCard ? (
                    <div className="mstack-photo-shell">
                      <img
                        src={card.photoSrc}
                        alt={card.photoAlt}
                        className="mstack-photo-img"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="mstack-photo-scrim" aria-hidden="true" />

                      {/* Tampilan Ringkas Saat Jadi Pil Atas/Bawah */}
                      <div className="mstack-photo-pill-label">
                        <span>{card.photoTitle}</span>
                      </div>

                      {/* Tampilan Penuh Saat Mengembang di Tengah */}
                      <div className="mstack-photo-expanded">
                        <span className="mstack-date-badge">
                          <strong>{card.photoTagTop}</strong>
                          <small>{card.photoTagSub}</small>
                        </span>
                        <div className="mstack-photo-text">
                          <strong>{card.photoTitle}</strong>
                          <p>{card.photoSubtitle}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mstack-panel-shell">
                      {/* Header Pil (selalu tampil mulus baik saat kecil maupun mengembang) */}
                      <div className="mstack-panel-head">
                        <div className="mstack-panel-title-wrap">
                          <span className="mstack-panel-icon">
                            <CardIcon kind={card.kind} />
                          </span>
                          <span className="mstack-panel-title">{card.shortTitle}</span>
                        </div>
                        <div className="mstack-panel-meta">
                          <strong>{card.rightMeta}</strong>
                          <small>{card.rightSub}</small>
                        </div>
                      </div>

                      {/* Isi Panel Mengembang (Kurva SVG atau 6 Bar Hatched Bergradasi) */}
                      <div className="mstack-panel-body">
                        {card.kind === 'wave' && (
                          <div className="mstack-wave-wrap">
                            <svg
                              className={`mstack-wave-svg ${isActive ? 'is-drawn' : ''}`}
                              viewBox="0 0 380 112"
                              fill="none"
                              aria-hidden="true"
                            >
                              <defs>
                                <linearGradient id="pwkWaveStroke" x1="0" y1="0" x2="380" y2="0" gradientUnits="userSpaceOnUse">
                                  <stop offset="0%" stopColor="#94a3b8" />
                                  <stop offset="46%" stopColor="#ef4444" />
                                  <stop offset="76%" stopColor="#94a3b8" />
                                  <stop offset="100%" stopColor="#dc2626" />
                                </linearGradient>
                              </defs>
                              <path
                                className="mstack-wave-path"
                                d="M8 82 C 42 78, 64 56, 98 54 C 132 52, 154 22, 194 24 C 234 26, 256 76, 294 80 C 324 83, 344 30, 372 44"
                                stroke="url(#pwkWaveStroke)"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                              />
                            </svg>
                            <div className="mstack-ruler" aria-hidden="true" />
                            <div className="mstack-wave-foot">
                              <span>
                                {card.waveLeftLabel}: <strong>{card.waveLeftVal}</strong>
                              </span>
                              <span>
                                {card.waveRightLabel}: <strong>{card.waveRightVal}</strong>
                              </span>
                            </div>
                          </div>
                        )}

                        {card.kind === 'bars' && (
                          <div className={`mstack-bars-grid ${isActive ? 'is-filled' : ''}`}>
                            {opdBars.map((bar, bIdx) => (
                              <div key={bar.label} className="mstack-bar-item">
                                <div className="mstack-bar-head">
                                  <span className="mstack-bar-name">{bar.label}</span>
                                  <span className="mstack-bar-val">
                                    <strong>{bar.count}</strong> / {bar.total}
                                  </span>
                                </div>
                                <div className="mstack-bar-track">
                                  <span
                                    className="mstack-bar-fill"
                                    style={{
                                      '--bar-pct': `${bar.pct}%`,
                                      '--bar-delay': `${bIdx * 55}ms`,
                                      background: bar.gradient,
                                    }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
