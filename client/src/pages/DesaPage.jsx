import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import MultiFilterPopover from '../components/MultiFilterPopover.jsx';
import CappedBarChart from '../components/CappedBarChart.jsx';
import DataTableCard from '../components/DataTableCard.jsx';
import CopyButton from '../components/CopyButton.jsx';
import ExportButton from '../components/ExportButton.jsx';
import InfoTip from '../components/InfoTip.jsx';
import { InlineWebsiteDetail } from '../components/InlineDetailPanel.jsx';
import { getDesaFilters, getDesaSummary, getDesaList } from '../services/api.js';
import {
  formatNumber,
  formatPercent,
  toReadableName,
} from '../utils/format.js';
import { exportToExcel } from '../utils/excelExport.js';

const STATUS_TABS = [
  { id: 'all', label: 'Semua' },
  { id: 'Aktif', label: 'Aktif' },
  { id: 'Belum Aktif', label: 'Proses' },
  { id: 'Mati', label: 'Mati' },
];

const STATUS_COLORS = {
  Aktif: '#24A46B',
  'Belum Aktif': '#E29D26',
  Mati: '#E45946',
};

const FRIENDLY_STATUS = {
  Aktif: 'Aktif',
  'Belum Aktif': 'Sedang Proses',
  Mati: 'Tidak Aktif',
};

function DonutTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{FRIENDLY_STATUS[d.name] || d.name}</div>
      <div className="chart-tooltip-val">
        {d.value} desa ({String(d.persen).replace('.', ',')}%)
      </div>
    </div>
  );
}

