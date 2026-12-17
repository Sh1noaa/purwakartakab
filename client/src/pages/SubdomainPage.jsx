import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import MultiFilterPopover from '../components/MultiFilterPopover.jsx';
import CappedBarChart from '../components/CappedBarChart.jsx';
import DataTableCard from '../components/DataTableCard.jsx';
import CopyButton from '../components/CopyButton.jsx';
import InfoTip from '../components/InfoTip.jsx';
import PurwakartaHero from '../components/PurwakartaHero.jsx';
import InfoSingkatShowcase from '../components/InfoSingkatShowcase.jsx';
import TestimonialSliderCard from '../components/TestimonialSliderCard.jsx';
import ClosingLogoMarquee from '../components/ClosingLogoMarquee.jsx';
import FloatingResetButton from '../components/FloatingResetButton.jsx';
import { InlineWebsiteDetail, InlineOpdProfileCard } from '../components/InlineDetailPanel.jsx';
import { getOpdLogo, DEFAULT_DINAS_LOGO } from '../utils/opdLogos.js';
import {
  getSubdomainFilters,
  getSubdomainSummary,
  getSubdomainList,
} from '../services/api.js';
import {
  formatNumber,
  formatPercent,
  toReadableName,
  getInitials,
  getAvatarTone,
} from '../utils/format.js';

const TYPE_OPTIONS = [
  { id: 'all', label: 'Semua' },
  { id: 'domain', label: 'Website Utama' },
  { id: 'subdomain', label: 'Aplikasi' },
];

const PUBLIC_NEED_TOPICS = [
  { id: 'pajak', label: 'Pajak & Retribusi', singkatan: 'BAPENDA' },
  { id: 'pendidikan', label: 'Pendidikan / Sekolah', singkatan: 'DISDIK' },
  { id: 'kependudukan', label: 'Kependudukan / KTP', singkatan: 'DISDUKCAPIL' },
  { id: 'kesehatan', label: 'Kesehatan', singkatan: 'DINKES' },
  { id: 'kerja', label: 'Lowongan & Tenaga Kerja', singkatan: 'DISNAKERTRANS' },
  { id: 'sosial', label: 'Layanan Sosial', singkatan: 'DINSOS P3A' },
  { id: 'wisata', label: 'Pariwisata & Pemuda', singkatan: 'DISPORAPARBUD' },
];

