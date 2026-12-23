import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { getMasterSummary, getMasterList } from '../services/api.js';
import MasterScrollStage from '../components/MasterScrollStage.jsx';
import MasterEditorialSpotlight from '../components/MasterEditorialSpotlight.jsx';
import DataTableCard from '../components/DataTableCard.jsx';
import CopyButton from '../components/CopyButton.jsx';
import ClosingLogoMarquee from '../components/ClosingLogoMarquee.jsx';
import FloatingResetButton from '../components/FloatingResetButton.jsx';
import { getOpdLogo, getPuskesmasLogo, DEFAULT_DINAS_LOGO, DEFAULT_PUSKESMAS_LOGO } from '../utils/opdLogos.js';
import { toSafeExternalUrl } from '../utils/format.js';
import { useResponsiveLimit } from '../utils/useResponsiveLimit.js';

const JENIS_TABS = [
  { id: 'all', label: 'Semua' },
  { id: 'OPD', label: 'OPD' },
  { id: 'Kecamatan', label: 'Kecamatan' },
  { id: 'Kelurahan', label: 'Kelurahan' },
  { id: 'Desa', label: 'Desa' },
  { id: 'Puskesmas', label: 'Puskesmas' },
];

const JENIS_BADGE_TONE = {
  OPD: 'is-blue',
  Kecamatan: 'is-cyan',
  Kelurahan: 'is-amber',
  Desa: 'is-green',
  Puskesmas: 'is-violet',
};

// 17 palet warna berbeda & kontras tajam untuk tiap Kecamatan (pada daftar Desa)
const KEC_COLOR_MAP = {
  'babakancikao': { bg: '#dbeafe', fg: '#1e40af', border: '#93c5fd' },
  'babakan cikao': { bg: '#dbeafe', fg: '#1e40af', border: '#93c5fd' },
  'bojong': { bg: '#dcfce7', fg: '#166534', border: '#86efac' },
  'bungursari': { bg: '#fef3c7', fg: '#92400e', border: '#fcd34d' },
  'campaka': { bg: '#fce7f3', fg: '#9d174d', border: '#f9a8d4' },
  'cibatu': { bg: '#e0e7ff', fg: '#3730a3', border: '#a5b4fc' },
  'darangdan': { bg: '#ffedd5', fg: '#9a3412', border: '#fdba74' },
  'jatiluhur': { bg: '#cffafe', fg: '#155e75', border: '#67e8f9' },
  'kiarapedes': { bg: '#ecfccb', fg: '#3f6212', border: '#bef264' },
  'maniis': { bg: '#f3e8ff', fg: '#6b21a8', border: '#d8b4fe' },
  'pasawahan': { bg: '#ffe4e6', fg: '#9f1239', border: '#fda4af' },
  'plered': { bg: '#ccfbf1', fg: '#115e59', border: '#5eead4' },
  'pondoksalam': { bg: '#fef9c3', fg: '#854d0e', border: '#fde047' },
  'purwakarta': { bg: '#e0f2fe', fg: '#075985', border: '#7dd3fc' },
  'sukasari': { bg: '#d1fae5', fg: '#065f46', border: '#6ee7b7' },
  'sukatani': { bg: '#fae8ff', fg: '#86198f', border: '#f0abfc' },
  'tegalwaru': { bg: '#fee2e2', fg: '#991b1b', border: '#fca5a5' },
  'wanayasa': { bg: '#ede9fe', fg: '#5b21b6', border: '#c4b5fd' },
};

const KEC_FALLBACK_COLORS = Object.values(KEC_COLOR_MAP);

function getKecColorStyle(label = '') {
  const clean = String(label || '')
    .toLowerCase()
    .replace(/^kec\.?\s*/i, '')
    .trim();
  if (KEC_COLOR_MAP[clean]) return KEC_COLOR_MAP[clean];
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return KEC_FALLBACK_COLORS[hash % KEC_FALLBACK_COLORS.length];
}

