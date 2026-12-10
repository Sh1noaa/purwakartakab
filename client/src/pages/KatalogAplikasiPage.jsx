import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { PieChart, Pie, Cell } from 'recharts';
import MultiFilterPopover from '../components/MultiFilterPopover.jsx';
import DataTableCard from '../components/DataTableCard.jsx';
import CopyButton from '../components/CopyButton.jsx';
import ExportButton from '../components/ExportButton.jsx';
import InfoTip from '../components/InfoTip.jsx';
import { InlineWebsiteDetail } from '../components/InlineDetailPanel.jsx';
import {
  getKatalogFilters,
  getKatalogSummary,
  getKatalogList,
} from '../services/api.js';
import {
  formatNumber,
  formatPercent,
  toReadableName,
} from '../utils/format.js';
import { exportToExcel } from '../utils/excelExport.js';

const STATUS_OPTIONS = [
  { id: 'all', label: 'Semua' },
  { id: 'Aktif', label: 'Aktif' },
  { id: 'Mati', label: 'Tidak Aktif' },
];

export default function KatalogAplikasiPage({ searchQuery, onClearSearch, resetSignal, onRequestReset }) {
  const tableRef = useRef(null);

  const [filterItems, setFilterItems] = useState([]);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [selectedNames, setSelectedNames] = useState([]);

  const [statusFilter, setStatusFilter] = useState('all');
  const [layananFilter, setLayananFilter] = useState('all');
  const [serverIpFilter, setServerIpFilter] = useState('');
  const [exporting, setExporting] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState(null);

  const [summary, setSummary] = useState({
    kpi: { totalAplikasi: 0, totalUrl: 0, totalServer: 0, totalAktif: 0, totalMati: 0 },
    tabCounts: { all: 0, aktif: 0, mati: 0 },
    byLokasi: [],
    byLayanan: [],
    topServers: [],
    topMatiOpd: [],
  });
  const [error, setError] = useState('');

  const [page, setPage] = useState(1);
  const [tableData, setTableData] = useState({ rows: [], total: 0, from: 0, to: 0, loading: true });

  useEffect(() => {
    const controller = new AbortController();
    getKatalogFilters(controller.signal)
      .then((res) => {
        const items = (res.items || []).map((o) => ({
          key: o.namaAplikasi,
          label: o.namaAplikasi,
          count: Number(o.totalUrl || 0),
        }));
        setFilterItems(items);
        setSelectedNames(items.map((i) => i.key));
        setFiltersLoaded(true);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(`Gagal memuat daftar instansi: ${err.message}`);
          setFiltersLoaded(true);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (resetSignal === 0 || !filtersLoaded) return;
    setSelectedNames(filterItems.map((i) => i.key));
    setStatusFilter('all');
    setLayananFilter('all');
    setServerIpFilter('');
    setExpandedRowId(null);
    setPage(1);
  }, [resetSignal, filtersLoaded, filterItems]);

  useEffect(() => {
    setPage(1);
    setExpandedRowId(null);
  }, [searchQuery]);

  // Summary selalu tersinkron penuh dengan SEMUA filter (status, layanan, serverIp, instansi, search)
  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    getKatalogSummary(
      {
        selectedNames,
        allCount: filterItems.length,
        status: statusFilter,
        layanan: layananFilter,
        serverIp: serverIpFilter,
        search: searchQuery,
      },
      controller.signal
    )
      .then((res) => {
        setSummary({
          kpi: res.kpi || { totalAplikasi: 0, totalUrl: 0, totalServer: 0, totalAktif: 0, totalMati: 0 },
          tabCounts: res.tabCounts || { all: 0, aktif: 0, mati: 0 },
          byLokasi: res.byLokasi || [],
          byLayanan: res.byLayanan || [],
          topServers: res.topServers || [],
          topMatiOpd: res.topMatiOpd || [],
        });
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(`Gagal memuat ringkasan katalog: ${err.message}`);
      });
    return () => controller.abort();
  }, [filtersLoaded, selectedNames, filterItems.length, statusFilter, layananFilter, serverIpFilter, searchQuery]);

  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    setTableData((prev) => ({ ...prev, loading: true }));
    getKatalogList(
      {
        status: statusFilter,
        layanan: layananFilter,
        serverIp: serverIpFilter,
        selectedNames,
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
  }, [filtersLoaded, statusFilter, layananFilter, serverIpFilter, selectedNames, filterItems.length, searchQuery, page]);

  const handleSelectedChange = useCallback((nextNames) => {
    setSelectedNames(nextNames);
    setExpandedRowId(null);
    setPage(1);
  }, []);

  const handleToggleServer = useCallback((ip) => {
    setServerIpFilter((prev) => (prev === ip ? '' : ip));
    setExpandedRowId(null);
    setPage(1);
  }, []);

  const handleFocusMati = useCallback((opdName) => {
    setStatusFilter('Mati');
    if (opdName) setSelectedNames([opdName]);
    setExpandedRowId(null);
    setPage(1);
    tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleRowClick = useCallback((row) => {
    setExpandedRowId((prev) => (prev === row.id ? null : row.id));
  }, []);

  const handleExport = async () => {
    try {
      setExporting(true);
      const res = await getKatalogList({
        status: statusFilter,
        layanan: layananFilter,
        serverIp: serverIpFilter,
        selectedNames,
        allCount: filterItems.length,
        search: searchQuery,
        page: 1,
        limit: 1000,
      });
      exportToExcel({
        filename: `katalog-aplikasi-purwakarta-${statusFilter.toLowerCase()}.xlsx`,
        sheetName: 'Katalog Aplikasi',
        title: 'KATALOG APLIKASI KABUPATEN PURWAKARTA',
        columns: [
          { key: 'no', label: 'No', align: 'center', minWidth: 6, value: (_r, i) => i + 1 },
          { key: 'namaAplikasi', label: 'Dinas / Instansi', value: (r) => toReadableName(r.namaAplikasi) },
          { key: 'url', label: 'Alamat Aplikasi (URL)' },
          { key: 'layanan', label: 'Jenis Layanan' },
          { key: 'status', label: 'Status', align: 'center', isStatus: true },
          { key: 'serverIp', label: 'Alamat Server (IP)', align: 'center' },
          { key: 'lokasiServer', label: 'Lokasi Server', align: 'center' },
          { key: 'picNama', label: 'PIC (Penanggung Jawab)' },
          { key: 'picKontak', label: 'Kontak PIC' },
        ],
        rows: res.rows || [],
      });
    } catch {
      setError('Gagal mengunduh file Excel. Silakan coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  const { kpi, tabCounts, byLokasi, byLayanan, topServers, topMatiOpd } = summary;
  const aktifPct = kpi.totalUrl > 0 ? Math.round((kpi.totalAktif / kpi.totalUrl) * 100) : 0;
  const maxServerLoad = topServers.reduce((m, s) => Math.max(m, s.total || 0), 1);

  const ringData = useMemo(
    () => [
      { name: 'Aktif', value: kpi.totalAktif || 0, color: '#24A46B' },
      { name: 'Mati', value: kpi.totalMati || 0, color: '#E45946' },
    ],
    [kpi.totalAktif, kpi.totalMati]
  );

  const hasNameFilter = filterItems.length > 0 && selectedNames.length < filterItems.length;
  const isFiltered =
    hasNameFilter ||
    statusFilter !== 'all' ||
    layananFilter !== 'all' ||
    Boolean(serverIpFilter) ||
    Boolean(searchQuery);

  const columns = useMemo(
    () => [
      {
        key: 'url',
        label: 'Alamat Aplikasi (URL)',
        width: '26%',
        render: (row) => (
          <div className="tbl-host-cell">
            <button
              type="button"
              className="tbl-link-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleRowClick(row);
              }}
              title="Klik untuk melihat detail aplikasi & kontak PIC"
            >
              <span className="tbl-link-text">{row.url}</span>
            </button>
            <CopyButton text={row.url} label={`Salin link ${row.url}`} />
          </div>
        ),
      },
      {
        key: 'namaAplikasi',
        label: 'Dinas / Instansi',
        width: '21%',
        render: (row) => (
          <span className="tbl-opd-text" title={toReadableName(row.namaAplikasi)}>
            {toReadableName(row.namaAplikasi)}
          </span>
        ),
      },
      {
        key: 'picNama',
        label: 'PIC',
        width: '14%',
        render: (row) => (
          <span className="tbl-pic-mini" title={`${row.picNama} · ${row.picJabatan}`}>
            {row.picNama}
          </span>
        ),
      },
      {
        key: 'layanan',
        label: 'Layanan',
        width: '11%',
        render: (row) => (
          <span className="tbl-muted-text">
            {row.layanan === 'Layanan Administrasi' ? 'Administrasi' : 'Publik'}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Kondisi',
        width: '9%',
        render: (row) => (
          <span className={`badge-status ${row.status === 'Aktif' ? 'is-aktif' : 'is-mati'}`}>
            <span className="badge-dot" />
            {row.status === 'Aktif' ? 'Aktif' : 'Mati'}
          </span>
        ),
      },
      {
        key: 'serverIp',
        label: 'Server (IP)',
        width: '11%',
        render: (row) => (
          <div className="tbl-host-cell">
            <span className="tbl-mono">{row.serverIp || '-'}</span>
            <CopyButton text={row.serverIp} label={`Salin IP ${row.serverIp}`} />
          </div>
        ),
      },
      {
        key: 'lokasiServer',
        label: 'Lokasi',
        width: '8%',
        align: 'right',
        render: (row) => (
          <span className={`badge-loc ${row.lokasiServer === 'Diskominfo' ? 'is-internal' : 'is-external'}`}>
            {row.lokasiServer === 'Diskominfo' ? 'Diskominfo' : 'Luar'}
          </span>
        ),
      },
    ],
    [handleRowClick]
  );

  const renderExpandedRow = useCallback(
    (row) => (
      <InlineWebsiteDetail
        title={row.url}
        subtitle={`${toReadableName(row.namaAplikasi)}${row.singkatan ? ` (${row.singkatan})` : ''}`}
        domain={row.url}
        badges={[
          {
            label: row.status === 'Aktif' ? 'Aktif' : 'Tidak Aktif (Mati)',
            className: `badge-status ${row.status === 'Aktif' ? 'is-aktif' : 'is-mati'}`,
            dot: true,
          },
          { label: row.layanan, className: 'badge-blue' },
          {
            label: row.lokasiServer === 'Diskominfo' ? 'Server Diskominfo' : 'Server Luar Diskominfo',
            className: `badge-loc ${row.lokasiServer === 'Diskominfo' ? 'is-internal' : 'is-external'}`,
          },
        ]}
        description={row.deskripsi}
        catatan={row.catatan}
        metaItems={[
          { label: 'Dinas / Instansi Pengelola', value: toReadableName(row.namaAplikasi) },
          { label: 'Jenis Layanan', value: row.layanan },
          { label: 'Alamat Server (IP)', value: row.serverIp || '-', mono: true },
          { label: 'Lokasi Server', value: row.lokasiServer },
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
    <div className="page-stack">
      {/* Header Judul & Kontrol Berlabel */}
      <div className="page-head">
        <div className="page-head-copy">
          <span className="page-eyebrow is-cyan">Portal Informasi Publik · Katalog Layanan Digital</span>
          <h1 className="page-title">Katalog Aplikasi Purwakarta</h1>
          <p className="page-subtitle">
            Ketahui aplikasi dan layanan digital Kabupaten Purwakarta yang aktif dapat diakses, jenis layanannya, serta kontak pengelolanya
          </p>
        </div>

        <div className="page-head-controls">
          <div className="ctrl-group">
            <span className="ctrl-label">Filter Kondisi</span>
            <div className="seg-control" role="tablist" aria-label="Pilih kondisi aplikasi">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === opt.id}
                  className={`seg-btn ${statusFilter === opt.id ? 'is-active' : ''}`}
                  onClick={() => { setStatusFilter(opt.id); setExpandedRowId(null); setPage(1); }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ctrl-group">
            <span className="ctrl-label">Filter Instansi</span>
            <MultiFilterPopover
              entityLabel="Instansi"
              allLabel={`Semua Instansi (${filterItems.length || 37})`}
              items={filterItems}
              selectedKeys={selectedNames}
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

      {/* Bar Status Filter Aktif */}
      {isFiltered && (
        <div className="active-filter-bar" role="status">
          <div className="active-filter-left">
            <span className="active-filter-label">Filter sedang aktif:</span>
            {statusFilter !== 'all' && (
              <span className="filter-chip">
                Kondisi: {statusFilter === 'Aktif' ? 'Aktif' : 'Tidak Aktif (Mati)'}
                <button type="button" onClick={() => { setStatusFilter('all'); setPage(1); }} aria-label="Hapus filter kondisi">×</button>
              </span>
            )}
            {layananFilter !== 'all' && (
              <span className="filter-chip">
                {layananFilter}
                <button type="button" onClick={() => { setLayananFilter('all'); setPage(1); }} aria-label="Hapus filter layanan">×</button>
              </span>
            )}
            {serverIpFilter && (
              <span className="filter-chip">
                Server IP: {serverIpFilter}
                <button type="button" onClick={() => { setServerIpFilter(''); setPage(1); }} aria-label="Hapus filter IP">×</button>
              </span>
            )}
            {hasNameFilter && (
              <span className="filter-chip">
                {selectedNames.length === 1
                  ? toReadableName(selectedNames[0])
                  : `${selectedNames.length} Instansi dipilih`}
                <button
                  type="button"
                  onClick={() => handleSelectedChange(filterItems.map((i) => i.key))}
                  aria-label="Hapus filter instansi"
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
          Gagal memuat data katalog. Silakan muat ulang halaman beberapa saat lagi.
        </div>
      )}

      {/* Row 1: 3 Kartu KPI Berwarna Lembut Berbeda */}
      <section className="kpi-grid-3" aria-label="Ringkasan katalog aplikasi">
        <article className="bento-card kpi-card kpi-tone-blue">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-blue" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M4 21V7l8-4 8 4v14M9 21v-5h6v5" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="kpi-label">Dinas / Instansi</span>
              <InfoTip text="Jumlah dinas, badan, atau kecamatan yang menyediakan layanan aplikasi pada pilihan saat ini." />
            </span>
            <span className="badge-blue">Tersedia</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalAplikasi)}</span>
            <span className="kpi-unit">instansi</span>
          </div>
          <p className="kpi-helper">Instansi penyedia layanan aplikasi digital</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-green">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-green" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </span>
              <span className="kpi-label">Total Alamat Aplikasi</span>
              <InfoTip text="Garis hijau menunjukkan aplikasi yang aktif. Garis merah menunjukkan aplikasi yang sedang mati / tidak aktif." />
            </span>
            <span className="badge-green-soft">{formatPercent(kpi.totalAktif, kpi.totalUrl)} aktif</span>
          </div>
          <div className="kpi-bottom kpi-bottom-split">
            <div className="kpi-num-wrap">
              <span className="kpi-value">{formatNumber(kpi.totalUrl)}</span>
              <span className="kpi-unit">alamat</span>
            </div>
            <div className="kpi-inline-legend">
              <span className="dot-label is-green">{kpi.totalAktif} Aktif</span>
              <span className="dot-label is-coral">{kpi.totalMati} Mati</span>
            </div>
          </div>
          <div className="stacked-bar" aria-label={`${kpi.totalAktif} aktif dan ${kpi.totalMati} mati`}>
            <span className="stacked-seg is-green" style={{ width: `${aktifPct}%` }} />
            <span className="stacked-seg is-coral" style={{ width: `${kpi.totalUrl > 0 ? Math.max(0, 100 - aktifPct) : 0}%` }} />
          </div>
        </article>

        <article className="bento-card kpi-card kpi-tone-cyan">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-cyan" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <rect x="3" y="4" width="18" height="6" rx="1.5" />
                  <rect x="3" y="14" width="18" height="6" rx="1.5" />
                </svg>
              </span>
              <span className="kpi-label">Server Layanan</span>
              <InfoTip text="Jumlah server (alamat IP) tempat aplikasi-aplikasi layanan masyarakat disimpan dan dijalankan." />
            </span>
            <span className="badge-cyan">{byLokasi.length} lokasi</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalServer)}</span>
            <span className="kpi-unit">server</span>
          </div>
          <p className="kpi-helper">Server Diskominfo & server luar</p>
        </article>
      </section>

      {/* Row 2: Grid 3 Kolom Informasi Ringkas */}
      <section className="bento-grid-3">
        {/* Kiri: Perlu Dicek (Aplikasi Mati) */}
        <article className="insight-card insight-warm" aria-label="Aplikasi sedang tidak aktif">
          <div className="insight-head">
            <span className="insight-pill">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              Status Layanan
            </span>
            <span className="insight-meta">{formatPercent(kpi.totalMati, kpi.totalUrl)} tidak aktif</span>
          </div>

          <p className="insight-body">
            {kpi.totalMati > 0 ? (
              <>
                Saat ini terdapat <strong>{kpi.totalMati} aplikasi yang sedang tidak aktif</strong> (dalam pemeliharaan/gangguan) dari total {kpi.totalUrl} layanan.
                Anda dapat mengecek daftarnya di bawah ini.
              </>
            ) : (
              'Semua aplikasi pada pilihan saat ini dalam kondisi Aktif dan dapat diakses oleh masyarakat.'
            )}
          </p>

          {topMatiOpd.length > 0 && (
            <div>
              <span className="insight-chips-label">Instansi dengan layanan tidak aktif:</span>
              <div className="insight-chips">
                {topMatiOpd.slice(0, 3).map((item) => {
                  const label = toReadableName(item.namaAplikasi);
                  const short = label.length > 18 ? `${label.slice(0, 17)}…` : label;
                  return (
                    <button
                      key={item.namaAplikasi}
                      type="button"
                      className="insight-chip"
                      onClick={() => handleFocusMati(item.namaAplikasi)}
                      title={`Lihat aplikasi mati milik ${label}`}
                    >
                      {short} ({item.totalMati})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="insight-actions">
            <button
              type="button"
              className="btn-pill-dark btn-sm"
              onClick={() => handleFocusMati(null)}
            >
              ↓ Lihat Layanan Tidak Aktif
            </button>
            {statusFilter === 'Mati' && (
              <button
                type="button"
                className="btn-pill-glass btn-sm"
                onClick={() => { setStatusFilter('all'); setPage(1); }}
              >
                Tampilkan Semua
              </button>
            )}
          </div>
        </article>

        {/* Tengah: Lokasi Penyimpanan & Jenis Layanan */}
        <article className="bento-card breakdown-card">
          <div className="card-head">
            <div>
              <div className="card-title-row">
                <h2 className="card-title">Lokasi & Jenis Layanan</h2>
                <InfoTip text="Layanan Publik ditujukan untuk masyarakat umum. Layanan Administrasi dipakai untuk keperluan internal pegawai pemerintahan." />
              </div>
              <p className="card-hint">Klik jenis layanan untuk menyaring seluruh panel</p>
            </div>
            <div className="mini-ring" title={`${aktifPct}% aplikasi dalam kondisi aktif`}>
              <PieChart width={56} height={56}>
                <Pie
                  data={kpi.totalUrl > 0 ? ringData : [{ name: 'Kosong', value: 1, color: '#E2E8F0' }]}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  innerRadius={19}
                  outerRadius={26}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {(kpi.totalUrl > 0 ? ringData : [{ name: 'Kosong', color: '#E2E8F0' }]).map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
              <span className="mini-ring-text">{aktifPct}%</span>
            </div>
          </div>

          <div className="bk-section">
            <span className="bk-group-label">Tempat Penyimpanan Server</span>
            {byLokasi.length === 0 ? (
              <span className="tbl-muted-text">Tidak ada data</span>
            ) : (
              byLokasi.map((loc) => {
                const pct = kpi.totalUrl > 0 ? Math.round((loc.total / kpi.totalUrl) * 100) : 0;
                return (
                  <div key={loc.lokasi} className="bk-row">
                    <div className="bk-row-head">
                      <span className="bk-name">
                        {loc.lokasi === 'Diskominfo' ? 'Server Diskominfo' : 'Server Luar Diskominfo'}
                      </span>
                      <span className="bk-val">
                        <strong>{loc.total}</strong> ({pct}%)
                      </span>
                    </div>
                    <div className="bk-track">
                      <span
                        className={`bk-fill ${loc.lokasi === 'Diskominfo' ? 'is-blue' : 'is-cyan'}`}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="bk-section">
            <span className="bk-group-label">Jenis Layanan (bisa diklik)</span>
            {byLayanan.length === 0 ? (
              <span className="tbl-muted-text">Tidak ada data</span>
            ) : (
              byLayanan.map((lay) => {
                const pct = kpi.totalUrl > 0 ? Math.round((lay.total / kpi.totalUrl) * 100) : 0;
                const isSelected = layananFilter === lay.layanan;
                return (
                  <button
                    key={lay.layanan}
                    type="button"
                    className={`bk-row bk-row-btn ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      setLayananFilter((prev) => (prev === lay.layanan ? 'all' : lay.layanan));
                      setExpandedRowId(null);
                      setPage(1);
                    }}
                    title={`Klik untuk menyaring ${lay.layanan}`}
                  >
                    <div className="bk-row-head">
                      <span className="bk-name">{lay.layanan}</span>
                      <span className="bk-val">
                        <strong>{lay.total}</strong> ({pct}%)
                      </span>
                    </div>
                    <div className="bk-track">
                      <span
                        className={`bk-fill ${lay.layanan === 'Layanan Publik' ? 'is-green' : 'is-amber'}`}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </article>

        {/* Kanan: Daftar Alamat Server (IP) Terbanyak */}
        <article className="bento-card server-card">
          <div className="card-head">
            <div>
              <div className="card-title-row">
                <h2 className="card-title">Sebaran Server Layanan</h2>
                <InfoTip text="Klik salah satu alamat IP untuk melihat aplikasi apa saja yang berjalan di server tersebut." />
              </div>
              <p className="card-hint">Klik alamat IP untuk menyaring daftar aplikasi</p>
            </div>
            {serverIpFilter && (
              <button
                type="button"
                className="link-subtle"
                onClick={() => { setServerIpFilter(''); setPage(1); }}
              >
                Reset IP
              </button>
            )}
          </div>

          {topServers.length === 0 ? (
            <div className="panel-empty">Tidak ada data server pada filter ini.</div>
          ) : (
            <ul className="srv-list" role="list">
              {topServers.map((srv) => {
                const widthPct = Math.round((srv.total / maxServerLoad) * 100);
                const isSelected = serverIpFilter === srv.serverIp;
                const hasMati = srv.mati > 0;
                return (
                  <li key={srv.serverIp}>
                    <button
                      type="button"
                      className={`srv-row ${isSelected ? 'is-active' : ''}`}
                      onClick={() => handleToggleServer(srv.serverIp)}
                    >
                      <div className="srv-meta">
                        <span className="tbl-mono srv-ip">{srv.serverIp}</span>
                        <span className="srv-sub">
                          {srv.lokasi === 'Diskominfo' ? 'Diskominfo' : 'Luar'} · {srv.aktif} aktif
                          {hasMati ? `, ${srv.mati} mati` : ''}
                        </span>
                      </div>
                      <span className="owner-bar-wrap" aria-hidden="true">
                        <span
                          className={`owner-bar-fill ${srv.mati >= srv.aktif ? 'is-coral' : 'is-blue'}`}
                          style={{ width: `${Math.max(14, widthPct)}%` }}
                        />
                      </span>
                      <span className="owner-metric">{srv.total}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      {/* Row 3: Tabel Lengkap Katalog Aplikasi */}
      <section ref={tableRef}>
        <article className="bento-card table-card">
          <div className="card-head card-head-wrap">
            <div>
              <h2 className="card-title">Daftar Lengkap Katalog Aplikasi</h2>
              <p className="card-hint">
                Klik alamat aplikasi atau baris mana saja untuk melihat <strong>informasi layanan, kondisi akses, & kontak PIC</strong>
              </p>
            </div>

            <div className="inline-tabs" role="tablist" aria-label="Pilih tab status aplikasi">
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter === 'all'}
                className={`inline-tab ${statusFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => { setStatusFilter('all'); setExpandedRowId(null); setPage(1); }}
              >
                Semua <span>{tabCounts.all}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter === 'Aktif'}
                className={`inline-tab ${statusFilter === 'Aktif' ? 'is-active' : ''}`}
                onClick={() => { setStatusFilter('Aktif'); setExpandedRowId(null); setPage(1); }}
              >
                Aktif <span>{tabCounts.aktif}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={statusFilter === 'Mati'}
                className={`inline-tab ${statusFilter === 'Mati' ? 'is-active' : ''}`}
                onClick={() => { setStatusFilter('Mati'); setExpandedRowId(null); setPage(1); }}
              >
                Tidak Aktif <span>{tabCounts.mati}</span>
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
            emptyTitle="Tidak ada aplikasi ditemukan"
            emptyDescription="Coba pilih status 'Semua' atau klik tombol di bawah untuk mengembalikan daftar lengkap."
            onResetFilter={isFiltered ? onRequestReset : undefined}
            minWidth="820px"
            maxBodyHeight={480}
          />
        </article>
      </section>
    </div>
  );
}