export default function SubdomainPage({ searchQuery, onClearSearch, resetSignal, onRequestReset, onNavigate }) {
  const tableRef = useRef(null);
  const focusSectionRef = useRef(null);
  const directoryRef = useRef(null);

  const [filterItems, setFilterItems] = useState([]);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const [typeFilter, setTypeFilter] = useState('all');
  const [chartMetric, setChartMetric] = useState('all');
  const [insightDismissed, setInsightDismissed] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [hideOpdDetail, setHideOpdDetail] = useState(false);

  const [kpi, setKpi] = useState({
    totalOpd: 0,
    totalRows: 0,
    totalKeseluruhan: 0,
    totalDomain: 0,
    totalSubdomain: 0,
  });
  const [tabCounts, setTabCounts] = useState({ all: 0, domain: 0, subdomain: 0 });
  const [chartRows, setChartRows] = useState([]);
  const [error, setError] = useState('');

  const [page, setPage] = useState(1);
  const [tableData, setTableData] = useState({ rows: [], total: 0, from: 0, to: 0, loading: true });

  useEffect(() => {
    const controller = new AbortController();
    getSubdomainFilters(controller.signal)
      .then((res) => {
        const items = (res.items || []).map((o) => ({
          key: o.id,
          label: o.namaOpd,
          singkatan: o.singkatan,
          kategori: o.kategori,
          mainDomain: o.mainDomain,
          alamatKantor: o.alamatKantor,
          picNama: o.picNama,
          picJabatan: o.picJabatan,
          picKontak: o.picKontak,
          picEmail: o.picEmail,
          picSource: o.picSource,
          totalWebsite: Number(o.totalWebsite || 0),
          totalAplikasi: Number(o.totalAplikasi || 0),
          count: Number(o.totalItem || 0),
        }));
        setFilterItems(items);
        setSelectedIds(items.map((i) => i.key));
        setFiltersLoaded(true);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(`Gagal memuat daftar dinas/instansi: ${err.message}`);
          setFiltersLoaded(true);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (resetSignal === 0 || !filtersLoaded) return;
    setSelectedIds(filterItems.map((i) => i.key));
    setTypeFilter('all');
    setChartMetric('all');
    setInsightDismissed(false);
    setExpandedRowId(null);
    setHideOpdDetail(false);
    setPage(1);
  }, [resetSignal, filtersLoaded, filterItems]);

  useEffect(() => {
    setPage(1);
    setExpandedRowId(null);
  }, [searchQuery]);

  // Summary (KPI + Diagram + Urutan) selalu tersinkron penuh dengan SEMUA filter (type, OPD, search)
  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    getSubdomainSummary(
      {
        selectedIds,
        allCount: filterItems.length,
        type: typeFilter,
        search: searchQuery,
      },
      controller.signal
    )
      .then((res) => {
        if (res.kpi) setKpi(res.kpi);
        if (res.tabCounts) setTabCounts(res.tabCounts);
        setChartRows(res.chart || []);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(`Gagal memuat ringkasan data: ${err.message}`);
      });
    return () => controller.abort();
  }, [filtersLoaded, selectedIds, filterItems.length, typeFilter, searchQuery]);

  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    setTableData((prev) => ({ ...prev, loading: true }));
    getSubdomainList(
      {
        type: typeFilter,
        selectedIds,
        allCount: filterItems.length,
        search: searchQuery,
        page,
        limit: 25,
      },
      controller.signal
    )
      .then((res) => setTableData({ ...res, loading: false }))
      .catch(() => {
        if (!controller.signal.aborted) setTableData((prev) => ({ ...prev, loading: false }));
      });
    return () => controller.abort();
  }, [filtersLoaded, typeFilter, selectedIds, filterItems.length, searchQuery, page]);

  const handleSelectedChange = useCallback((nextIds) => {
    setSelectedIds(nextIds);
    setHideOpdDetail(false);
    setExpandedRowId(null);
    setPage(1);
  }, []);

  const handleTypeChange = useCallback((nextType) => {
    setTypeFilter(nextType);
    if (nextType === 'domain' || nextType === 'all') setChartMetric('all');
    else if (nextType === 'subdomain') setChartMetric('subdomain');
    setExpandedRowId(null);
    setPage(1);
  }, []);

  const singleSelectedId = selectedIds.length === 1 ? selectedIds[0] : null;
  const singleOpdItem = useMemo(
    () => (singleSelectedId ? filterItems.find((i) => i.key === singleSelectedId) : null),
    [singleSelectedId, filterItems]
  );

  const scrollToFocusSection = useCallback(() => {
    setTimeout(() => {
      focusSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  const handleToggleSingleOpd = useCallback(
    (opdId) => {
      if (singleSelectedId === opdId) {
        setSelectedIds(filterItems.map((i) => i.key));
      } else {
        setSelectedIds([opdId]);
        setTypeFilter('all');
        setHideOpdDetail(false);
        scrollToFocusSection();
      }
      setExpandedRowId(null);
      setPage(1);
    },
    [singleSelectedId, filterItems, scrollToFocusSection]
  );

  const handleSelectTop3 = useCallback(() => {
    if (chartRows.length === 0) return;
    setSelectedIds(chartRows.slice(0, 3).map((r) => r.opdId));
    setExpandedRowId(null);
    setPage(1);
  }, [chartRows]);

  const handleSelectSingkatan = useCallback(
    (singkatan) => {
      const target = filterItems.find(
        (i) => String(i.singkatan || '').toUpperCase() === String(singkatan || '').toUpperCase()
      );
      if (!target) return;
      setSelectedIds([target.key]);
      setTypeFilter('all');
      setHideOpdDetail(false);
      setExpandedRowId(null);
      setPage(1);
      scrollToFocusSection();
    },
    [filterItems, scrollToFocusSection]
  );

  const handleRowClick = useCallback((row) => {
    setExpandedRowId((prev) => (prev === row.id ? null : row.id));
  }, []);

  const handleSelectNeedTopic = useCallback(
    (topic) => {
      const target = filterItems.find(
        (i) => String(i.singkatan || '').toUpperCase() === topic.singkatan.toUpperCase()
      );
      if (!target) return;
      if (singleSelectedId === target.key) {
        setSelectedIds(filterItems.map((i) => i.key));
      } else {
        setSelectedIds([target.key]);
        setTypeFilter('all');
        setHideOpdDetail(false);
        scrollToFocusSection();
      }
      setExpandedRowId(null);
      setPage(1);
    },
    [filterItems, singleSelectedId, scrollToFocusSection]
  );

  const effectiveMetric =
    typeFilter === 'domain' ? 'domain' : typeFilter === 'subdomain' ? 'subdomain' : chartMetric;

  const fallbackAllForWebsiteOnly =
    typeFilter === 'all' &&
    effectiveMetric === 'subdomain' &&
    chartRows.length > 0 &&
    chartRows.every((r) => Number(r.totalSubdomain || 0) === 0);

  const barData = useMemo(() => {
    return chartRows
      .map((r) => {
        const value =
          effectiveMetric === 'domain'
            ? r.totalDomain
            : effectiveMetric === 'all' || fallbackAllForWebsiteOnly
            ? r.totalAll
            : r.totalSubdomain;
        const rawShort = r.singkatan
          ? r.singkatan.replace(/^KEC\.\s*/i, '')
          : toReadableName(r.namaOpd).split(' ')[0];
        const short = rawShort.length > 13 ? `${rawShort.slice(0, 12)}…` : rawShort;
        return {
          key: r.opdId,
          label: short,
          fullLabel: toReadableName(r.namaOpd),
          value,
          valueLabel: `${value}`,
          subtext:
            typeFilter === 'domain'
              ? `${r.totalDomain} website utama`
              : typeFilter === 'subdomain'
              ? `${r.totalSubdomain} aplikasi`
              : `${r.totalDomain} website utama, ${r.totalSubdomain} aplikasi`,
        };
      })
      .filter((item) => Number(item.value || 0) > 0)
      .sort((a, b) => b.value - a.value || a.fullLabel.localeCompare(b.fullLabel));
  }, [chartRows, effectiveMetric, fallbackAllForWebsiteOnly, typeFilter]);

  const topOpd = chartRows[0] || null;
  const maxRanked = chartRows.reduce((m, r) => Math.max(m, r.totalAll || 0), 1);
  const totalCombined = kpi.totalRows || kpi.totalDomain + kpi.totalSubdomain;

  const hasOpdFilter = filterItems.length > 0 && selectedIds.length < filterItems.length;
  const isFiltered = hasOpdFilter || typeFilter !== 'all' || Boolean(searchQuery);

  const chartHeading =
    typeFilter === 'domain'
      ? 'Sebaran Website Utama per Instansi'
      : typeFilter === 'subdomain'
      ? 'Sebaran Subdomain Aplikasi per Instansi'
      : 'Sebaran Alamat Web per Instansi';

  const columns = useMemo(
    () => [
      {
        key: 'domainName',
        label: 'Website / Layanan',
        width: 'minmax(0, 1.45fr)',
        render: (row) => {
          const logoSrc = getOpdLogo(row.singkatan, row.namaOpd);
          return (
            <div className="flist-brand-cell">
              <span className="flist-brand-icon" aria-hidden="true">
                <img
                  src={logoSrc}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith('purwakarta.png')) {
                      e.currentTarget.src = DEFAULT_DINAS_LOGO;
                    }
                  }}
                />
              </span>
              <div className="flist-brand-copy">
                <button
                  type="button"
                  className="flist-primary-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRowClick(row);
                  }}
                  title="Klik untuk melihat info lengkap website & PIC"
                >
                  {row.domainName}
                </button>
                {row.namaLayanan && row.namaLayanan !== row.domainName && (
                  <span className="flist-sub-line" title={row.namaLayanan}>
                    {row.namaLayanan}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        key: 'namaOpd',
        label: 'Instansi',
        width: 'minmax(0, 1.05fr)',
        render: (row) => (
          <div className="flist-opd-cell">
            <strong className="flist-opd-main" title={toReadableName(row.namaOpd)}>
              {row.singkatan || toReadableName(row.namaOpd)}
            </strong>
            <span className="flist-sub-line" title={toReadableName(row.namaOpd)}>
              {toReadableName(row.namaOpd)}
            </span>
          </div>
        ),
      },
      {
        key: 'keterangan',
        label: 'Jenis & PIC',
        width: 'minmax(0, 0.95fr)',
        render: (row) => {
          const isWeb = row.keterangan === 'WEBSITE';
          return (
            <div className="flist-type-cell">
              <span className={`flist-type-icon ${isWeb ? 'is-web' : 'is-app'}`} aria-hidden="true">
                {isWeb ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <div className="flist-type-copy">
                <strong className="flist-type-title">{isWeb ? 'Website Utama' : 'Aplikasi'}</strong>
                <span className="flist-sub-line" title={row.picNama}>
                  PIC: {row.picNama || 'Belum ditetapkan'}
                </span>
              </div>
            </div>
          );
        },
      },
    ],
    [handleRowClick]
  );

  const renderExpandedRow = useCallback(
    (row) => (
      <InlineWebsiteDetail
        title={row.namaLayanan || row.domainName}
        subtitle={`${row.domainName} · ${toReadableName(row.namaOpd)}${row.singkatan ? ` (${row.singkatan})` : ''}`}
        domain={row.domainName}
        badges={[
          {
            label: row.keterangan === 'WEBSITE' ? 'Website Utama' : 'Subdomain Aplikasi',
            className: `badge-cat ${row.keterangan === 'WEBSITE' ? 'is-web' : 'is-app'}`,
          },
          ...(row.jenisLayanan ? [{ label: row.jenisLayanan, className: 'badge-blue' }] : []),
        ]}
        description={row.deskripsi}
        metaItems={[
          { label: 'Dinas / Instansi', value: toReadableName(row.namaOpd) },
          { label: 'Kategori Instansi', value: toReadableName((row.kategori || 'OPD').replace(/_/g, ' ')) },
          { label: 'Alamat Website', value: row.domainName, mono: true },
          { label: 'Sektor Layanan', value: row.jenisLayanan || 'Layanan Publik' },
          { label: 'Alamat Kantor', value: row.alamatKantor },
        ]}
        pic={{
          picNama: row.picNama,
          picJabatan: row.picJabatan,
          picKontak: row.picKontak,
          picEmail: row.picEmail,
          picSource: row.picSource,
        }}
        onClose={() => setExpandedRowId(null)}
      />
    ),
    []
  );

  return (
    <div className="page-stack page-theme-blue">
      {/* HERO UTAMA (Peta Dot-Matrix Purwakarta + Foto Sri Baduga di Titik Kanan + Balon Percakapan) */}
      <PurwakartaHero
        themeTone="blue"
        headlinePrefix="Portal"
        headlineHighlight="Data Subdomain"
        headlineLine2="Kabupaten Purwakarta"
        subtitle="Temukan alamat website resmi, layanan online, dan kontak penanggung jawab (PIC) seluruh dinas serta instansi di purwakartakab.go.id."
        ctaLabel="Jelajahi Direktori"
        bubbles={{
          left: 'Cari web resmi dinas Purwakarta?',
          right: 'Semua resmi & ada kontak PIC.',
        }}
        onCtaClick={() => directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      />

      {/* Bar Filter & Kontrol Utama (Besar & Jelas) */}
      <div ref={directoryRef} className="filter-hub-card">
        <div className="filter-hub-copy">
          <h2 className="filter-hub-title">Filter Data Subdomain</h2>
          <p className="filter-hub-sub">Pilih jenis alamat web atau saring instansi tertentu — seluruh diagram &amp; tabel otomatis menyesuaikan</p>
        </div>

        <div className="page-head-controls">
          <div className="ctrl-group">
            <span className="ctrl-label">Tampilkan Jenis</span>
            <div className="seg-control" role="tablist" aria-label="Pilih jenis alamat website">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === opt.id}
                  className={`seg-btn ${typeFilter === opt.id ? 'is-active' : ''}`}
                  onClick={() => handleTypeChange(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-group">
            <span className="ctrl-label">Filter Instansi</span>
            <MultiFilterPopover
              entityLabel="Dinas / OPD"
              allLabel={`Semua Dinas (${filterItems.length || 25})`}
              items={filterItems}
              selectedKeys={selectedIds}
              onChangeSelected={handleSelectedChange}
              loading={!filtersLoaded}
            />
          </div>
        </div>
      </div>

      {/* Bar Status Filter Aktif */}
      {isFiltered && (
        <div className="active-filter-bar" role="status">
          <div className="active-filter-left">
            <span className="active-filter-label">Filter sedang aktif:</span>
            {typeFilter !== 'all' && (
              <span className="filter-chip">
                Jenis: {typeFilter === 'domain' ? 'Website Utama' : 'Aplikasi'}
                <button type="button" onClick={() => handleTypeChange('all')} aria-label="Hapus filter jenis">×</button>
              </span>
            )}
            {hasOpdFilter && (
              <span className="filter-chip">
                {singleOpdItem
                  ? `Dinas: ${singleOpdItem.singkatan || toReadableName(singleOpdItem.label)}`
                  : `${selectedIds.length} Dinas dipilih`}
                <button
                  type="button"
                  onClick={() => handleSelectedChange(filterItems.map((i) => i.key))}
                  aria-label="Hapus filter dinas"
                >
                  ×
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="filter-chip">
                Kata kunci: “{searchQuery}”
                <button type="button" onClick={onClearSearch} aria-label="Hapus kata kunci">×</button>
              </span>
            )}
          </div>
          <button type="button" className="filter-reset-btn" onClick={onRequestReset}>
            Tampilkan Semua Data
          </button>
        </div>
      )}

      {error && (
        <div className="alert-banner" role="alert">
          Gagal memuat data. Silakan muat ulang halaman beberapa saat lagi.
        </div>
      )}

      {/* Row 1: 4 Kartu Ringkasan KPI dengan sentuhan warna lembut yang berbeda */}
      <section className="kpi-grid-4" aria-label="Ringkasan jumlah domain dan subdomain">
        <article className="bento-card kpi-card kpi-tone-amber">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-amber" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M4 21V7l8-4 8 4v14M9 21v-5h6v5" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="kpi-label">Dinas / Instansi</span>
              <InfoTip text="Jumlah dinas, badan, sekretariat, RSUD, dan kecamatan di Kabupaten Purwakarta yang tersedia pada pilihan saat ini." />
            </span>
            <span className="badge-amber-soft">{formatPercent(kpi.totalOpd, filterItems.length || 25, 0)}</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalOpd)}</span>
            <span className="kpi-unit">instansi</span>
          </div>
          <p className="kpi-helper">Dinas, badan, & kecamatan yang tersedia</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-blue">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-blue" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
                </svg>
              </span>
              <span className="kpi-label">Total Alamat Web</span>
              <InfoTip text="Total gabungan alamat website unik yang sesuai filter aktif (tanpa menghitung alamat yang sama dua kali)." />
            </span>
            <span className="badge-blue">Unik</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalKeseluruhan)}</span>
            <span className="kpi-unit">alamat</span>
          </div>
          <p className="kpi-helper">Seluruh alamat web resmi yang dapat diakses</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-green">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-green" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <rect x="3" y="4" width="18" height="15" rx="2.5" />
                  <path d="M3 9h18" />
                </svg>
              </span>
              <span className="kpi-label">Website Utama</span>
              <InfoTip text="Website profil resmi milik masing-masing instansi, contohnya diskominfo.purwakartakab.go.id." />
            </span>
            <span className="badge-green-soft">{formatPercent(kpi.totalDomain, totalCombined)}</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalDomain)}</span>
            <span className="kpi-unit">website</span>
          </div>
          <p className="kpi-helper">Portal profil resmi tiap dinas & kecamatan</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-violet">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-violet" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <rect x="2" y="4" width="14" height="11" rx="2" />
                  <rect x="14" y="10" width="8" height="11" rx="2" />
                </svg>
              </span>
              <span className="kpi-label">Subdomain Aplikasi</span>
              <InfoTip text="Alamat web khusus untuk layanan online atau sistem informasi, contohnya ppdb.purwakartakab.go.id." />
            </span>
            <span className="badge-violet-soft">{formatPercent(kpi.totalSubdomain, totalCombined)}</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalSubdomain)}</span>
            <span className="kpi-unit">aplikasi</span>
          </div>
          <p className="kpi-helper">Layanan online & sistem informasi untuk publik</p>
        </article>
      </section>

      {/* Jangkar Scroll Smooth: Profil Instansi (Website Utama + Aplikasi) & Diagram */}
      <div ref={focusSectionRef} className="opd-focus-anchor">
        {singleOpdItem && !hideOpdDetail && (
          <InlineOpdProfileCard
            opd={singleOpdItem}
            items={tableData.rows}
            loadingItems={tableData.loading}
            onClose={() => setHideOpdDetail(true)}
          />
        )}
      </div>

      {/* Row 2: Panel Khusus Grafik Batang (Full Width, Lega) */}
      <section aria-label="Grafik sebaran website per dinas">
        <article className="bento-card chart-card">
          <div className="card-head">
            <div>
              <div className="card-title-row">
                <h2 className="card-title">{chartHeading}</h2>
                <InfoTip text="Menampilkan sebaran alamat web tiap instansi sebagai informasi data terbuka. Klik batang mana saja untuk melihat Website Utama, daftar aplikasi, dan kontak PIC." />
              </div>
              <p className="card-hint">
                {singleOpdItem
                  ? `Menampilkan ${singleOpdItem.singkatan || toReadableName(singleOpdItem.label)} — klik lagi untuk melihat semua dinas`
                  : `Menampilkan seluruh ${barData.length} dinas · Scroll di area grafik atau geser slider untuk melihat semuanya`}
              </p>
            </div>

            {typeFilter === 'all' && (
              <div className="mini-seg" role="group" aria-label="Pilih hitungan grafik">
                <button
                  type="button"
                  className={`mini-seg-btn ${chartMetric === 'all' ? 'is-active' : ''}`}
                  onClick={() => setChartMetric('all')}
                >
                  Semua Web
                </button>
                <button
                  type="button"
                  className={`mini-seg-btn ${chartMetric === 'subdomain' ? 'is-active' : ''}`}
                  onClick={() => setChartMetric('subdomain')}
                >
                  Aplikasi Saja
                </button>
              </div>
            )}
          </div>

          <CappedBarChart
            data={barData}
            tone="blue"
            itemLabel="dinas"
            selectedKey={singleSelectedId}
            onBarClick={(item) => handleToggleSingleOpd(item.key)}
            emptyText="Tidak ada data yang cocok dengan filter saat ini."
            height={264}
          />
        </article>
      </section>

      {/* Row 3: Panel Khusus Info Singkat Showcase (Clean Light + Ticker Logo Dinas Auto-Scroll & Scrollable) */}
      {!insightDismissed && (
        <InfoSingkatShowcase
          opdItems={filterItems}
          chartRows={chartRows}
          kpi={kpi}
          tabCounts={tabCounts}
          typeFilter={typeFilter}
          singleOpdItem={singleOpdItem}
          topOpd={topOpd}
          isFiltered={isFiltered}
          topics={PUBLIC_NEED_TOPICS}
          onSelectTopic={handleSelectNeedTopic}
          onToggleOpd={handleToggleSingleOpd}
          onChangeType={handleTypeChange}
          onScrollToTable={() => tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          onReset={onRequestReset}
          onDismiss={() => setInsightDismissed(true)}
        />
      )}

      {/* Row 4: Panel Khusus Daftar Website & Layanan Online (Full Width, Lega) */}
      <section ref={tableRef} aria-label="Daftar lengkap website dan layanan online">
        <article className="bento-card table-card">
          <div className="flist-section-head">
            <h2 className="flist-section-title">Daftar Website &amp; Layanan Online</h2>
            <p className="flist-section-hint">
              Klik alamat website atau baris mana saja untuk melihat <strong>informasi lengkap &amp; kontak penanggung jawab (PIC)</strong>
            </p>

            <div className="inline-tabs" role="tablist" aria-label="Pilih tab kategori">
              <button
                type="button"
                role="tab"
                aria-selected={typeFilter === 'all'}
                className={`inline-tab ${typeFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => handleTypeChange('all')}
              >
                Semua <span>{tabCounts.all}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={typeFilter === 'domain'}
                className={`inline-tab ${typeFilter === 'domain' ? 'is-active' : ''}`}
                onClick={() => handleTypeChange('domain')}
              >
                Website Utama <span>{tabCounts.domain}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={typeFilter === 'subdomain'}
                className={`inline-tab ${typeFilter === 'subdomain' ? 'is-active' : ''}`}
                onClick={() => handleTypeChange('subdomain')}
              >
                Aplikasi <span>{tabCounts.subdomain}</span>
              </button>
            </div>
          </div>

          <DataTableCard
            columns={columns}
            rows={tableData.rows}
            total={tableData.total}
            page={page}
            limit={25}
            from={tableData.from}
            to={tableData.to}
            loading={tableData.loading}
            onPageChange={(p) => {
              setExpandedRowId(null);
              setPage(p);
            }}
            expandedRowId={expandedRowId}
            onRowClick={handleRowClick}
            renderExpandedRow={renderExpandedRow}
            getCopyText={(row) => row.domainName}
            emptyTitle="Tidak ada alamat website yang cocok"
            emptyDescription="Coba hapus kata kunci pencarian atau klik tombol di bawah untuk melihat semua data."
            onResetFilter={isFiltered ? onRequestReset : undefined}
          />
        </article>
      </section>

      {/* Row 5: Panel Khusus Direktori Instansi dengan Logo Resmi (Netral, Non-Kompetitif) */}
      <section aria-label="Daftar dinas dan instansi">
        <article className="bento-card rank-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Direktori Instansi Purwakarta ({chartRows.length})</h2>
              <p className="card-hint">Klik instansi mana saja untuk langsung menuju profil, Website Utama, daftar aplikasi, &amp; kontak PIC</p>
            </div>
            {singleSelectedId && (
              <button
                type="button"
                className="link-subtle"
                onClick={() => handleSelectedChange(filterItems.map((i) => i.key))}
              >
                Lihat Semua
              </button>
            )}
          </div>

          {chartRows.length === 0 ? (
            <div className="panel-empty">Tidak ada dinas yang sesuai filter saat ini.</div>
          ) : (
            <ul className="owner-grid" role="list">
              {chartRows.map((item) => {
                const isActive = singleSelectedId === item.opdId;
                const logoSrc = getOpdLogo(item.singkatan, item.namaOpd);
                return (
                  <li key={item.opdId}>
                    <button
                      type="button"
                      className={`owner-row ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleToggleSingleOpd(item.opdId)}
                      title={`Klik untuk melihat profil, PIC, dan website milik ${toReadableName(item.namaOpd)}`}
                    >
                      <span className="owner-logo-badge" aria-hidden="true">
                        <img
                          src={logoSrc}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            if (!e.currentTarget.src.endsWith('purwakarta.png')) {
                              e.currentTarget.src = DEFAULT_DINAS_LOGO;
                            }
                          }}
                        />
                      </span>
                      <span className="owner-info">
                        <span className="owner-name">{item.singkatan || toReadableName(item.namaOpd)}</span>
                        <span className="owner-sub">
                          {item.totalDomain} website · {item.totalSubdomain} aplikasi
                        </span>
                      </span>
                      <span className="owner-pill-count">{item.totalAll}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      {/* Row 6: Testimoni Pengunjung Publik (Slider 5 Emoji Persis Gambar 4, Tersimpan ke DB & Admin) */}
      <TestimonialSliderCard activePage="subdomain" />

      {/* Row 7: Penutup Paling Bawah (Gaya Mobbin Gambar 3 + 3 Baris Marquee Logo Dinas) */}
      <ClosingLogoMarquee
        activePage="subdomain"
        onNavigate={onNavigate}
        onSelectSingkatan={handleSelectSingkatan}
      />

      {/* Tombol Reset Filter Melayang di Kanan Bawah agar Pemula Langsung Notice */}
      <FloatingResetButton
        visible={isFiltered}
        label={
          singleOpdItem
            ? singleOpdItem.singkatan || toReadableName(singleOpdItem.label)
            : 'Tampilkan semua data'
        }
        onReset={onRequestReset}
      />
    </div>
  );
}