export default function DesaPage({ searchQuery, onClearSearch, resetSignal, onRequestReset }) {
  const tableRef = useRef(null);

  const [filterItems, setFilterItems] = useState([]);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [selectedKec, setSelectedKec] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [exporting, setExporting] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState(null);

  const [kpi, setKpi] = useState({
    totalKecamatan: 0,
    totalDesa: 0,
    totalAktif: 0,
    totalBelumAktif: 0,
    totalMati: 0,
  });
  const [tabCounts, setTabCounts] = useState({ all: 0, Aktif: 0, 'Belum Aktif': 0, Mati: 0 });
  const [kecChart, setKecChart] = useState([]);
  const [desaChart, setDesaChart] = useState([]);
  const [error, setError] = useState('');

  const [page, setPage] = useState(1);
  const [tableData, setTableData] = useState({ rows: [], total: 0, from: 0, to: 0, loading: true });

  useEffect(() => {
    const controller = new AbortController();
    getDesaFilters(controller.signal)
      .then((res) => {
        const items = (res.items || []).map((k) => ({
          key: k.kecamatan,
          label: k.kecamatan,
          count: Number(k.totalDesa || 0),
        }));
        setFilterItems(items);
        setSelectedKec(items.map((i) => i.key));
        setFiltersLoaded(true);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(`Gagal memuat daftar kecamatan: ${err.message}`);
          setFiltersLoaded(true);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (resetSignal === 0 || !filtersLoaded) return;
    setSelectedKec(filterItems.map((i) => i.key));
    setStatusFilter('all');
    setExpandedRowId(null);
    setPage(1);
  }, [resetSignal, filtersLoaded, filterItems]);

  useEffect(() => {
    setPage(1);
    setExpandedRowId(null);
  }, [searchQuery]);

  // Summary selalu tersinkron penuh dengan SEMUA filter (status, kecamatan, search)
  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    getDesaSummary(
      {
        selectedKec,
        allCount: filterItems.length,
        status: statusFilter,
        search: searchQuery,
      },
      controller.signal
    )
      .then((res) => {
        if (res.kpi) setKpi(res.kpi);
        if (res.tabCounts) setTabCounts(res.tabCounts);
        setKecChart(res.presentaseKecamatan || []);
        setDesaChart(res.presentaseDesa || []);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(`Gagal memuat ringkasan Desa.id: ${err.message}`);
      });
    return () => controller.abort();
  }, [filtersLoaded, selectedKec, filterItems.length, statusFilter, searchQuery]);

  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    setTableData((prev) => ({ ...prev, loading: true }));
    getDesaList(
      {
        status: statusFilter,
        selectedKec,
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
  }, [filtersLoaded, statusFilter, selectedKec, filterItems.length, searchQuery, page]);

  const singleKec = selectedKec.length === 1 ? selectedKec[0] : null;

  const handleToggleKec = useCallback(
    (kec) => {
      if (singleKec === kec) {
        setSelectedKec(filterItems.map((i) => i.key));
      } else {
        setSelectedKec([kec]);
      }
      setExpandedRowId(null);
      setPage(1);
    },
    [singleKec, filterItems]
  );

  const handleToggleStatus = useCallback((nextStatus) => {
    setStatusFilter((prev) => (prev === nextStatus ? 'all' : nextStatus));
    setExpandedRowId(null);
    setPage(1);
  }, []);

  const handleRowClick = useCallback((row) => {
    setExpandedRowId((prev) => (prev === row.id ? null : row.id));
  }, []);

  const handleExport = async () => {
    try {
      setExporting(true);
      const res = await getDesaList({
        status: statusFilter,
        selectedKec,
        allCount: filterItems.length,
        search: searchQuery,
        page: 1,
        limit: 1000,
      });
      exportToExcel({
        filename: `domain-desa-purwakarta-${statusFilter.toLowerCase().replace(/\s+/g, '-')}.xlsx`,
        sheetName: 'Domain Desa.id',
        title: 'DATA DOMAIN DESA.ID KABUPATEN PURWAKARTA',
        columns: [
          { key: 'no', label: 'No', align: 'center', minWidth: 6, value: (_r, i) => i + 1 },
          { key: 'kecamatan', label: 'Kecamatan', value: (r) => toReadableName(r.kecamatan) },
          { key: 'namaDesa', label: 'Nama Desa', value: (r) => toReadableName(r.namaDesa) },
          { key: 'domainDesa', label: 'Alamat Website Desa' },
          {
            key: 'status',
            label: 'Status',
            align: 'center',
            isStatus: true,
            value: (r) => FRIENDLY_STATUS[r.status] || r.status,
          },
          { key: 'keterangan', label: 'Keterangan', value: (r) => toReadableName(r.keterangan) },
          { key: 'picNama', label: 'PIC Desa' },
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

  const isStatusFiltered = statusFilter !== 'all';
  const statusLabelLower = (FRIENDLY_STATUS[statusFilter] || statusFilter).toLowerCase();

  const barData = useMemo(() => {
    return kecChart.slice(0, 8).map((k) => {
      const readable = toReadableName(k.kecamatan);
      return {
        key: k.kecamatan,
        label: readable.length > 9 ? `${readable.slice(0, 8)}…` : readable,
        fullLabel: `Kec. ${readable}`,
        value: k.persen,
        valueLabel: `${Math.round(k.persen)}%`,
        subtext: isStatusFiltered
          ? `${k.matchedDesa} dari ${k.totalDesa} desa (${statusLabelLower})`
          : `${k.totalAktif} dari ${k.totalDesa} desa aktif`,
      };
    });
  }, [kecChart, isStatusFiltered, statusLabelLower]);

  const totalDesa = kpi.totalDesa || 0;
  const pctAktifNum = totalDesa > 0 ? (kpi.totalAktif / totalDesa) * 100 : 0;
  const pctBelumNum = totalDesa > 0 ? (kpi.totalBelumAktif / totalDesa) * 100 : 0;
  const pctMatiNum = totalDesa > 0 ? (kpi.totalMati / totalDesa) * 100 : 0;
  const needFollowUp = (kpi.totalBelumAktif || 0) + (kpi.totalMati || 0);

  const hasKecFilter = filterItems.length > 0 && selectedKec.length < filterItems.length;
  const isFiltered = hasKecFilter || statusFilter !== 'all' || Boolean(searchQuery);

  const columns = useMemo(
    () => [
      {
        key: 'domainDesa',
        label: 'Alamat Website Desa',
        width: '27%',
        render: (row) => (
          <div className="tbl-host-cell">
            <button
              type="button"
              className="tbl-link-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleRowClick(row);
              }}
              title="Klik untuk melihat info lengkap website desa & kontak PIC"
            >
              <span className="tbl-link-text">{row.domainDesa}</span>
            </button>
            <CopyButton text={row.domainDesa} label={`Salin ${row.domainDesa}`} showText={true} />
          </div>
        ),
      },
      {
        key: 'namaDesa',
        label: 'Nama Desa',
        width: '15%',
        render: (row) => <span className="tbl-opd-text">{toReadableName(row.namaDesa)}</span>,
      },
      {
        key: 'kecamatan',
        label: 'Kecamatan',
        width: '13%',
        render: (row) => <span className="tbl-muted-text">{toReadableName(row.kecamatan)}</span>,
      },
      {
        key: 'picNama',
        label: 'PIC Desa',
        width: '14%',
        render: (row) => (
          <span className="tbl-pic-mini" title={`${row.picNama} · ${row.picJabatan}`}>
            {row.picNama}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: '15%',
        render: (row) => (
          <span
            className={`badge-status ${
              row.status === 'Aktif'
                ? 'is-aktif'
                : row.status === 'Belum Aktif'
                ? 'is-proses'
                : 'is-mati'
            }`}
          >
            <span className="badge-dot" />
            {FRIENDLY_STATUS[row.status] || row.status}
          </span>
        ),
      },
      {
        key: 'keterangan',
        label: 'Keterangan',
        width: '16%',
        align: 'right',
        render: (row) => (
          <span className="tbl-tiny-text" title={toReadableName(row.keterangan)}>
            {toReadableName(row.keterangan)}
          </span>
        ),
      },
    ],
    [handleRowClick]
  );

  const renderExpandedRow = useCallback(
    (row) => (
      <InlineWebsiteDetail
        title={row.domainDesa}
        subtitle={`Desa ${toReadableName(row.namaDesa)}, Kec. ${toReadableName(row.kecamatan)}`}
        domain={row.domainDesa}
        badges={[
          {
            label: FRIENDLY_STATUS[row.status] || row.status,
            className: `badge-status ${
              row.status === 'Aktif' ? 'is-aktif' : row.status === 'Belum Aktif' ? 'is-proses' : 'is-mati'
            }`,
            dot: true,
          },
          { label: toReadableName(row.keterangan), className: 'badge-soft' },
        ]}
        description={`Website resmi Pemerintah Desa ${toReadableName(row.namaDesa)}, Kecamatan ${toReadableName(row.kecamatan)}, Kabupaten Purwakarta.`}
        catatan={row.catatan}
        metaItems={[
          { label: 'Nama Desa', value: `Desa ${toReadableName(row.namaDesa)}` },
          { label: 'Kecamatan', value: `Kec. ${toReadableName(row.kecamatan)}` },
          { label: 'Domain Desa', value: row.domainDesa, mono: true },
          { label: 'Status Aktivasi', value: FRIENDLY_STATUS[row.status] || row.status },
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
          <span className="page-eyebrow is-green">Portal Informasi Publik · Website Resmi Desa</span>
          <h1 className="page-title">Direktori Website Desa.id Purwakarta</h1>
          <p className="page-subtitle">
            Cari alamat website resmi desa (*.desa.id) di seluruh kecamatan Kabupaten Purwakarta beserta status akses dan kontak pengelolanya
          </p>
        </div>

        <div className="page-head-controls">
          <div className="ctrl-group">
            <span className="ctrl-label">Filter Status</span>
            <div className="seg-control" role="tablist" aria-label="Pilih status website desa">
              {STATUS_TABS.map((opt) => (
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
            <span className="ctrl-label">Filter Wilayah</span>
            <MultiFilterPopover
              entityLabel="Kecamatan"
              allLabel={`Semua Kec. (${filterItems.length || 17})`}
              items={filterItems}
              selectedKeys={selectedKec}
              onChangeSelected={(next) => { setSelectedKec(next); setExpandedRowId(null); setPage(1); }}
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
                Status: {FRIENDLY_STATUS[statusFilter] || statusFilter}
                <button type="button" onClick={() => { setStatusFilter('all'); setPage(1); }} aria-label="Hapus filter status">×</button>
              </span>
            )}
            {hasKecFilter && (
              <span className="filter-chip">
                {singleKec ? `Kec. ${toReadableName(singleKec)}` : `${selectedKec.length} Kecamatan dipilih`}
                <button
                  type="button"
                  onClick={() => { setSelectedKec(filterItems.map((i) => i.key)); setPage(1); }}
                  aria-label="Hapus filter kecamatan"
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
          Gagal memuat data domain desa. Silakan muat ulang halaman beberapa saat lagi.
        </div>
      )}

      {/* Row 1: Hero Banner Hijau-Biru + 2x2 Kartu Metrik Mini Berwarna Lembut */}
      <section className="desa-hero-grid" aria-label="Ringkasan aktivasi domain desa">
        <article className="insight-card insight-mint desa-hero-banner">
          <div className="insight-head">
            <span className="insight-pill">
              <span className="badge-dot is-dot-green" />
              {isStatusFiltered
                ? `Ringkasan Pilihan: ${FRIENDLY_STATUS[statusFilter] || statusFilter}`
                : 'Ketersediaan Website Resmi Desa'}
            </span>
            <span className="insight-meta">{kpi.totalKecamatan} kecamatan terdata</span>
          </div>

          <div className="desa-hero-metric">
            <span className="desa-hero-pct">
              {isStatusFiltered
                ? formatPercent(totalDesa, tabCounts.all || totalDesa)
                : formatPercent(kpi.totalAktif, totalDesa)}
            </span>
            <span className="desa-hero-caption">
              {isStatusFiltered ? (
                <>
                  <strong>{totalDesa}</strong> dari <strong>{tabCounts.all}</strong> desa berstatus{' '}
                  <strong>{FRIENDLY_STATUS[statusFilter] || statusFilter}</strong> pada filter aktif
                </>
              ) : (
                <>
                  <strong>{kpi.totalAktif}</strong> dari <strong>{totalDesa}</strong> desa di Purwakarta sudah memiliki website{' '}
                  <code>*.desa.id</code> yang aktif dan dapat diakses
                </>
              )}
            </span>
          </div>

          <div className="stacked-bar stacked-bar-lg" aria-label="Perbandingan status website desa">
            <span className="stacked-seg is-green" style={{ width: `${pctAktifNum}%` }} />
            <span className="stacked-seg is-amber" style={{ width: `${pctBelumNum}%` }} />
            <span className="stacked-seg is-coral" style={{ width: `${pctMatiNum}%` }} />
          </div>

          <div className="desa-hero-foot">
            <div className="desa-legend-pills">
              <button
                type="button"
                className={`insight-chip ${statusFilter === 'Aktif' ? 'is-chip-active' : ''}`}
                onClick={() => handleToggleStatus('Aktif')}
              >
                <span className="chip-dot is-green" /> Aktif ({tabCounts.Aktif})
              </button>
              <button
                type="button"
                className={`insight-chip ${statusFilter === 'Belum Aktif' ? 'is-chip-active' : ''}`}
                onClick={() => handleToggleStatus('Belum Aktif')}
              >
                <span className="chip-dot is-amber" /> Sedang Proses ({tabCounts['Belum Aktif']})
              </button>
              <button
                type="button"
                className={`insight-chip ${statusFilter === 'Mati' ? 'is-chip-active' : ''}`}
                onClick={() => handleToggleStatus('Mati')}
              >
                <span className="chip-dot is-coral" /> Tidak Aktif ({tabCounts.Mati})
              </button>
            </div>

            <button
              type="button"
              className="btn-pill-dark btn-sm"
              onClick={() => {
                setStatusFilter('Belum Aktif');
                setExpandedRowId(null);
                setPage(1);
                tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              ↓ Lihat yang Sedang Proses
            </button>
          </div>
        </article>

        <div className="desa-mini-grid">
          <article className="bento-card kpi-card kpi-card-compact kpi-tone-blue">
            <div className="kpi-top">
              <span className="kpi-title-wrap">
                <span className="kpi-icon-box is-blue" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M12 21s-7-5.5-7-11a7 7 0 1 1 14 0c0 5.5-7 11-7 11z" />
                    <circle cx="12" cy="10" r="2.2" />
                  </svg>
                </span>
                <span className="kpi-label">Kecamatan</span>
              </span>
              <span className="badge-blue">Wilayah</span>
            </div>
            <div className="kpi-bottom">
              <span className="kpi-value">{formatNumber(kpi.totalKecamatan)}</span>
              <span className="kpi-unit">kecamatan</span>
            </div>
          </article>

          <article className="bento-card kpi-card kpi-card-compact kpi-tone-cyan">
            <div className="kpi-top">
              <span className="kpi-title-wrap">
                <span className="kpi-icon-box is-cyan" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5z" />
                  </svg>
                </span>
                <span className="kpi-label">Total Desa</span>
              </span>
              <span className="badge-cyan">Terfilter</span>
            </div>
            <div className="kpi-bottom">
              <span className="kpi-value">{formatNumber(kpi.totalDesa)}</span>
              <span className="kpi-unit">desa</span>
            </div>
          </article>

          <article className="bento-card kpi-card kpi-card-compact kpi-tone-green">
            <div className="kpi-top">
              <span className="kpi-title-wrap">
                <span className="kpi-icon-box is-green" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="kpi-label">Sudah Aktif</span>
              </span>
              <span className="badge-green-soft">{formatPercent(kpi.totalAktif, totalDesa, 0)}</span>
            </div>
            <div className="kpi-bottom">
              <span className="kpi-value">{formatNumber(kpi.totalAktif)}</span>
              <span className="kpi-unit">desa</span>
            </div>
          </article>

          <article className="bento-card kpi-card kpi-card-compact kpi-tone-coral">
            <div className="kpi-top">
              <span className="kpi-title-wrap">
                <span className="kpi-icon-box is-coral" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v4M12 16h.01" strokeLinecap="round" />
                  </svg>
                </span>
                <span className="kpi-label">Proses / Nonaktif</span>
                <InfoTip text="Website desa yang masih dalam tahap persiapan aktivasi atau sedang tidak dapat diakses." />
              </span>
              <span className="badge-coral-soft">{formatPercent(needFollowUp, totalDesa, 0)}</span>
            </div>
            <div className="kpi-bottom">
              <span className="kpi-value">{formatNumber(needFollowUp)}</span>
              <span className="kpi-unit">desa</span>
            </div>
          </article>
        </div>
      </section>

      {/* Row 2: Presentase Desa (Donut) + Presentase Kecamatan */}
      <section className="desa-chart-split">
        <article className="bento-card donut-card">
          <div className="card-head">
            <div>
              <div className="card-title-row">
                <h2 className="card-title">Persentase Status Desa</h2>
                <InfoTip text="Klik salah satu warna grafik atau kotak keterangan di samping untuk menyaring seluruh panel." />
              </div>
              <p className="card-hint">Klik salah satu status untuk menyaring seluruh panel</p>
            </div>
            {statusFilter !== 'all' && (
              <button
                type="button"
                className="link-subtle"
                onClick={() => { setStatusFilter('all'); setPage(1); }}
              >
                Lihat Semua
              </button>
            )}
          </div>

          {desaChart.length === 0 ? (
            <div className="panel-empty">Tidak ada data desa terpilih.</div>
          ) : (
            <div className="donut-layout">
              <div className="donut-canvas">
                <ResponsiveContainer width="100%" height={196}>
                  <PieChart>
                    <Pie
                      data={desaChart}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={80}
                      paddingAngle={3}
                      cornerRadius={5}
                      onClick={(entry) => entry?.name && handleToggleStatus(entry.name)}
                      isAnimationActive={false}
                      style={{ cursor: 'pointer' }}
                    >
                      {desaChart.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={STATUS_COLORS[entry.name] || '#0E78C9'}
                          opacity={statusFilter === 'all' || statusFilter === entry.name ? 1 : 0.32}
                          stroke="none"
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<DonutTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-center" aria-hidden="true">
                  <span className="donut-center-num">{formatNumber(totalDesa)}</span>
                  <span className="donut-center-sub">Desa</span>
                </div>
              </div>

              <ul className="donut-legend" role="list">
                {desaChart.map((item) => {
                  const isSelected = statusFilter === item.name;
                  return (
                    <li key={item.name}>
                      <button
                        type="button"
                        className={`donut-legend-row ${isSelected ? 'is-active' : ''}`}
                        onClick={() => handleToggleStatus(item.name)}
                      >
                        <span
                          className="donut-swatch"
                          style={{ backgroundColor: STATUS_COLORS[item.name] || '#0E78C9' }}
                        />
                        <span className="donut-legend-name">{FRIENDLY_STATUS[item.name] || item.name}</span>
                        <span className="donut-legend-val">
                          <strong>{item.value}</strong>
                          <small>{String(item.persen).replace('.', ',')}%</small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </article>

        <article className="bento-card chart-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                {isStatusFiltered
                  ? `Sebaran Desa ${FRIENDLY_STATUS[statusFilter] || statusFilter} per Kecamatan`
                  : 'Persentase per Kecamatan'}
              </h2>
              <p className="card-hint">
                {singleKec
                  ? `Menyorot Kec. ${toReadableName(singleKec)} — klik lagi untuk melihat semua`
                  : isStatusFiltered
                  ? `Persentase desa berstatus ${statusLabelLower} dari total desa per kecamatan · Klik batang untuk menyaring`
                  : '8 kecamatan dengan persentase desa aktif tertinggi · Klik batang untuk menyaring'}
              </p>
            </div>
          </div>

          <CappedBarChart
            data={barData}
            tone="green"
            maxValue={100}
            selectedKey={singleKec}
            onBarClick={(item) => handleToggleKec(item.key)}
            emptyText="Tidak ada kecamatan yang cocok dengan filter saat ini"
            height={196}
          />
        </article>
      </section>

      {/* Row 3: Daftar Website Desa + Capaian 17 Kecamatan */}
      <section className="bento-split-wide" ref={tableRef}>
        <article className="bento-card table-card">
          <div className="card-head card-head-wrap">
            <div>
              <h2 className="card-title">Daftar Website Resmi Desa.id</h2>
              <p className="card-hint">
                Klik alamat website desa atau baris mana saja untuk melihat <strong>info lengkap desa & kontak pengelola (PIC)</strong>
              </p>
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
            emptyTitle="Tidak ada data desa yang cocok"
            emptyDescription="Coba hapus filter atau kata kunci pencarian untuk melihat seluruh desa."
            onResetFilter={isFiltered ? onRequestReset : undefined}
            minWidth="760px"
            maxBodyHeight={480}
          />
        </article>

        <article className="bento-card rank-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Sebaran per Kecamatan</h2>
              <p className="card-hint">Klik nama kecamatan untuk langsung melihat daftar desanya</p>
            </div>
            {singleKec && (
              <button
                type="button"
                className="link-subtle"
                onClick={() => { setSelectedKec(filterItems.map((i) => i.key)); setPage(1); }}
              >
                Lihat Semua
              </button>
            )}
          </div>

          {kecChart.length === 0 ? (
            <div className="panel-empty">Tidak ada kecamatan yang sesuai filter saat ini.</div>
          ) : (
            <ul className="owner-list owner-list-scroll" role="list">
              {kecChart.map((k) => {
                const isActive = singleKec === k.kecamatan;
                const barTone =
                  statusFilter === 'Mati'
                    ? 'is-coral'
                    : statusFilter === 'Belum Aktif'
                    ? 'is-amber'
                    : k.persen >= 75
                    ? 'is-green'
                    : k.persen >= 60
                    ? 'is-amber'
                    : 'is-coral';
                return (
                  <li key={k.kecamatan}>
                    <button
                      type="button"
                      className={`owner-row ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleToggleKec(k.kecamatan)}
                    >
                      <span className="owner-info">
                        <span className="owner-name">{toReadableName(k.kecamatan)}</span>
                        <span className="owner-sub">
                          {isStatusFiltered
                            ? `${k.matchedDesa} dari ${k.totalDesa} desa (${statusLabelLower})`
                            : `${k.totalAktif} dari ${k.totalDesa} desa aktif`}
                        </span>
                      </span>
                      <span className="owner-bar-wrap" aria-hidden="true">
                        <span
                          className={`owner-bar-fill ${barTone}`}
                          style={{ width: `${Math.max(8, Math.round(k.persen))}%` }}
                        />
                      </span>
                      <span className="owner-metric">{Math.round(k.persen)}%</span>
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
