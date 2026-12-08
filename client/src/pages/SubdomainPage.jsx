import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import MultiFilterPopover from '../components/MultiFilterPopover.jsx';
import CappedBarChart from '../components/CappedBarChart.jsx';
import DataTableCard from '../components/DataTableCard.jsx';
import CopyButton from '../components/CopyButton.jsx';
import ExportButton from '../components/ExportButton.jsx';
import InfoTip from '../components/InfoTip.jsx';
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
  toSafeExternalUrl,
} from '../utils/format.js';
import { exportToExcel } from '../utils/excelExport.js';

const TYPE_OPTIONS = [
  { id: 'all', label: 'Semua' },
  { id: 'domain', label: 'Website Utama' },
  { id: 'subdomain', label: 'Aplikasi' },
];

export default function SubdomainPage({ searchQuery, onClearSearch, resetSignal, onRequestReset }) {
  const tableRef = useRef(null);

  const [filterItems, setFilterItems] = useState([]);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  const [typeFilter, setTypeFilter] = useState('all');
  const [chartMetric, setChartMetric] = useState('subdomain');
  const [insightDismissed, setInsightDismissed] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [kpi, setKpi] = useState({
    totalOpd: 0,
    totalRows: 0,
    totalKeseluruhan: 0,
    totalDomain: 0,
    totalSubdomain: 0,
  });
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
    setChartMetric('subdomain');
    setInsightDismissed(false);
    setPage(1);
  }, [resetSignal, filtersLoaded, filterItems]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery]);

  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    getSubdomainSummary(selectedIds, filterItems.length, controller.signal)
      .then((res) => {
        if (res.kpi) setKpi(res.kpi);
        setChartRows(res.chart || []);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(`Gagal memuat ringkasan data: ${err.message}`);
      });
    return () => controller.abort();
  }, [filtersLoaded, selectedIds, filterItems.length]);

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
    setPage(1);
  }, []);

  const handleTypeChange = useCallback((nextType) => {
    setTypeFilter(nextType);
    setPage(1);
  }, []);

  const singleSelectedId = selectedIds.length === 1 ? selectedIds[0] : null;
  const singleOpdItem = useMemo(
    () => (singleSelectedId ? filterItems.find((i) => i.key === singleSelectedId) : null),
    [singleSelectedId, filterItems]
  );

  const handleToggleSingleOpd = useCallback(
    (opdId) => {
      if (singleSelectedId === opdId) {
        setSelectedIds(filterItems.map((i) => i.key));
      } else {
        setSelectedIds([opdId]);
      }
      setPage(1);
    },
    [singleSelectedId, filterItems]
  );

  const handleSelectTop3 = useCallback(() => {
    if (chartRows.length === 0) return;
    setSelectedIds(chartRows.slice(0, 3).map((r) => r.opdId));
    setPage(1);
  }, [chartRows]);

  const handleExport = async () => {
    try {
      setExporting(true);
      const res = await getSubdomainList({
        type: typeFilter,
        selectedIds,
        allCount: filterItems.length,
        search: searchQuery,
        page: 1,
        limit: 1000,
      });
      exportToExcel({
        filename: `data-subdomain-purwakarta-${typeFilter}.xlsx`,
        sheetName: 'Data Subdomain',
        title: 'DATA SUBDOMAIN PURWAKARTAKAB.GO.ID',
        columns: [
          { key: 'no', label: 'No', align: 'center', minWidth: 6, value: (_r, i) => i + 1 },
          { key: 'namaOpd', label: 'Dinas / Instansi (OPD)', value: (r) => toReadableName(r.namaOpd) },
          { key: 'domainName', label: 'Alamat Website / Subdomain' },
          {
            key: 'keterangan',
            label: 'Kategori',
            align: 'center',
            value: (r) => (r.keterangan === 'WEBSITE' ? 'Website Utama' : 'Aplikasi'),
          },
          { key: 'status', label: 'Status', align: 'center', isStatus: true },
        ],
        rows: res.rows || [],
      });
    } catch {
      setError('Gagal mengunduh file Excel. Silakan coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  const barData = useMemo(() => {
    return chartRows.slice(0, 8).map((r) => {
      const value = chartMetric === 'all' ? r.totalAll : r.totalSubdomain;
      const rawShort = r.singkatan
        ? r.singkatan.replace(/^KEC\.\s*/i, '')
        : toReadableName(r.namaOpd).split(' ')[0];
      const short = rawShort.length > 10 ? `${rawShort.slice(0, 8)}…` : rawShort;
      return {
        key: r.opdId,
        label: short,
        fullLabel: toReadableName(r.namaOpd),
        value,
        valueLabel: `${value}`,
        subtext: `${r.totalDomain} website utama, ${r.totalSubdomain} aplikasi`,
      };
    });
  }, [chartRows, chartMetric]);

  const topOpd = chartRows[0] || null;
  const maxRanked = chartRows.reduce((m, r) => Math.max(m, r.totalAll || 0), 1);
  const totalCombined = kpi.totalRows || kpi.totalDomain + kpi.totalSubdomain;

  const hasOpdFilter = filterItems.length > 0 && selectedIds.length < filterItems.length;
  const isFiltered = hasOpdFilter || typeFilter !== 'all' || Boolean(searchQuery);

  const columns = useMemo(
    () => [
      {
        key: 'domainName',
        label: 'Alamat Website',
        width: '45%',
        render: (row) => {
          const safeHref = toSafeExternalUrl(row.domainName);
          return (
            <div className="tbl-host-cell">
              {safeHref ? (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tbl-link"
                  title={`Klik untuk membuka ${safeHref} di tab baru`}
                >
                  <span className="tbl-link-text">{row.domainName}</span>
                  <span className="tbl-link-arrow" aria-hidden="true">↗</span>
                </a>
              ) : (
                <span className="tbl-link-text">{row.domainName}</span>
              )}
              <CopyButton text={row.domainName} label={`Salin ${row.domainName}`} showText={true} />
            </div>
          );
        },
      },
      {
        key: 'namaOpd',
        label: 'Dinas / Instansi (OPD)',
        width: '38%',
        render: (row) => (
          <span className="tbl-opd-text" title={toReadableName(row.namaOpd)}>
            {toReadableName(row.namaOpd)}
          </span>
        ),
      },
      {
        key: 'keterangan',
        label: 'Jenis',
        width: '17%',
        align: 'right',
        render: (row) => (
          <span className={`badge-cat ${row.keterangan === 'WEBSITE' ? 'is-web' : 'is-app'}`}>
            {row.keterangan === 'WEBSITE' ? 'Website Utama' : 'Aplikasi'}
          </span>
        ),
      },
    ],
    []
  );

  return (
    <div className="page-stack">
      {/* Header Judul & Kontrol Berlabel */}
      <div className="page-head">
        <div className="page-head-copy">
          <span className="page-eyebrow">Halaman 1 dari 3 · Portal Website Resmi</span>
          <h1 className="page-title">Data Subdomain Purwakarta</h1>
          <p className="page-subtitle">
            Daftar website resmi dan alamat aplikasi milik dinas/instansi di bawah domain purwakartakab.go.id
          </p>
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
              allLabel={`Semua Dinas (${filterItems.length || 37})`}
              items={filterItems}
              selectedKeys={selectedIds}
              onChangeSelected={handleSelectedChange}
              loading={!filtersLoaded}
            />
          </div>

          <div className="ctrl-group">
            <span className="ctrl-label">Simpan Data</span>
            <ExportButton onClick={handleExport} exporting={exporting} />
          </div>
        </div>
      </div>

      {/* Bar Status Filter Aktif (agar pemula tidak bingung saat data tersaring) */}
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

      {/* Row 1: 4 Kartu Ringkasan KPI (dengan ikon + tooltip ? + penjelasan singkat) */}
      <section className="kpi-grid-4" aria-label="Ringkasan jumlah domain dan subdomain">
        <article className="bento-card kpi-card">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-amber" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M4 21V7l8-4 8 4v14M9 21v-5h6v5" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="kpi-label">Dinas / OPD</span>
              <InfoTip text="OPD (Organisasi Perangkat Daerah) adalah dinas, badan, sekretariat, RSUD, dan kecamatan di Kabupaten Purwakarta." />
            </span>
            <span className="badge-lime">{formatPercent(kpi.totalOpd, filterItems.length || 37, 0)}</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalOpd)}</span>
            <span className="kpi-unit">instansi</span>
          </div>
          <p className="kpi-helper">Jumlah instansi yang ditampilkan saat ini</p>
        </article>

        <article className="bento-card kpi-card">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-blue" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
                </svg>
              </span>
              <span className="kpi-label">Total Alamat Web</span>
              <InfoTip text="Total gabungan alamat website unik (tanpa menghitung alamat yang sama dua kali)." />
            </span>
            <span className="badge-blue">Unik</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalKeseluruhan)}</span>
            <span className="kpi-unit">alamat</span>
          </div>
          <p className="kpi-helper">Gabungan seluruh alamat unik terdaftar</p>
        </article>

        <article className="bento-card kpi-card">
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
            <span className="badge-lime">{formatPercent(kpi.totalDomain, totalCombined)}</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalDomain)}</span>
            <span className="kpi-unit">website</span>
          </div>
          <p className="kpi-helper">Portal profil resmi tiap dinas & kecamatan</p>
        </article>

        <article className="bento-card kpi-card">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-coral" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <rect x="2" y="4" width="14" height="11" rx="2" />
                  <rect x="14" y="10" width="8" height="11" rx="2" />
                </svg>
              </span>
              <span className="kpi-label">Subdomain Aplikasi</span>
              <InfoTip text="Alamat web khusus untuk layanan online atau sistem informasi, contohnya ppdb.purwakartakab.go.id." />
            </span>
            <span className="badge-blue">{formatPercent(kpi.totalSubdomain, totalCombined)}</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalSubdomain)}</span>
            <span className="kpi-unit">aplikasi</span>
          </div>
          <p className="kpi-helper">Alamat khusus layanan & sistem online</p>
        </article>
      </section>

      {/* Row 2: Grafik Batang Biru Diskominfo + Kartu Ringkasan Cepat */}
      <section className={`bento-split-wide ${insightDismissed ? 'is-solo' : ''}`}>
        <article className="bento-card chart-card">
          <div className="card-head">
            <div>
              <div className="card-title-row">
                <h2 className="card-title">Dinas dengan Subdomain Terbanyak</h2>
                <InfoTip text="Batang berwarna oranye menunjukkan jumlah tertinggi atau dinas yang sedang Anda pilih. Klik batang mana saja untuk langsung menyaring tabel." />
              </div>
              <p className="card-hint">
                {singleOpdItem
                  ? `Menyorot ${singleOpdItem.singkatan || toReadableName(singleOpdItem.label)} — klik lagi untuk menampilkan semua`
                  : 'Menampilkan 8 dinas teratas · Klik salah satu batang untuk menyaring daftar di bawah'}
              </p>
            </div>

            <div className="mini-seg" role="group" aria-label="Pilih hitungan grafik">
              <button
                type="button"
                className={`mini-seg-btn ${chartMetric === 'subdomain' ? 'is-active' : ''}`}
                onClick={() => setChartMetric('subdomain')}
              >
                Aplikasi Saja
              </button>
              <button
                type="button"
                className={`mini-seg-btn ${chartMetric === 'all' ? 'is-active' : ''}`}
                onClick={() => setChartMetric('all')}
              >
                Semua Web
              </button>
            </div>
          </div>

          <CappedBarChart
            data={barData}
            tone="blue"
            selectedKey={singleSelectedId}
            onBarClick={(item) => handleToggleSingleOpd(item.key)}
            emptyText="Belum ada dinas dipilih. Klik 'Tampilkan Semua Data' di atas."
            height={224}
          />
        </article>

        {!insightDismissed && (
          <article className="insight-card insight-sky" aria-label="Ringkasan mudah dibaca">
            <div className="insight-head">
              <span className="insight-pill">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2l2.1 6.4L20.5 10l-6.4 2.1L12 18.5l-2.1-6.4L3.5 10l6.4-1.6L12 2z" />
                </svg>
                Ringkasan Singkat
              </span>
              <span className="insight-meta">Ringkasan data</span>
            </div>

            <p className="insight-body">
              {topOpd ? (
                <>
                  Saat ini <strong>{toReadableName(topOpd.singkatan || topOpd.namaOpd)}</strong> memiliki
                  alamat aplikasi terbanyak, yaitu <strong>{topOpd.totalSubdomain} aplikasi</strong> (
                  {formatPercent(topOpd.totalSubdomain, kpi.totalSubdomain)} dari total yang tampil).
                </>
              ) : (
                'Belum ada dinas yang dipilih. Klik tombol Reset untuk melihat kembali seluruh data.'
              )}
            </p>

            <div>
              <span className="insight-chips-label">Pintasan Cepat:</span>
              <div className="insight-chips">
                <button type="button" className="insight-chip" onClick={handleSelectTop3}>
                  Lihat 3 Dinas Teratas
                </button>
                <button type="button" className="insight-chip" onClick={() => handleTypeChange('domain')}>
                  Website Utama ({kpi.totalDomain})
                </button>
                <button type="button" className="insight-chip" onClick={() => handleTypeChange('subdomain')}>
                  Aplikasi ({kpi.totalSubdomain})
                </button>
              </div>
            </div>

            <div className="insight-actions">
              <button
                type="button"
                className="btn-pill-dark btn-sm"
                onClick={() => tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              >
                ↓ Lihat Daftar Lengkap
              </button>
              {isFiltered ? (
                <button type="button" className="btn-pill-glass btn-sm" onClick={onRequestReset}>
                  Reset Filter
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-pill-glass btn-sm"
                  onClick={() => setInsightDismissed(true)}
                >
                  Tutup
                </button>
              )}
            </div>
          </article>
        )}
      </section>

      {/* Row 3: Daftar Website & Aplikasi + Urutan Jumlah per Dinas */}
      <section className="bento-split-wide" ref={tableRef}>
        <article className="bento-card table-card">
          <div className="card-head card-head-wrap">
            <div>
              <h2 className="card-title">Daftar Website & Subdomain</h2>
              <p className="card-hint">
                Klik alamat berwarna biru untuk membuka website, atau klik <strong>Salin</strong> untuk menyalin link
              </p>
            </div>

            <div className="inline-tabs" role="tablist" aria-label="Pilih tab kategori">
              <button
                type="button"
                role="tab"
                aria-selected={typeFilter === 'all'}
                className={`inline-tab ${typeFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => handleTypeChange('all')}
              >
                Semua <span>{totalCombined}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={typeFilter === 'domain'}
                className={`inline-tab ${typeFilter === 'domain' ? 'is-active' : ''}`}
                onClick={() => handleTypeChange('domain')}
              >
                Website Utama <span>{kpi.totalDomain}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={typeFilter === 'subdomain'}
                className={`inline-tab ${typeFilter === 'subdomain' ? 'is-active' : ''}`}
                onClick={() => handleTypeChange('subdomain')}
              >
                Aplikasi <span>{kpi.totalSubdomain}</span>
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
            onPageChange={setPage}
            emptyTitle="Tidak ada alamat website yang cocok"
            emptyDescription="Coba hapus kata kunci pencarian atau klik tombol di bawah untuk melihat semua data."
            onResetFilter={isFiltered ? onRequestReset : undefined}
            minWidth="560px"
            maxBodyHeight={390}
          />
        </article>

        <article className="bento-card rank-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Urutan per Dinas</h2>
              <p className="card-hint">Klik nama dinas untuk melihat daftar web-nya</p>
            </div>
            {singleSelectedId && (
              <button
                type="button"
                className="link-subtle"
                onClick={() => setSelectedIds(filterItems.map((i) => i.key))}
              >
                Lihat Semua
              </button>
            )}
          </div>

          {chartRows.length === 0 ? (
            <div className="panel-empty">Belum ada dinas terpilih.</div>
          ) : (
            <ul className="owner-list" role="list">
              {chartRows.slice(0, 7).map((item, idx) => {
                const pct = Math.round((item.totalAll / maxRanked) * 100);
                const tone = getAvatarTone(idx);
                const isActive = singleSelectedId === item.opdId;
                return (
                  <li key={item.opdId}>
                    <button
                      type="button"
                      className={`owner-row ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleToggleSingleOpd(item.opdId)}
                      title={`Klik untuk melihat website milik ${toReadableName(item.namaOpd)}`}
                    >
                      <span
                        className="owner-avatar"
                        style={{ backgroundColor: tone.bg, color: tone.fg }}
                        aria-hidden="true"
                      >
                        {getInitials(item.namaOpd)}
                      </span>
                      <span className="owner-info">
                        <span className="owner-name">{item.singkatan || toReadableName(item.namaOpd)}</span>
                        <span className="owner-sub">
                          {item.totalDomain} website · {item.totalSubdomain} aplikasi
                        </span>
                      </span>
                      <span className="owner-bar-wrap" aria-hidden="true">
                        <span
                          className={`owner-bar-fill ${idx === 0 ? 'is-blue' : item.totalSubdomain <= 5 ? 'is-coral' : 'is-green'}`}
                          style={{ width: `${Math.max(12, pct)}%` }}
                        />
                      </span>
                      <span className="owner-metric">{item.totalAll}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>
    </div>
  );
}
