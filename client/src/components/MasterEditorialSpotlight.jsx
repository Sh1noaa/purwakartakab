import React, { useState, useEffect, useMemo, useRef } from 'react';

const PUSKESMAS_HIGHLIGHTS = [
  { name: 'Pkm. Jatiluhur', logo: '/assets/logo-puskesmas/jatiluhur.png', area: 'Kec. Jatiluhur' },
  { name: 'Pkm. Bungursari', logo: '/assets/logo-puskesmas/bungursari.png', area: 'Kec. Bungursari' },
  { name: 'Pkm. Bojong', logo: '/assets/logo-puskesmas/bojong.webp', area: 'Kec. Bojong' },
  { name: 'Pkm. Campaka', logo: '/assets/logo-puskesmas/campaka.webp', area: 'Kec. Campaka' },
  { name: 'Pkm. Cibatu', logo: '/assets/logo-puskesmas/cibatu.webp', area: 'Kec. Cibatu' },
  { name: 'Pkm. Kiarapedes', logo: '/assets/logo-puskesmas/kiarapedes.webp', area: 'Kec. Kiarapedes' },
];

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

// Panel "Gerbang data instansi daerah."
export default function MasterEditorialSpotlight({
  counts = {},
  opdBreakdown = [],
  loading = false,
  onSelectJenis,
  onNavigate,
}) {
  const sectionRef = useRef(null);
  const stackCardRefs = useRef([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(() =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
  const [inView, setInView] = useState(true);
  const paused = hoverPaused || userPaused || !inView;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { rootMargin: '100px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const opdCount = loading ? 30 : Number(counts.OPD || 30);
  const kecCount = loading ? 17 : Number(counts.Kecamatan || 17);
  const kelCount = loading ? 9 : Number(counts.Kelurahan || 9);
  const desaCount = loading ? 133 : Number(counts.Desa || 133);
  const pkmCount = loading ? 20 : Number(counts.Puskesmas || 20);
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
        photoTagTop: String(new Date().getFullYear()),
        photoTagSub: 'Resmi',
        photoTitle: 'Satu Pintu Data Master Daerah',
        photoSubtitle: `${opdCount} OPD, ${kecCount} Kecamatan, ${kelCount} Kelurahan, ${desaCount} Desa & ${pkmCount} Puskesmas.`,
      },
      {
        id: 'photo-wilayah',
        kind: 'photo',
        shortTitle: 'Sebaran Wilayah',
        rightMeta: `${kecCount} Kecamatan`,
        rightSub: `${desaCount} Desa · ${kelCount} Kel.`,
        eyebrow: 'STRUKTUR KEWILAYAHAN TERPADU',
        titleMain: 'Terhubung hingga',
        titleMuted: 'tingkat desa.',
        desc: `Seluruh ${kecCount} kecamatan, ${kelCount} kelurahan, dan ${desaCount} desa di Kabupaten Purwakarta terpetakan rapi dan saling terhubung ke direktori website desa resmi.`,
        ctaLabel: 'Lihat Direktori Desa.id',
        action: () => onNavigate?.('desa'),
        photoSrc: '/assets/spotlight/sri-baduga-hd.webp',
        photoAlt: 'Taman Air Mancur Sri Baduga Kabupaten Purwakarta',
        photoTagTop: `${kecCount + kelCount + desaCount}`,
        photoTagSub: 'Unit',
        photoTitle: 'Sebaran Wilayah Purwakarta',
        photoSubtitle: `${kecCount} Kecamatan, ${kelCount} Kelurahan & ${desaCount} Desa terhubung ke direktori resmi.`,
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
        id: 'panel-pkm',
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
      },
    ],
    [totalUnit, opdCount, kecCount, kelCount, desaCount, pkmCount, onSelectJenis, onNavigate]
  );

  // Auto-cycle setiap 6.5 detik (jeda saat hover/fokus di seluruh section atau reduced-motion)
  useEffect(() => {
    const reduced = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    if (paused || reduced) return undefined;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % cards.length);
    }, 6500);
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

  // Pastikan kartu di slot hidden benar-benar inert secara imperatif (React 18 tidak meneruskan prop inert)
  useEffect(() => {
    cards.forEach((_, idx) => {
      const el = stackCardRefs.current[idx];
      if (!el) return;
      const diff = (idx - activeIdx + cards.length) % cards.length;
      const isHidden = diff !== 0 && diff !== 1 && diff !== cards.length - 1;
      el.inert = isHidden;
    });
  }, [activeIdx, cards]);

  return (
    <section
      ref={sectionRef}
      className="bento-card mspot-section"
      aria-label="Gerbang Data Instansi Daerah Kabupaten Purwakarta"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setHoverPaused(true)}
      onBlurCapture={() => setHoverPaused(false)}
    >
      <div className="mspot-split">
        {/* KOLOM KIRI: Teks Editorial Sesuai Tema + Kontrol Bersih */}
        <div className="mspot-left">
          <div className="mspot-left-copy" key={activeCard.id}>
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
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                  <path d="M12 19V5M5 12l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className="mspot-nav-circle"
                onClick={() => setActiveIdx((i) => (i + 1) % total)}
                aria-label="Kartu berikutnya"
                title="Kartu berikutnya"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                  <path d="M12 5v14M19 12l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                className={`mspot-nav-circle ${userPaused ? 'is-paused' : ''}`}
                onClick={() => setUserPaused((v) => !v)}
                aria-pressed={userPaused}
                aria-label={userPaused ? 'Lanjutkan slide otomatis' : 'Jeda slide otomatis'}
                title={userPaused ? 'Lanjutkan slide otomatis' : 'Jeda slide otomatis'}
              >
                {userPaused ? (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M8 5.5v13l11-6.5-11-6.5z" />
                  </svg>
                ) : (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Indikator Pilihan Kartu Ringkas */}
          <div className="mspot-tabs-list" role="group" aria-label="Pilih sorotan data">
            {cards.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={idx === activeIdx}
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
        <div className="mspot-right-stage">
          <div
            className="mspot-stack-viewport"
            onMouseEnter={() => setHoverPaused(true)}
            onMouseLeave={() => setHoverPaused(false)}
            onFocusCapture={() => setHoverPaused(true)}
            onBlurCapture={() => setHoverPaused(false)}
          >
            {cards.map((card, idx) => {
              const slot = getRelativeSlot(idx);
              const isActive = slot === 'active';
              const isHidden = slot === 'hidden';
              const isPhotoCard = card.kind === 'photo';
              const cardClassName = `mstack-card is-slot-${slot} ${isPhotoCard ? 'is-photo-type' : 'is-panel-type'}`;

              const cardContent = isPhotoCard ? (
                <div className="mstack-photo-shell">
                  <img
                    src={card.photoSrc}
                    alt={card.photoAlt}
                    className="mstack-photo-img"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="mstack-photo-scrim" aria-hidden="true" />

                  <div className="mstack-photo-pill-label">
                    <span>{card.photoTitle}</span>
                  </div>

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
                  <div className="mstack-panel-head">
                    <div className="mstack-panel-title-wrap">
                      <span className={`mstack-panel-icon ${card.kind === 'health' ? 'is-health' : ''}`}>
                        <CardIcon kind={card.kind} />
                      </span>
                      <span className="mstack-panel-title">{card.shortTitle}</span>
                    </div>
                    <div className="mstack-panel-meta">
                      <strong>{card.rightMeta}</strong>
                      <small>{card.rightSub}</small>
                    </div>
                  </div>

                  <div className="mstack-panel-body">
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

                    {card.kind === 'health' && (
                      <div className="mstack-pkm-grid">
                        {PUSKESMAS_HIGHLIGHTS.map((pkm) => (
                          <div key={pkm.name} className="mstack-pkm-tile">
                            <span className="mstack-pkm-logo-wrap" aria-hidden="true">
                              <img src={pkm.logo} alt="" loading="lazy" decoding="async" />
                            </span>
                            <span className="mstack-pkm-info">
                              <strong>{pkm.name}</strong>
                              <small>{pkm.area}</small>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );

              if (isActive || isHidden) {
                return (
                  <article
                    key={card.id}
                    ref={(el) => {
                      stackCardRefs.current[idx] = el;
                    }}
                    className={cardClassName}
                    aria-hidden={isHidden || undefined}
                  >
                    {cardContent}
                  </article>
                );
              }

              return (
                <button
                  key={card.id}
                  ref={(el) => {
                    stackCardRefs.current[idx] = el;
                  }}
                  type="button"
                  className={cardClassName}
                  aria-label={`Tampilkan sorotan ${card.shortTitle}`}
                  onClick={() => setActiveIdx(idx)}
                >
                  {cardContent}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
