import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import MultiFilterPopover from '../components/MultiFilterPopover.jsx';
import CappedBarChart from '../components/CappedBarChart.jsx';
import DataTableCard from '../components/DataTableCard.jsx';
import CopyButton from '../components/CopyButton.jsx';
import InfoTip from '../components/InfoTip.jsx';
import PurwakartaHero from '../components/PurwakartaHero.jsx';
import InfoSingkatShowcase from '../components/InfoSingkatShowcase.jsx';
import ClosingLogoMarquee from '../components/ClosingLogoMarquee.jsx';
import FloatingResetButton from '../components/FloatingResetButton.jsx';
import KpiBookShelf from '../components/KpiBookShelf.jsx';
import { InlineWebsiteDetail, InlineOpdProfileCard } from '../components/InlineDetailPanel.jsx';
import { getOpdLogo, DEFAULT_DINAS_LOGO } from '../utils/opdLogos.js';
import { useResponsiveLimit } from '../utils/useResponsiveLimit.js';
import {
  getSubdomainFilters,
  getSubdomainSummary,
  getSubdomainList,
} from '../services/api.js';
import {
  formatNumber,
  formatPercent,
  toReadableName,
  formatPicDisplayName,
  toFriendlyErrorMessage,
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

export default function SubdomainPage({ searchQuery, onSearchChange, onClearSearch, resetSignal, onRequestReset, onNavigate }) {
  const tableRef = useRef(null);
  const focusSectionRef = useRef(null);
  const directoryRef = useRef(null);

  const [filterItems, setFilterItems] = useState([]);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const [typeFilter, setTypeFilter] = useState(() => {
    if (typeof window === 'undefined') return 'all';
    const t = new URLSearchParams(window.location.search).get('type');
    return TYPE_OPTIONS.some((o) => o.id === t) ? t : 'all';
  });
  const [chartMetric, setChartMetric] = useState('all');
  const [insightDismissed, setInsightDismissed] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [hideOpdDetail, setHideOpdDetail] = useState(false);
  const [opdDetailItems, setOpdDetailItems] = useState({ rows: [], loading: false });

  const [kpi, setKpi] = useState({
    totalOpd: 0,
    totalRows: 0,
    totalKeseluruhan: 0,
    totalDomain: 0,
    totalSubdomain: 0,
  });
  const [tabCounts, setTabCounts] = useState({ all: 0, domain: 0, subdomain: 0 });
  const [chartRows, setChartRows] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [error, setError] = useState('');
  const [listError, setListError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  const [page, setPage] = useState(1);
  const tableLimit = useResponsiveLimit(25, 6);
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
        const urlOpd = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('opd') : null;
        const parsedOpdIds = urlOpd
          ? urlOpd.split(',').map((v) => Number(v)).filter((id) => items.some((i) => i.key === id))
          : [];
        setSelectedIds(parsedOpdIds.length > 0 ? parsedOpdIds : items.map((i) => i.key));
        setFiltersLoaded(true);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(toFriendlyErrorMessage(err));
          setFiltersLoaded(true);
        }
      });
    return () => controller.abort();
  }, [reloadNonce]);

  useEffect(() => {
    if (!filtersLoaded) return;
    try {
      const url = new URL(window.location.href);
      if (typeFilter && typeFilter !== 'all') url.searchParams.set('type', typeFilter);
      else url.searchParams.delete('type');
      if (filterItems.length > 0 && selectedIds.length > 0 && selectedIds.length < filterItems.length) {
        url.searchParams.set('opd', selectedIds.join(','));
      } else {
        url.searchParams.delete('opd');
      }
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore
    }
  }, [filtersLoaded, typeFilter, selectedIds, filterItems.length]);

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
  }, [searchQuery, tableLimit]);

  // Summary (KPI + Diagram + Urutan) selalu tersinkron penuh dengan SEMUA filter (type, OPD, search)
  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    setSummaryLoading(true);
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
        setSummaryLoading(false);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setSummaryLoading(false);
          setError(toFriendlyErrorMessage(err));
        }
      });
    return () => controller.abort();
  }, [filtersLoaded, selectedIds, filterItems.length, typeFilter, searchQuery, reloadNonce]);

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
        limit: tableLimit,
      },
      controller.signal
    )
      .then((res) => {
        setTableData({ ...res, loading: false });
        setListError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setTableData((prev) => ({ ...prev, loading: false }));
          setListError(toFriendlyErrorMessage(err));
        }
      });
    return () => controller.abort();
  }, [filtersLoaded, typeFilter, selectedIds, filterItems.length, searchQuery, page, tableLimit, reloadNonce]);

  // Muat seluruh item milik 1 OPD terpilih agar InlineOpdProfileCard tidak terpotong pagination/filter tipe
  useEffect(() => {
    if (!filtersLoaded || selectedIds.length !== 1) {
      setOpdDetailItems({ rows: [], loading: false });
      return undefined;
    }
    const controller = new AbortController();
    setOpdDetailItems((prev) => ({ ...prev, loading: true }));
    getSubdomainList(
      {
        type: 'all',
        selectedIds,
        allCount: filterItems.length,
        search: '',
        page: 1,
        limit: 100,
      },
      controller.signal
    )
      .then((res) => setOpdDetailItems({ rows: res.rows || [], loading: false }))
      .catch(() => {
        if (!controller.signal.aborted) setOpdDetailItems({ rows: [], loading: false });
      });
    return () => controller.abort();
  }, [filtersLoaded, selectedIds, filterItems.length, reloadNonce]);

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
                <span className="flist-sub-line" title={formatPicDisplayName(row)}>
                  PIC: {formatPicDisplayName(row)}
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
      {/* HERO UTAMA (Peta Dot-Matrix Purwakarta + Foto Sri Baduga di Titik Kanan + */}
      <PurwakartaHero
        themeTone="blue"
        headlinePrefix="Portal"
        headlineHighlight="Data Subdomain"
        headlineLine2="Kabupaten Purwakarta"
        subtitle="Daftar teknis alamat domain resmi (*.purwakartakab.go.id) milik dinas & instansi, lengkap dengan status website utama serta kontak pengelola (PIC)."
        ctaLabel="Jelajahi Direktori"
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
            <div className="seg-control" role="group" aria-label="Pilih jenis alamat website">
              {TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={typeFilter === opt.id}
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
          <span>{error}</span>
          <button type="button" className="alert-retry-btn" onClick={() => setReloadNonce((n) => n + 1)}>
            Muat Ulang
          </button>
        </div>
      )}

      {/* Row 1: 4 Kartu KPI Swiss Index + File-Tab */}
      <KpiBookShelf
        ariaLabel="Ringkasan jumlah domain dan subdomain"
        editionPrefix="SUB"
        loading={summaryLoading}
        items={[
          {
            id: 'opd',
            tone: 'amber',
            label: 'Dinas / Instansi',
            value: formatNumber(kpi.totalOpd),
            unit: 'instansi',
            percent: formatPercent(kpi.totalOpd, filterItems.length || 25, 0),
            helper: 'Dinas, badan, & kecamatan yang tersedia',
            tip: 'Jumlah dinas, badan, sekretariat, RSUD, dan kecamatan di Kabupaten Purwakarta yang tersedia pada pilihan saat ini.',
            icon: (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <path d="M4 21V7l8-4 8 4v14M9 21v-5h6v5" strokeLinejoin="round" />
              </svg>
            ),
          },
          {
            id: 'total-web',
            tone: 'blue',
            label: 'Total Alamat Web',
            value: formatNumber(kpi.totalKeseluruhan),
            unit: 'alamat',
            helper: 'Seluruh alamat web resmi yang dapat diakses',
            tip: 'Total gabungan alamat website unik yang sesuai filter aktif (tanpa menghitung alamat yang sama dua kali).',
            icon: (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
              </svg>
            ),
          },
          {
            id: 'web-utama',
            tone: 'green',
            label: 'Website Utama',
            value: formatNumber(kpi.totalDomain),
            unit: 'website',
            percent: formatPercent(kpi.totalDomain, totalCombined),
            helper: 'Portal profil resmi tiap dinas & kecamatan',
            tip: 'Website profil resmi milik masing-masing instansi, contohnya diskominfo.purwakartakab.go.id.',
            icon: (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <rect x="3" y="4" width="18" height="15" rx="2.5" />
                <path d="M3 9h18" />
              </svg>
            ),
          },
          {
            id: 'sub-app',
            tone: 'violet',
            label: 'Subdomain Aplikasi',
            value: formatNumber(kpi.totalSubdomain),
            unit: 'aplikasi',
            percent: formatPercent(kpi.totalSubdomain, totalCombined),
            helper: 'Layanan online & sistem informasi untuk publik',
            tip: 'Alamat web khusus untuk layanan online atau sistem informasi, contohnya ppdb.purwakartakab.go.id.',
            icon: (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <rect x="2" y="4" width="14" height="11" rx="2" />
                <rect x="14" y="10" width="8" height="11" rx="2" />
              </svg>
            ),
          },
        ]}
      />

      {/* Jangkar Scroll Smooth: Profil Instansi (Website Utama + Aplikasi) & Diagram */}
      <div ref={focusSectionRef} className="opd-focus-anchor">
        {singleOpdItem && !hideOpdDetail && (
          <InlineOpdProfileCard
            opd={singleOpdItem}
            items={opdDetailItems.rows.length > 0 ? opdDetailItems.rows : tableData.rows}
            loadingItems={opdDetailItems.loading}
            onClose={() => setHideOpdDetail(true)}
          />
        )}
        {singleOpdItem && hideOpdDetail && (
          <div className="opd-profile-reopen-bar">
            <span>
              Profil <strong>{singleOpdItem.singkatan || toReadableName(singleOpdItem.label)}</strong> disembunyikan.
            </span>
            <button
              type="button"
              className="btn-soft btn-sm"
              onClick={() => setHideOpdDetail(false)}
            >
              Tampilkan Profil Instansi
            </button>
          </div>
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
                  : `Menampilkan seluruh ${barData.length} dinas · Geser slider di bawah untuk melihat semuanya`}
              </p>
            </div>

            {typeFilter === 'all' && (
              <div className="mini-seg" role="group" aria-label="Pilih hitungan grafik">
                <button
                  type="button"
                  aria-pressed={chartMetric === 'all'}
                  className={`mini-seg-btn ${chartMetric === 'all' ? 'is-active' : ''}`}
                  onClick={() => setChartMetric('all')}
                >
                  Semua Web
                </button>
                <button
                  type="button"
                  aria-pressed={chartMetric === 'subdomain'}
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

      {/* Row 3: Panel Khusus Info Singkat Showcase (Clean Light + Ticker Logo Dinas */}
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
          loading={summaryLoading}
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
            limit={tableLimit}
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
            errorMessage={listError}
            onRetry={() => setReloadNonce((n) => n + 1)}
            suggestions={tableData.suggestions || []}
            onSelectSuggestion={onSearchChange}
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
                      aria-pressed={isActive}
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

      {/* Row 6: Penutup Paling Bawah (Gaya Mobbin Gambar 3 + 3 Baris Marquee Logo Dinas) */}
      <ClosingLogoMarquee
        activePage="subdomain"
        onNavigate={onNavigate}
        onSelectSingkatan={handleSelectSingkatan}
      />

      {/* Tombol Reset Filter Melayang di Kanan Bawah agar Pemula Langsung Notice */}
      <FloatingResetButton
        visible={isFiltered}
        theme="blue"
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