function getSubJenisMeta(subJenis = '', jenis = '') {
  const key = String(subJenis || jenis || '').trim().toLowerCase();
  if (key.startsWith('kec.')) {
    const c = getKecColorStyle(key);
    return {
      tone: 'is-desa-kec',
      icon: 'pin',
      style: { backgroundColor: c.bg, color: c.fg, borderColor: c.border },
    };
  }
  if (key === 'dinas') return { tone: 'is-dinas', icon: 'building' };
  if (key === 'badan') return { tone: 'is-badan', icon: 'layers' };
  if (key === 'sekretariat') return { tone: 'is-sekretariat', icon: 'briefcase' };
  if (key === 'inspektorat') return { tone: 'is-inspektorat', icon: 'shield' };
  if (key === 'rsud') return { tone: 'is-rsud', icon: 'cross' };
  if (key.includes('satpol')) return { tone: 'is-satpol', icon: 'shield' };
  if (key === 'kecamatan') return { tone: 'is-kecamatan', icon: 'pin' };
  if (key === 'kelurahan') return { tone: 'is-kelurahan', icon: 'home' };
  if (key === 'puskesmas') return { tone: 'is-puskesmas', icon: 'cross' };
  return { tone: 'is-dinas', icon: 'building' };
}

function SubJenisIcon({ type }) {
  if (type === 'pin') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
        <path d="M12 21s-6-4.8-6-10a6 6 0 1 1 12 0c0 5.2-6 10-6 10Z" />
        <circle cx="12" cy="11" r="2.2" />
      </svg>
    );
  }
  if (type === 'cross') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path d="M12 5v14M5 12h14" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'shield') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === 'layers') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path d="m12 4 8 4.5-8 4.5-8-4.5L12 4Z" strokeLinejoin="round" />
        <path d="m4 13.5 8 4.5 8-4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (type === 'briefcase') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <rect x="3" y="7" width="18" height="13" rx="2.5" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </svg>
    );
  }
  if (type === 'home') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9Z" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M3 20h18M5 20V8l7-4 7 4v12" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 20v-4.5h5V20" strokeLinejoin="round" />
    </svg>
  );
}

const OTHER_PAGES = [
  {
    id: 'subdomain',
    tone: 'blue',
    kickerLine: 'Jelajahi data',
    title: 'Subdomain',
    desc: 'Alamat website resmi instansi & subdomain perangkat daerah beserta kontak PIC.',
    cta: 'Buka Subdomain',
    photo: '/assets/spotlight/taman-maya-datar.jpg',
    cardLabel: 'purwakartakab.go.id',
    cardSub: 'Website & Layanan OPD',
  },
  {
    id: 'katalog',
    tone: 'violet',
    kickerLine: 'Temukan layanan',
    title: 'Aplikasi',
    desc: 'Katalog aplikasi layanan publik dan administrasi pemerintahan per instansi.',
    cta: 'Buka Katalog',
    photo: '/assets/spotlight/jembatan-cisomang.webp',
    cardLabel: 'Layanan Publik',
    cardSub: 'Portal & Sistem Digital',
  },
  {
    id: 'desa',
    tone: 'green',
    kickerLine: 'Akses portal',
    title: 'Desa.id',
    desc: 'Direktori website resmi desa (*.desa.id) tersebar di 17 kecamatan Purwakarta.',
    cta: 'Buka Desa.id',
    photo: '/assets/spotlight/sri-baduga-hd.webp',
    cardLabel: '*.desa.id',
    cardSub: '17 Kecamatan Purwakarta',
  },
];

function DirCardArtwork({ item }) {
  return (
    <div className={`mhub-art is-tone-${item.tone}`} aria-hidden="true">
      {/* Mini foto lokal Purwakarta di kiri belakang */}
      <div className="mhub-art-photo">
        <img src={item.photo} alt="" loading="lazy" decoding="async" />
      </div>

      {/* Mini kartu pratinjau data di kanan depan */}
      <div className="mhub-art-mini-card">
        <span className="mhub-art-mini-bar" />
        <strong className="mhub-art-mini-title">{item.cardLabel}</strong>
        <span className="mhub-art-mini-sub">{item.cardSub}</span>
      </div>

      {/* Ikon aksen bulat melayang sesuai tema panel */}
      <span className="mhub-art-badge-icon">
        {item.tone === 'blue' && (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
          </svg>
        )}
        {item.tone === 'violet' && (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
        )}
        {item.tone === 'green' && (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" strokeLinejoin="round" />
          </svg>
        )}
      </span>
    </div>
  );
}

