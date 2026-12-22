import React, { useState, useMemo } from 'react';

const TRUST_LOGOS = [
  { abbr: 'BAPENDA', src: '/assets/logo-dinas/bapenda.jpg' },
  { abbr: 'DISDIK', src: '/assets/logo-dinas/disdik.png' },
  { abbr: 'DINKES', src: '/assets/logo-dinas/dinkes.jpg' },
  { abbr: 'BKAD', src: '/assets/logo-dinas/bkad.jpg' },
  { abbr: 'DPUTR', src: '/assets/logo-dinas/dputr.jpg' },
  { abbr: 'DISHUB', src: '/assets/logo-dinas/dishub.jpg' },
  { abbr: 'DISDUKCAPIL', src: '/assets/logo-dinas/disdukcapil.jpg' },
  { abbr: 'BPBD', src: '/assets/logo-dinas/bpbd.png' },
  { abbr: 'DLH', src: '/assets/logo-dinas/dlh.jpg' },
  { abbr: 'DISPORAPARBUD', src: '/assets/logo-dinas/disporaparbud.jpg' },
  { abbr: 'DKUPP', src: '/assets/logo-dinas/dkupp.jpg' },
  { abbr: 'DISARPUS', src: '/assets/logo-dinas/disarpus.jpg' },
];

/**
 * Bagian Editorial Spotlight (mengacu pada segmen 00:07 – 00:09.5 video referensi)
 * dengan 3 foto ikon Purwakarta (Taman Maya Datar, Jembatan Cisomang, Taman Air Mancur Sri Baduga)
 * dipadukan dengan strip logo instansi tipis & lega (seleksi terbaik dari segmen 00:11).
 */
