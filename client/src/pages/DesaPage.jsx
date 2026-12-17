import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import MultiFilterPopover from '../components/MultiFilterPopover.jsx';
import CappedBarChart from '../components/CappedBarChart.jsx';
import DataTableCard from '../components/DataTableCard.jsx';
import CopyButton from '../components/CopyButton.jsx';
import InfoTip from '../components/InfoTip.jsx';
import PurwakartaHero from '../components/PurwakartaHero.jsx';
import TestimonialSliderCard from '../components/TestimonialSliderCard.jsx';
import ClosingLogoMarquee from '../components/ClosingLogoMarquee.jsx';
import FloatingResetButton from '../components/FloatingResetButton.jsx';
import { InlineWebsiteDetail } from '../components/InlineDetailPanel.jsx';
import { DEFAULT_DINAS_LOGO } from '../utils/opdLogos.js';
import { getDesaFilters, getDesaSummary, getDesaList } from '../services/api.js';
import {
  formatNumber,
  toReadableName,
} from '../utils/format.js';

export default function DesaPage({ searchQuery, onClearSearch, resetSignal, onRequestReset, onNavigate }) {
  const tableRef = useRef(null);
  const filterRef = useRef(null);

  const [filterItems, setFilterItems] = useState([]);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [selectedKec, setSelectedKec] = useState([]);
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

  const barData = useMemo(() => {
    return kecChart
      .filter((k) => Number(k.totalDesa || 0) > 0)
      .map((k) => {
        const readable = toReadableName(k.kecamatan);
        return {
          key: k.kecamatan,
          label: readable.length > 12 ? `${readable.slice(0, 11)}…` : readable,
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
        label: 'Website Desa',
        width: 'minmax(0, 1.4fr)',
        render: (row) => (
          <div className="flist-brand-cell">
            <span className="flist-brand-icon" aria-hidden="true">
              <img src={DEFAULT_DINAS_LOGO} alt="" loading="lazy" decoding="async" />
            </span>
            <div className="flist-brand-copy">
              <button
                type="button"
                className="flist-primary-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRowClick(row);
                }}
                title="Klik untuk melihat info lengkap website desa & kontak PIC"
              >
                {row.domainDesa}
              </button>
              <span className="flist-sub-line">Desa {toReadableName(row.namaDesa)}</span>
            </div>
          </div>
        ),
      },
      {
        key: 'kecamatan',
        label: 'Wilayah',
        width: 'minmax(0, 0.95fr)',
        render: (row) => (
          <div className="flist-opd-cell">
            <strong className="flist-opd-main">Kec. {toReadableName(row.kecamatan)}</strong>
            <span className="flist-sub-line">Kabupaten Purwakarta</span>
          </div>
        ),
      },
      {
        key: 'picNama',
        label: 'Kategori & PIC',
        width: 'minmax(0, 1fr)',
        render: (row) => (
          <div className="flist-type-cell">
            <span className="flist-type-icon is-web" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5z" />
              </svg>
            </span>
            <div className="flist-type-copy">
              <strong className="flist-type-title">{toReadableName(row.keterangan || 'Website Desa')}</strong>
              <span className="flist-sub-line" title={row.picNama}>
                PIC: {row.picNama || 'Belum ditetapkan'}
              </span>
            </div>
          </div>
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
    <div className="page-stack page-theme-green">
      {/* HERO Website Desa.id (Tema Hijau Pembeda) */}
      <PurwakartaHero
        themeTone="green"
        headlinePrefix="Direktori"
        headlineHighlight="Website Desa.id"
        headlineLine2="Kabupaten Purwakarta"
        subtitle="Cari alamat website resmi pemerintah desa (*.desa.id) di seluruh wilayah kecamatan Kabupaten Purwakarta beserta kontak pengelolanya."
        ctaLabel="Lihat Daftar Desa"
        bubbles={{
          left: 'Mau cek website resmi desa?',
          right: 'Tersedia 133 desa di 17 kecamatan.',
        }}
        onCtaClick={() => filterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      />

      {/* Bar Filter Wilayah */}
      <div ref={filterRef} className="filter-hub-card">
        <div className="filter-hub-copy">
          <h2 className="filter-hub-title">Filter Wilayah Kecamatan</h2>
          <p className="filter-hub-sub">Pilih satu atau beberapa kecamatan untuk menyaring sebaran grafik dan tabel desa</p>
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

      {/* Row 1: 4 Kartu Metrik KPI (Full Width, Serasi & Lega) */}
      <section className="kpi-grid-4" aria-label="Ringkasan direktori domain desa">
        <article className="bento-card kpi-card kpi-tone-blue">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-blue" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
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
          <p className="kpi-helper">Wilayah kecamatan yang terdata di Purwakarta</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-green">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-green" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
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
          <p className="kpi-helper">Website resmi desa yang dapat diakses publik</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-cyan">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-cyan" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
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
          <p className="kpi-helper">Rata-rata jumlah website desa tiap kecamatan</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-amber">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-amber" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
                </svg>
              </span>
              <span className="kpi-label">Cakupan Wilayah</span>
            </span>
            <span className="badge-amber-soft">Purwakarta</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">
              {filterItems.length > 0 ? Math.round((kpi.totalKecamatan / filterItems.length) * 100) : 100}%
            </span>
            <span className="kpi-unit">wilayah</span>
          </div>
          <p className="kpi-helper">Proporsi kecamatan yang ditampilkan pada filter saat ini</p>
        </article>
      </section>

      {/* Row 2: Panel Khusus Grafik Sebaran Website Desa per Kecamatan (Full Width, Lega) */}
      <section aria-label="Grafik sebaran website desa per kecamatan">
        <article className="bento-card chart-card">
          <div className="card-head">
            <div>
              <div className="card-title-row">
                <h2 className="card-title">Sebaran Website Desa per Kecamatan</h2>
                <InfoTip text="Klik salah satu batang kecamatan untuk menyaring daftar website desa di bawah." />
              </div>
              <p className="card-hint">
                {singleKec
                  ? `Menampilkan Kec. ${toReadableName(singleKec)} — klik lagi untuk melihat semua kecamatan`
                  : `Menampilkan seluruh ${barData.length} kecamatan · Scroll di area grafik atau geser slider untuk melihat semuanya`}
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
            itemLabel="kecamatan"
            selectedKey={singleKec}
            onBarClick={(item) => handleToggleKec(item.key)}
            emptyText="Tidak ada kecamatan yang cocok dengan filter saat ini"
            height={256}
          />
        </article>
      </section>

      {/* Row 4: Panel Khusus Daftar Website Desa.id (Full Width, Lega) */}
      <section ref={tableRef} aria-label="Daftar website resmi desa">
        <article className="bento-card table-card">
          <div className="flist-section-head">
            <h2 className="flist-section-title">Daftar Website Resmi Desa.id</h2>
            <p className="flist-section-hint">
              Klik alamat website desa atau baris mana saja untuk melihat <strong>info lengkap desa &amp; kontak pengelola (PIC)</strong>
            </p>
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
            getCopyText={(row) => row.domainDesa}
            emptyTitle="Tidak ada data desa yang cocok"
            emptyDescription="Coba hapus filter atau kata kunci pencarian untuk melihat seluruh desa."
            onResetFilter={isFiltered ? onRequestReset : undefined}
          />
        </article>
      </section>

      {/* Row 5: Panel Khusus Direktori Kecamatan (Full Width Grid, Lega) */}
      <section aria-label="Sebaran website desa per kecamatan">
        <article className="bento-card rank-card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Direktori Kecamatan ({kecChart.length})</h2>
              <p className="card-hint">Klik nama kecamatan untuk menyaring daftar desanya di tabel</p>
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
            <ul className="owner-grid" role="list">
              {kecChart.map((k) => {
                const isActive = singleKec === k.kecamatan;
                return (
                  <li key={k.kecamatan}>
                    <button
                      type="button"
                      className={`owner-row ${isActive ? 'is-active' : ''}`}
                      onClick={() => {
                        handleToggleKec(k.kecamatan);
                        tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                    >
                      <span className="owner-info">
                        <span className="owner-name">{toReadableName(k.kecamatan)}</span>
                        <span className="owner-sub">{k.totalDesa} website desa terdaftar</span>
                      </span>
                      <span className="owner-pill-count">{k.totalDesa}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      <TestimonialSliderCard activePage="desa" />
      <ClosingLogoMarquee activePage="desa" onNavigate={onNavigate} />

      <FloatingResetButton
        visible={isFiltered}
        label={singleKec ? `Kec. ${toReadableName(singleKec)}` : 'Tampilkan semua desa'}
        onReset={onRequestReset}
      />
    </div>
  );
}