export default function DataMasterPage({
  searchQuery,
  rawSearchQuery,
  onSearchChange,
  onSearchSubmit,
  onClearSearch,
  resetSignal,
  onRequestReset,
  onNavigate,
}) {
  const folderRef = useRef(null);
  const tableRef = useRef(null);

  const [jenisFilter, setJenisFilter] = useState(() => {
    if (typeof window === 'undefined') return 'all';
    const v = new URLSearchParams(window.location.search).get('jenis');
    return JENIS_TABS.some((t) => t.id === v) ? v : 'all';
  });
  const [subJenisFilter, setSubJenisFilter] = useState(() => {
    if (typeof window === 'undefined') return 'all';
    return new URLSearchParams(window.location.search).get('sub') || 'all';
  });

  // Sinkronkan filter kategori (?jenis=&sub=) ke URL agar tidak hilang saat refresh/share
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (jenisFilter && jenisFilter !== 'all') url.searchParams.set('jenis', jenisFilter);
      else url.searchParams.delete('jenis');
      if (jenisFilter === 'OPD' && subJenisFilter && subJenisFilter !== 'all') {
        url.searchParams.set('sub', subJenisFilter);
      } else {
        url.searchParams.delete('sub');
      }
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore
    }
  }, [jenisFilter, subJenisFilter]);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterMenuRef = useRef(null);
  const [page, setPage] = useState(1);
  const tableLimit = useResponsiveLimit(20, 6);

  const [summary, setSummary] = useState({
    counts: { OPD: 0, Kecamatan: 0, Kelurahan: 0, Desa: 0, Puskesmas: 0 },
    totalMasterCore: 0,
    totalAll: 0,
    opdBreakdown: [],
    loading: true,
  });

  const [tableData, setTableData] = useState({
    rows: [],
    total: 0,
    from: 0,
    to: 0,
    loading: true,
  });
  const [error, setError] = useState('');

  // Latar belakang putih polos khusus Data Master agar landing utama menyatu tanpa border
  useEffect(() => {
    document.body.classList.add('is-master-page');
    return () => {
      document.body.classList.remove('is-master-page');
    };
  }, []);

  useEffect(() => {
    if (resetSignal === 0) return;
    setJenisFilter('all');
    setSubJenisFilter('all');
    setPage(1);
  }, [resetSignal]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, tableLimit]);

  // Tutup dropdown filter saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!filterOpen) return undefined;
    const onPointerDown = (e) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setFilterOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [filterOpen]);

  // Ambil ringkasan jumlah kategori (OPD, Kecamatan, Kelurahan, Desa, Puskesmas)
  useEffect(() => {
    const controller = new AbortController();
    getMasterSummary({ search: searchQuery }, controller.signal)
      .then((res) => {
        setSummary({
          counts: res.counts || { OPD: 0, Kecamatan: 0, Kelurahan: 0, Desa: 0, Puskesmas: 0 },
          totalMasterCore: Number(res.totalMasterCore || 0),
          totalAll: Number(res.totalAll || 0),
          opdBreakdown: res.opdBreakdown || [],
          loading: false,
        });
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setSummary((prev) => ({ ...prev, loading: false }));
          setError(`Gagal memuat ringkasan Data Master: ${err.message}`);
        }
      });
    return () => controller.abort();
  }, [searchQuery]);

  // Ambil daftar baris Data Master (hanya nama dan jenis instansi/wilayah)
  useEffect(() => {
    const controller = new AbortController();
    setTableData((prev) => ({ ...prev, loading: true }));
    getMasterList(
      {
        jenis: jenisFilter,
        subJenis: jenisFilter === 'OPD' ? subJenisFilter : 'all',
        search: searchQuery,
        page,
        limit: tableLimit,
      },
      controller.signal
    )
      .then((res) => setTableData({ ...res, loading: false }))
      .catch(() => {
        if (!controller.signal.aborted) {
          setTableData((prev) => ({ ...prev, loading: false }));
        }
      });
    return () => controller.abort();
  }, [jenisFilter, subJenisFilter, searchQuery, page, tableLimit]);

  const scrollToTableSmooth = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = tableRef.current;
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      });
    });
  }, []);

  const handleSelectJenis = useCallback(
    (nextJenis, shouldScroll = false) => {
      setJenisFilter(nextJenis);
      setSubJenisFilter('all');
      setPage(1);
      setFilterOpen(false);
      const rectTop = tableRef.current?.getBoundingClientRect().top ?? 0;
      if (shouldScroll || (nextJenis !== 'all' && rectTop > 220)) {
        scrollToTableSmooth();
      }
    },
    [scrollToTableSmooth]
  );

  const isFiltered = jenisFilter !== 'all' || subJenisFilter !== 'all' || Boolean(searchQuery);

  const columns = useMemo(
    () => [
      {
        key: 'namaInstansi',
        label: 'Nama Instansi / Perangkat Daerah',
        width: 'minmax(0, 1.75fr)',
        render: (row) => {
          const logoSrc =
            row.jenis === 'Puskesmas'
              ? getPuskesmasLogo(row.namaInstansi, row.domain)
              : row.jenis === 'OPD' || row.jenis === 'Kecamatan'
              ? getOpdLogo(row.singkatan, row.namaInstansi)
              : DEFAULT_DINAS_LOGO;
          const fallbackLogo = row.jenis === 'Puskesmas' ? DEFAULT_PUSKESMAS_LOGO : DEFAULT_DINAS_LOGO;
          const domainVal = row.domain || row.domainDesa || '';
          const safeHref = domainVal ? toSafeExternalUrl(domainVal) : null;
          return (
            <div className="flist-brand-cell">
              <span className="flist-brand-icon" aria-hidden="true">
                <img
                  src={logoSrc}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith(fallbackLogo)) {
                      e.currentTarget.src = fallbackLogo;
                    }
                  }}
                />
              </span>
              <div className="flist-brand-copy">
                <span className="flist-opd-main" title={row.namaInstansi}>
                  {row.namaInstansi}
                </span>
                {safeHref ? (
                  <a
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flist-sub-line master-domain-link"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {domainVal} ↗
                  </a>
                ) : (
                  <span className="flist-sub-line">
                    {row.singkatan || `No. ${row.urutan}`}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: 'jenis',
        label: 'Jenis',
        width: 'minmax(0, 0.55fr)',
        render: (row) => (
          <span className={`master-jenis-pill ${JENIS_BADGE_TONE[row.jenis] || 'is-blue'}`}>
            {row.jenis}
          </span>
        ),
      },
      {
        key: 'subJenis',
        label: 'Kategori Unit',
        width: 'minmax(0, 0.72fr)',
        render: (row) => {
          const label = row.subJenis || row.jenis;
          const meta = getSubJenisMeta(label, row.jenis);
          return (
            <span className={`master-sub-marker ${meta.tone}`} style={meta.style}>
              <SubJenisIcon type={meta.icon} />
              <span>{label}</span>
            </span>
          );
        },
      },
      {
        key: 'aksi',
        label: 'Aksi',
        width: 'auto',
        align: 'right',
        render: (row) => {
          const domainVal = row.domain || row.domainDesa || '';
          const safeHref = domainVal ? toSafeExternalUrl(domainVal) : null;
          if (safeHref) {
            return (
              <div className="master-row-actions">
                <CopyButton text={domainVal} label={`Salin ${domainVal}`} className="flist-copy-square" />
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="master-action-btn is-open"
                >
                  Buka Web ↗
                </a>
              </div>
            );
          }
          if (row.jenis === 'OPD') {
            return (
              <div className="master-row-actions">
                <button
                  type="button"
                  className="master-action-btn"
                  onClick={() => onNavigate?.('subdomain', { search: row.singkatan || row.namaInstansi })}
                  title={`Cari subdomain resmi milik ${row.namaInstansi}`}
                >
                  Subdomain →
                </button>
              </div>
            );
          }
          if (row.jenis === 'Kecamatan') {
            const kecQuery = String(row.namaInstansi || '').replace(/^Kecamatan\s+/i, '').trim();
            return (
              <div className="master-row-actions">
                <button
                  type="button"
                  className="master-action-btn"
                  onClick={() => onNavigate?.('desa', { search: kecQuery })}
                  title={`Lihat website desa di ${row.namaInstansi}`}
                >
                  Desa.id →
                </button>
              </div>
            );
          }
          return <span className="flist-sub-line">—</span>;
        },
      },
    ],
    [onNavigate]
  );

  const activeCountLabel = useMemo(() => {
    if (jenisFilter === 'all') return `Semua (${summary.totalMasterCore})`;
    if (jenisFilter === 'OPD' && subJenisFilter !== 'all') {
      const found = summary.opdBreakdown.find((b) => b.subJenis === subJenisFilter);
      return `OPD · ${subJenisFilter} (${found?.count ?? 0})`;
    }
    const c = summary.counts[jenisFilter] ?? 0;
    return `${jenisFilter} (${c})`;
  }, [jenisFilter, subJenisFilter, summary]);

  return (
    <div className="page-stack page-theme-amber">
      {/* PANGGUNG UTAMA BERANIMASI (00:00-00:06.5): Intro Kartu OPD Mekar -> Masuk Folder OPD */}
      <MasterScrollStage
        counts={summary.counts}
        activeJenis={jenisFilter}
        loading={summary.loading}
        searchQuery={rawSearchQuery ?? searchQuery}
        searchResultCount={tableData.total}
        searchLoading={tableData.loading}
        onSearchChange={onSearchChange}
        onSearchSubmit={onSearchSubmit}
        onSelectJenis={(next) => handleSelectJenis(next, next !== 'all')}
        onScrollToTable={scrollToTableSmooth}
        foldersAnchorRef={folderRef}
      />

      {error && (
        <div className="alert-banner" role="alert">
          {error}
        </div>
      )}

      {/* SOROTAN GERBANG DATA (Kiri: Teks Tema, Kanan: Tumpukan Kartu Smooth Video Referensi) */}
      <MasterEditorialSpotlight
        counts={summary.counts}
        opdBreakdown={summary.opdBreakdown}
        onSelectJenis={handleSelectJenis}
        onNavigate={onNavigate}
      />

      {/* DAFTAR NAMA & JENIS DATA MASTER (Gaya Kartu Baris Mengambang) */}
      <section ref={tableRef} style={{ scrollMarginTop: '96px' }} aria-label="Daftar data master instansi dan wilayah">
        <article className="bento-card table-card">
          <div className="flist-section-head">
            <h2 className="flist-section-title">Daftar Data Master Instansi</h2>
            <p className="flist-section-hint">
              Menampilkan daftar resmi <strong>nama perangkat daerah dan jenisnya</strong> di Kabupaten Purwakarta ({activeCountLabel})
            </p>

            {/* Satu Tombol Filter Besar dengan Panel Pilihan Keluar Smooth ke Bawah */}
            <div ref={filterMenuRef} className={`mfilter-wrap ${filterOpen ? 'is-open' : ''}`}>
              <button
                type="button"
                className={`mfilter-trigger ${isFiltered ? 'has-filter' : ''}`}
                aria-expanded={filterOpen}
                aria-haspopup="listbox"
                onClick={() => setFilterOpen((v) => !v)}
              >
                <span className="mfilter-trigger-left">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                    <path d="M3 6h18M6 12h12M10 18h4" strokeLinecap="round" />
                  </svg>
                  <span className="mfilter-trigger-label">
                    Filter Kategori: <strong>{activeCountLabel}</strong>
                  </span>
                </span>
                <svg
                  className="mfilter-chevron"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <div className="mfilter-dropdown" role="region" aria-label="Pilihan kategori data master">
                <div className="mfilter-dropdown-inner">
                  <div className="mfilter-group-title">Pilih Jenis Data Master</div>
                  <div className="mfilter-options-grid" role="listbox" aria-label="Jenis data master">
                    {JENIS_TABS.map((tab) => {
                      const cnt = tab.id === 'all' ? summary.totalMasterCore : summary.counts[tab.id] ?? 0;
                      const selected = jenisFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          className={`mfilter-option ${selected ? 'is-selected' : ''}`}
                          onClick={() => handleSelectJenis(tab.id, false)}
                        >
                          <span className="mfilter-option-name">{tab.label}</span>
                          <span className="mfilter-option-count">{cnt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Sub-Kategori OPD tampil langsung di bawah tombol filter saat OPD dipilih (tidak tersembunyi/lompat kamera) */}
            {jenisFilter === 'OPD' && summary.opdBreakdown.length > 0 && (
              <div className="mfilter-inline-sub" role="group" aria-label="Saring sub-kategori OPD">
                <button
                  type="button"
                  className={`mfilter-sub-btn ${subJenisFilter === 'all' ? 'is-selected' : ''}`}
                  onClick={() => {
                    setSubJenisFilter('all');
                    setPage(1);
                  }}
                >
                  Semua OPD ({summary.counts.OPD})
                </button>
                {summary.opdBreakdown.map((item) => (
                  <button
                    key={item.subJenis}
                    type="button"
                    className={`mfilter-sub-btn ${subJenisFilter === item.subJenis ? 'is-selected' : ''}`}
                    onClick={() => {
                      setSubJenisFilter(item.subJenis);
                      setPage(1);
                    }}
                  >
                    {item.subJenis} ({item.count})
                  </button>
                ))}
              </div>
            )}

            {/* Bar Status Filter Aktif di dalam header tabel agar tidak menggeser kamera ke bawah saat klik filter */}
            {isFiltered && (
              <div className="active-filter-bar is-inline-table" role="status">
                <div className="active-filter-left">
                  <span className="active-filter-label">Filter aktif:</span>
                  {jenisFilter !== 'all' && (
                    <span className="filter-chip">
                      Jenis: {jenisFilter}
                      <button type="button" onClick={() => handleSelectJenis('all')} aria-label="Hapus filter jenis">
                        ×
                      </button>
                    </span>
                  )}
                  {jenisFilter === 'OPD' && subJenisFilter !== 'all' && (
                    <span className="filter-chip">
                      Kategori: {subJenisFilter}
                      <button type="button" onClick={() => { setSubJenisFilter('all'); setPage(1); }} aria-label="Hapus filter kategori">
                        ×
                      </button>
                    </span>
                  )}
                  {searchQuery && (
                    <span className="filter-chip">
                      Kata kunci: “{searchQuery}”
                      <button type="button" onClick={onClearSearch} aria-label="Hapus kata kunci">
                        ×
                      </button>
                    </span>
                  )}
                </div>
                <button type="button" className="filter-reset-btn" onClick={onRequestReset}>
                  Reset Filter
                </button>
              </div>
            )}
          </div>

          <DataTableCard
            columns={columns}
            rows={tableData.rows}
            total={tableData.total}
            page={page}
            limit={tableLimit}
            from={tableData.from}
            to={tableData.to}
            loading={tableData.loading}
            twoColumn={true}
            onPageChange={(p) => setPage(p)}
            emptyTitle="Tidak ada data master yang cocok"
            emptyDescription="Coba ubah filter jenis atau hapus kata kunci pencarian."
            onResetFilter={isFiltered ? onRequestReset : undefined}
          />
        </article>
      </section>

      {/* JELAJAHI HALAMAN LAINNYA (Kartu Putih Netral Bersih ala Referensi + Tombol Berwarna Sesuai Tema) */}
      <section className="master-pages-hub" aria-label="Halaman direktori lainnya">
        <div className="master-hub-head">
          <h2 className="master-hub-heading">Halaman Direktori Lainnya</h2>
          <p className="master-hub-sub">
            Lanjutkan penelusuran ke website resmi instansi, katalog aplikasi publik, dan portal website desa Purwakarta
          </p>
        </div>

        <div className="master-hub-grid">
          {OTHER_PAGES.map((item) => (
            <article key={item.id} className="master-hub-card">
              <div className="master-hub-card-head">
                <span className="master-hub-kicker">{item.kickerLine}</span>
                <strong className="master-hub-title">{item.title}</strong>
              </div>

              <DirCardArtwork item={item} />

              <p className="master-hub-desc">{item.desc}</p>

              <button
                type="button"
                className={`master-hub-cta is-tone-${item.tone}`}
                onClick={() => onNavigate?.(item.id)}
              >
                <span>{item.cta}</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </article>
          ))}
        </div>
      </section>

      <ClosingLogoMarquee activePage="master" onNavigate={onNavigate} />

      <FloatingResetButton
        visible={isFiltered}
        theme="amber"
        label={jenisFilter !== 'all' ? jenisFilter : 'Tampilkan semua data'}
        onReset={onRequestReset}
      />
    </div>
  );
}