export default function MasterEditorialSpotlight({ counts = {}, onSelectJenis, onNavigate }) {
  const [slideIdx, setSlideIdx] = useState(0);

  const slides = useMemo(
    () => [
      {
        id: 'opd',
        eyebrow: 'PERANGKAT DAERAH PURWAKARTA',
        titleMain: 'Gerbang data',
        titleMuted: 'instansi daerah.',
        badge: 'Taman Maya Datar',
        ctaLabel: `Lihat ${counts.OPD ?? 30} OPD`,
        captionTitle: `${counts.OPD ?? 30} Organisasi Perangkat Daerah Terdata`,
        captionDesc:
          'Mencakup 19 Dinas, 6 Badan, 2 Sekretariat, Inspektorat, RSUD Bayu Asih, dan Satpol PP dalam satu referensi resmi.',
        image: '/assets/spotlight/taman-maya-datar.jpg',
        imageAlt: 'Taman Maya Datar Pemerintah Kabupaten Purwakarta',
        imagePos: 'center 42%',
        tone: 'warm',
        action: () => onSelectJenis?.('OPD', true),
      },
      {
        id: 'wilayah',
        eyebrow: 'CAKUPAN WILAYAH & KESEHATAN',
        titleMain: 'Terhubung dari',
        titleMuted: 'kecamatan & puskesmas.',
        badge: 'Jembatan Cisomang',
        ctaLabel: `Lihat ${counts.Puskesmas ?? 20} Puskesmas`,
        captionTitle: `${counts.Kecamatan ?? 17} Kecamatan, ${counts.Kelurahan ?? 9} Kelurahan & ${counts.Puskesmas ?? 20} Puskesmas`,
        captionDesc:
          'Unit kewilayahan dan layanan kesehatan masyarakat Kabupaten Purwakarta tersusun rapi untuk memudahkan pencarian warga.',
        image: '/assets/spotlight/jembatan-cisomang.webp',
        imageAlt: 'Jembatan Cisomang Kabupaten Purwakarta',
        imagePos: 'center 52%',
        tone: 'sky',
        action: () => onSelectJenis?.('Puskesmas', true),
      },
      {
        id: 'desa',
        eyebrow: 'EKOSISTEM DIGITAL DESA',
        titleMain: 'Jaringan luas',
        titleMuted: 'desa Purwakarta.',
        badge: 'Sri Baduga',
        ctaLabel: 'Buka Website Desa.id',
        captionTitle: `${counts.Desa ?? 133} Desa Terintegrasi Domain Resmi`,
        captionDesc:
          'Setiap desa terhubung dengan direktori website resmi *.desa.id serta katalog layanan publik Kabupaten Purwakarta.',
        image: '/assets/spotlight/sri-baduga-hd.webp',
        imageAlt: 'Taman Air Mancur Sri Baduga Kabupaten Purwakarta',
        imagePos: 'center 38%',
        tone: 'emerald',
        action: () => onNavigate?.('desa'),
      },
    ],
    [counts.OPD, counts.Kecamatan, counts.Kelurahan, counts.Puskesmas, counts.Desa, onSelectJenis, onNavigate]
  );

  const current = slides[slideIdx] || slides[0];
  const prevSlide = () => setSlideIdx((i) => (i - 1 + slides.length) % slides.length);
  const nextSlide = () => setSlideIdx((i) => (i + 1) % slides.length);

  return (
    <section className="bento-card mspot-section" aria-label="Sorotan Data Master Purwakarta">
      {/* Header Editorial 2-Tone (Persis 00:08 video referensi) */}
      <div className="mspot-head">
        <div className="mspot-head-left">
          <span className="mspot-eyebrow">{current.eyebrow}</span>
          <h2 className="mspot-heading" key={current.id}>
            <span className="mspot-heading-dark">{current.titleMain}</span>{' '}
            <span className="mspot-heading-muted">{current.titleMuted}</span>
          </h2>
        </div>

        <span className="mspot-pill-badge" aria-hidden="true">
          {current.badge}
        </span>
      </div>

      {/* Banner Editorial Lebar Bersudut Bulat + 3 Foto Ikon Purwakarta */}
      <div className={`mspot-banner is-tone-${current.tone}`}>
        {slides.map((s, idx) => (
          <img
            key={s.id}
            src={s.image}
            alt={s.imageAlt}
            className={`mspot-banner-img ${idx === slideIdx ? 'is-current' : ''}`}
            style={{ objectPosition: s.imagePos }}
            loading={idx === 0 ? 'eager' : 'lazy'}
            decoding="async"
          />
        ))}
        <div className="mspot-banner-scrim" aria-hidden="true" />

        {/* Indikator Vertikal Kiri Atas */}
        <div className="mspot-vert-dots" role="tablist" aria-label="Pilih sorotan">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={idx === slideIdx}
              aria-label={s.captionTitle}
              className={`mspot-vdot ${idx === slideIdx ? 'is-active' : ''}`}
              onClick={() => setSlideIdx(idx)}
            />
          ))}
        </div>

        {/* Teks Sorotan Ringkas */}
        <div className="mspot-banner-copy" key={current.id}>
          <strong className="mspot-caption-title">{current.captionTitle}</strong>
          <p className="mspot-caption-desc">{current.captionDesc}</p>
        </div>

        {/* Bar Kontrol Bawah: Pil Putih Kiri + Panah Bulat Kanan */}
        <div className="mspot-banner-bar">
          <button type="button" className="mspot-watch-btn" onClick={current.action}>
            {current.ctaLabel}
          </button>

          <div className="mspot-arrows">
            <span className="mspot-counter" aria-live="polite">
              {slideIdx + 1} / {slides.length}
            </span>
            <button
              type="button"
              className="mspot-arrow-btn"
              onClick={prevSlide}
              aria-label="Sorotan sebelumnya"
              title="Sorotan sebelumnya"
            >
              ‹
            </button>
            <button
              type="button"
              className="mspot-arrow-btn"
              onClick={nextSlide}
              aria-label="Sorotan berikutnya"
              title="Sorotan berikutnya"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* Strip Minimalis Logo Instansi (Seleksi terbaik dari segmen 00:11 video) */}
      <div className="mspot-trust-block" aria-label="Instansi terdaftar di Kabupaten Purwakarta">
        <div className="mspot-trust-head">
          <span className="mspot-trust-title">
            Terdaftar resmi <strong>di Kabupaten Purwakarta.</strong>
          </span>
          <span className="mspot-trust-sub">
            Sinergi perangkat daerah &amp; unit kewilayahan dalam satu basis data terpadu
          </span>
        </div>

        <div className="mspot-trust-strip" aria-hidden="true">
          <div className="mspot-trust-track">
            {[...TRUST_LOGOS, ...TRUST_LOGOS].map((item, idx) => (
              <span key={`${item.abbr}-${idx}`} className="mspot-trust-item">
                <img src={item.src} alt="" loading="lazy" decoding="async" />
                <span>{item.abbr}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
