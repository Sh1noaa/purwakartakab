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
        badge: '@purwakarta',
        ctaLabel: `Lihat ${counts.OPD ?? 30} OPD`,
        captionTitle: '30 Organisasi Perangkat Daerah Terdata',
        captionDesc:
          'Mencakup 19 Dinas, 6 Badan, 2 Sekretariat, Inspektorat, RSUD Bayu Asih, dan Satpol PP dalam satu referensi resmi.',
        tone: 'warm',
        action: () => onSelectJenis?.('OPD', true),
      },
      {
        id: 'wilayah',
        eyebrow: 'CAKUPAN WILAYAH ADMINISTRASI',
        titleMain: 'Terhubung dari',
        titleMuted: 'kecamatan & kelurahan.',
        badge: '17 Kec · 9 Kel',
        ctaLabel: 'Lihat Kecamatan',
        captionTitle: '17 Kecamatan & 9 Kelurahan Resmi',
        captionDesc:
          'Struktur administrasi kewilayahan Kabupaten Purwakarta tersusun rapi untuk memudahkan pencarian unit layanan terdekat.',
        tone: 'sky',
        action: () => onSelectJenis?.('Kecamatan', true),
      },
      {
        id: 'desa',
        eyebrow: 'EKOSISTEM DIGITAL DESA',
        titleMain: 'Jaringan luas',
        titleMuted: 'desa Purwakarta.',
        badge: `${counts.Desa ?? 133} Desa`,
        ctaLabel: 'Buka Website Desa.id',
        captionTitle: `${counts.Desa ?? 133} Desa Terintegrasi Domain Resmi`,
        captionDesc:
          'Setiap desa terhubung dengan direktori website resmi *.desa.id serta katalog layanan publik Kabupaten Purwakarta.',
        tone: 'emerald',
        action: () => onNavigate?.('desa'),
      },
    ],
    [counts.OPD, counts.Desa, onSelectJenis, onNavigate]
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

      {/* Banner Editorial Lebar Bersudut Bulat + Kontrol Minimalis (Persis 00:08.5) */}
      <div className={`mspot-banner is-tone-${current.tone}`}>
        <img
          src="/assets/sri-baduga.webp"
          alt="Ikon Taman Air Mancur Sri Baduga Kabupaten Purwakarta"
          className="mspot-banner-img"
          loading="lazy"
          decoding="async"
        />
        <div className="mspot-banner-scrim" aria-hidden="true" />

        {/* Indikator Vertikal Kiri Atas (seperti kapsul vertikal di 00:08.5 video) */}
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
            <button
              type="button"
              className="mspot-arrow-btn"
              onClick={prevSlide}
              aria-label="Sorotan sebelumnya"
            >
              ‹
            </button>
            <button
              type="button"
              className="mspot-arrow-btn"
              onClick={nextSlide}
              aria-label="Sorotan berikutnya"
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
