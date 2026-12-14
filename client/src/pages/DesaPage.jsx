import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  toReadableName,
} from '../utils/format.js';
import { exportToExcel } from '../utils/excelExport.js';

export default function DesaPage({ searchQuery, onClearSearch, resetSignal, onRequestReset }) {
  const tableRef = useRef(null);

  const [filterItems, setFilterItems] = useState([]);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [selectedKec, setSelectedKec] = useState([]);
  const [exporting, setExporting] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState(null);

  const [kpi, setKpi] = useState({
    totalKecamatan: 0,
    totalDesa: 0,
  });
  const [kecChart, setKecChart] = useState([]);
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
    setExpandedRowId(null);
    setPage(1);
  }, [resetSignal, filtersLoaded, filterItems]);

  useEffect(() => {
    setPage(1);
    setExpandedRowId(null);
  }, [searchQuery]);

  // Summary selalu tersinkron penuh dengan filter kecamatan & pencarian
  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    getDesaSummary(
      {
        selectedKec,
        allCount: filterItems.length,
        search: searchQuery,
      },
      controller.signal
    )
      .then((res) => {
        if (res.kpi) setKpi(res.kpi);
        setKecChart(res.sebaranKecamatan || []);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(`Gagal memuat ringkasan Desa.id: ${err.message}`);
      });
    return () => controller.abort();
  }, [filtersLoaded, selectedKec, filterItems.length, searchQuery]);

  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    setTableData((prev) => ({ ...prev, loading: true }));
    getDesaList(
      {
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
  }, [filtersLoaded, selectedKec, filterItems.length, searchQuery, page]);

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

  const handleRowClick = useCallback((row) => {
    setExpandedRowId((prev) => (prev === row.id ? null : row.id));
  }, []);

  const handleExport = async () => {
    try {
      setExporting(true);
      const res = await getDesaList({
        selectedKec,
        allCount: filterItems.length,
        search: searchQuery,
        page: 1,
        limit: 1000,
      });
      exportToExcel({
        filename: `domain-desa-purwakarta.xlsx`,
        sheetName: 'Domain Desa.id',
        title: 'DATA DOMAIN DESA.ID KABUPATEN PURWAKARTA',
        columns: [
          { key: 'no', label: 'No', align: 'center', minWidth: 6, value: (_r, i) => i + 1 },
          { key: 'kecamatan', label: 'Kecamatan', value: (r) => toReadableName(r.kecamatan) },
          { key: 'namaDesa', label: 'Nama Desa', value: (r) => toReadableName(r.namaDesa) },
          { key: 'domainDesa', label: 'Alamat Website Desa' },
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

  const barData = useMemo(() => {
    return kecChart.slice(0, 8).map((k) => {
      const readable = toReadableName(k.kecamatan);
      return {
        key: k.kecamatan,
        label: readable.length > 9 ? `${readable.slice(0, 8)}…` : readable,
        fullLabel: `Kec. ${readable}`,
        value: k.totalDesa,
        valueLabel: `${k.totalDesa}`,
        subtext: `${k.totalDesa} website desa (${String(k.persen).replace('.', ',')}%)`,
      };
    });
  }, [kecChart]);

  const topKec = kecChart[0] || null;
  const maxKecCount = kecChart.reduce((m, k) => Math.max(m, k.totalDesa || 0), 1);
  const avgPerKec = kpi.totalKecamatan > 0 ? Math.round(kpi.totalDesa / kpi.totalKecamatan) : 0;

  const hasKecFilter = filterItems.length > 0 && selectedKec.length < filterItems.length;
  const isFiltered = hasKecFilter || Boolean(searchQuery);

  const columns = useMemo(
    () => [
      {
        key: 'domainDesa',
        label: 'Alamat Website Desa',
        width: '32%',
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
        width: '18%',
        render: (row) => <span className="tbl-opd-text">{toReadableName(row.namaDesa)}</span>,
      },
      {
        key: 'kecamatan',
        label: 'Kecamatan',
        width: '16%',
        render: (row) => <span className="tbl-muted-text">{toReadableName(row.kecamatan)}</span>,
      },
      {
        key: 'picNama',
        label: 'PIC Desa',
        width: '18%',
        render: (row) => (
          <span className="tbl-pic-mini" title={`${row.picNama} · ${row.picJabatan}`}>
            {row.picNama}
          </span>
        ),
      },
      {
        key: 'keterangan',
        label: 'Kategori',
        width: '16%',
        align: 'right',
        render: (row) => (
          <span className="badge-cat is-web">{toReadableName(row.keterangan || 'Website Desa')}</span>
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
          { label: toReadableName(row.keterangan || 'Website Desa'), className: 'badge-cat is-web' },
          { label: `Kec. ${toReadableName(row.kecamatan)}`, className: 'badge-blue' },
        ]}
        description={`Website resmi Pemerintah Desa ${toReadableName(row.namaDesa)}, Kecamatan ${toReadableName(row.kecamatan)}, Kabupaten Purwakarta.`}
        metaItems={[
          { label: 'Nama Desa', value: `Desa ${toReadableName(row.namaDesa)}` },
          { label: 'Kecamatan', value: `Kec. ${toReadableName(row.kecamatan)}` },
          { label: 'Domain Desa', value: row.domainDesa, mono: true },
          { label: 'Wilayah', value: 'Kabupaten Purwakarta, Jawa Barat' },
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
            Cari alamat website resmi desa (*.desa.id) di seluruh kecamatan Kabupaten Purwakarta beserta kontak pengelolanya
          </p>
        </div>

        <div className="page-head-controls">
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

      {/* Row 1: Hero Banner Hijau-Biru + 2x2 Kartu Metrik Mini */}
      <section className="desa-hero-grid" aria-label="Ringkasan direktori domain desa">
        <article className="insight-card insight-mint desa-hero-banner">
          <div className="insight-head">
            <span className="insight-pill">
              <span className="badge-dot is-dot-green" />
              Direktori Website Resmi Desa
            </span>
            <span className="insight-meta">{kpi.totalKecamatan} kecamatan terdata</span>
          </div>

          <div className="desa-hero-metric">
            <span className="desa-hero-pct">{formatNumber(kpi.totalDesa)}</span>
            <span className="desa-hero-caption">
              website resmi desa <code>*.desa.id</code> tersebar di{' '}
              <strong>{kpi.totalKecamatan} kecamatan</strong> Kabupaten Purwakarta
            </span>
          </div>

          <div className="desa-hero-foot">
            <div className="desa-legend-pills">
              {kecChart.slice(0, 3).map((k) => (
                <button
                  key={k.kecamatan}
                  type="button"
                  className={`insight-chip ${singleKec === k.kecamatan ? 'is-chip-active' : ''}`}
                  onClick={() => handleToggleKec(k.kecamatan)}
                >
                  Kec. {toReadableName(k.kecamatan)} ({k.totalDesa})
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn-pill-dark btn-sm"
              onClick={() => tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              ↓ Lihat Daftar Desa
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

          <article className="bento-card kpi-card kpi-card-compact kpi-tone-green">
            <div className="kpi-top">
              <span className="kpi-title-wrap">
                <span className="kpi-icon-box is-green" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5z" />
                  </svg>
                </span>
                <span className="kpi-label">Total Website Desa</span>
              </span>
              <span className="badge-green-soft">*.desa.id</span>
            </div>
            <div className="kpi-bottom">
              <span className="kpi-value">{formatNumber(kpi.totalDesa)}</span>
              <span className="kpi-unit">desa</span>
            </div>
          </article>

          <article className="bento-card kpi-card kpi-card-compact kpi-tone-cyan">
            <div className="kpi-top">
              <span className="kpi-title-wrap">
                <span className="kpi-icon-box is-cyan" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M4 19h16M7 15V9m5 6V5m5 10v-4" strokeLinecap="round" />
                  </svg>
                </span>
                <span className="kpi-label">Rata-rata / Kec.</span>
              </span>
              <span className="badge-cyan">Sebaran</span>
            </div>
            <div className="kpi-bottom">
              <span className="kpi-value">{formatNumber(avgPerKec)}</span>
              <span className="kpi-unit">desa</span>
            </div>
          </article>

          <article className="bento-card kpi-card kpi-card-compact kpi-tone-amber">
            <div className="kpi-top">
              <span className="kpi-title-wrap">
                <span className="kpi-icon-box is-amber" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5L7 14.5l-5-5 7-1L12 2z" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="kpi-label">Terbanyak</span>
                <InfoTip text="Kecamatan dengan jumlah website desa terbanyak pada pilihan saat ini." />
              </span>
              <span className="badge-amber-soft">{topKec ? `${topKec.totalDesa} desa` : '-'}</span>
            </div>
            <div className="kpi-bottom">
              <span className="kpi-value" style={{ fontSize: '1.15rem', lineHeight: 1.2 }}>
                {topKec ? toReadableName(topKec.kecamatan) : '-'}
              </span>
            </div>
          </article>
        </div>
      </section>

      {/* Row 2: Grafik Jumlah Website Desa per Kecamatan */}
      <section>
        <article className="bento-card chart-card">
          <div className="card-head">
            <div>
              <div className="card-title-row">
                <h2 className="card-title">Jumlah Website Desa per Kecamatan</h2>
                <InfoTip text="Klik salah satu batang kecamatan untuk menyaring daftar website desa di bawah." />
              </div>
              <p className="card-hint">
                {singleKec
                  ? `Menyorot Kec. ${toReadableName(singleKec)} — klik lagi untuk melihat semua kecamatan`
                  : '8 kecamatan dengan jumlah website desa terbanyak · Klik batang untuk menyaring'}
              </p>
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

          <CappedBarChart
            data={barData}
            tone="green"
            selectedKey={singleKec}
            onBarClick={(item) => handleToggleKec(item.key)}
            emptyText="Tidak ada kecamatan yang cocok dengan filter saat ini"
            height={200}
          />
        </article>
      </section>

      {/* Row 3: Daftar Website Desa + Sebaran per Kecamatan */}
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
            minWidth="740px"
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
                const pct = Math.round((k.totalDesa / maxKecCount) * 100);
                return (
                  <li key={k.kecamatan}>
                    <button
                      type="button"
                      className={`owner-row ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleToggleKec(k.kecamatan)}
                    >
                      <span className="owner-info">
                        <span className="owner-name">{toReadableName(k.kecamatan)}</span>
                        <span className="owner-sub">{k.totalDesa} website desa terdaftar</span>
                      </span>
                      <span className="owner-bar-wrap" aria-hidden="true">
                        <span
                          className="owner-bar-fill is-green"
                          style={{ width: `${Math.max(12, pct)}%` }}
                        />
                      </span>
                      <span className="owner-metric">{k.totalDesa}</span>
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
