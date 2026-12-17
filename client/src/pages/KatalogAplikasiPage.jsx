import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { PieChart, Pie, Cell } from 'recharts';
import MultiFilterPopover from '../components/MultiFilterPopover.jsx';
import DataTableCard from '../components/DataTableCard.jsx';
import CopyButton from '../components/CopyButton.jsx';
import InfoTip from '../components/InfoTip.jsx';
import PurwakartaHero from '../components/PurwakartaHero.jsx';
import TestimonialSliderCard from '../components/TestimonialSliderCard.jsx';
import ClosingLogoMarquee from '../components/ClosingLogoMarquee.jsx';
import FloatingResetButton from '../components/FloatingResetButton.jsx';
import { InlineWebsiteDetail } from '../components/InlineDetailPanel.jsx';
import { getOpdLogo, DEFAULT_DINAS_LOGO } from '../utils/opdLogos.js';
import {
  getKatalogFilters,
  getKatalogSummary,
  getKatalogList,
} from '../services/api.js';
import {
  formatNumber,
  formatPercent,
  toReadableName,
  getInitials,
  getAvatarTone,
} from '../utils/format.js';

const LAYANAN_OPTIONS = [
  { id: 'all', label: 'Semua' },
  { id: 'Layanan Publik', label: 'Layanan Publik' },
  { id: 'Layanan Administrasi', label: 'Administrasi' },
];

const KATEGORI_LABEL_MAP = {
  DINAS: 'Dinas Daerah',
  BADAN: 'Badan Daerah',
  KECAMATAN: 'Kecamatan',
  SEKRETARIAT: 'Sekretariat',
  INSPEKTORAT: 'Inspektorat',
  RSUD: 'RSUD',
  SATPOL: 'Satpol PP',
};

const KATEGORI_TONES = ['is-blue', 'is-cyan', 'is-green', 'is-amber'];

function formatKategoriLabel(raw) {
  const key = String(raw || 'LAINNYA').toUpperCase();
  return KATEGORI_LABEL_MAP[key] || toReadableName(key.replace(/_/g, ' '));
}

export default function KatalogAplikasiPage({ searchQuery, onClearSearch, resetSignal, onRequestReset, onNavigate }) {
  const tableRef = useRef(null);
  const filterRef = useRef(null);

  const [filterItems, setFilterItems] = useState([]);
  const [filtersLoaded, setFiltersLoaded] = useState(false);
  const [selectedNames, setSelectedNames] = useState([]);

  const [layananFilter, setLayananFilter] = useState('all');
  const [expandedRowId, setExpandedRowId] = useState(null);

  const [summary, setSummary] = useState({
    kpi: { totalAplikasi: 0, totalUrl: 0, totalPublik: 0, totalAdministrasi: 0 },
    tabCounts: { all: 0, publik: 0, administrasi: 0 },
    byLayanan: [],
    byKategori: [],
    topInstansi: [],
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
    setLayananFilter('all');
    setExpandedRowId(null);
    setPage(1);
  }, [resetSignal, filtersLoaded, filterItems]);

  useEffect(() => {
    setPage(1);
    setExpandedRowId(null);
  }, [searchQuery]);

  // Summary selalu tersinkron penuh dengan SEMUA filter (layanan, instansi, search)
  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    getKatalogSummary(
      {
        selectedNames,
        allCount: filterItems.length,
        layanan: layananFilter,
        search: searchQuery,
      },
      controller.signal
    )
      .then((res) => {
        setSummary({
          kpi: res.kpi || { totalAplikasi: 0, totalUrl: 0, totalPublik: 0, totalAdministrasi: 0 },
          tabCounts: res.tabCounts || { all: 0, publik: 0, administrasi: 0 },
          byLayanan: res.byLayanan || [],
          byKategori: res.byKategori || [],
          topInstansi: res.topInstansi || [],
        });
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(`Gagal memuat ringkasan katalog: ${err.message}`);
      });
    return () => controller.abort();
  }, [filtersLoaded, selectedNames, filterItems.length, layananFilter, searchQuery]);

  useEffect(() => {
    if (!filtersLoaded) return;
    const controller = new AbortController();
    setTableData((prev) => ({ ...prev, loading: true }));
    getKatalogList(
      {
        layanan: layananFilter,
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
  }, [filtersLoaded, layananFilter, selectedNames, filterItems.length, searchQuery, page]);

  const handleSelectedChange = useCallback((nextNames) => {
    setSelectedNames(nextNames);
    setExpandedRowId(null);
    setPage(1);
  }, []);

  const singleSelectedName = selectedNames.length === 1 ? selectedNames[0] : null;

  const handleToggleInstansi = useCallback(
    (opdName) => {
      if (!opdName) return;
      if (singleSelectedName === opdName) {
        setSelectedNames(filterItems.map((i) => i.key));
      } else {
        setSelectedNames([opdName]);
      }
      setExpandedRowId(null);
      setPage(1);
    },
    [singleSelectedName, filterItems]
  );

  const handleFocusInstansi = useCallback((opdName) => {
    if (opdName) setSelectedNames([opdName]);
    setExpandedRowId(null);
    setPage(1);
    tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleRowClick = useCallback((row) => {
    setExpandedRowId((prev) => (prev === row.id ? null : row.id));
  }, []);

  const { kpi, tabCounts, byLayanan, byKategori, topInstansi } = summary;
  const publikPct = kpi.totalUrl > 0 ? Math.round((kpi.totalPublik / kpi.totalUrl) * 100) : 0;
  const maxInstansiTotal = topInstansi.reduce((m, s) => Math.max(m, s.total || 0), 1);

  const ringData = useMemo(
    () => [
      { name: 'Layanan Publik', value: kpi.totalPublik || 0, color: '#24A46B' },
      { name: 'Layanan Administrasi', value: kpi.totalAdministrasi || 0, color: '#E29D26' },
    ],
    [kpi.totalPublik, kpi.totalAdministrasi]
  );

  const hasNameFilter = filterItems.length > 0 && selectedNames.length < filterItems.length;
  const isFiltered = hasNameFilter || layananFilter !== 'all' || Boolean(searchQuery);

  const columns = useMemo(
    () => [
      {
        key: 'url',
        label: 'Aplikasi / URL',
        width: 'minmax(0, 1.45fr)',
        render: (row) => {
          const logoSrc = getOpdLogo(row.singkatan, row.namaAplikasi);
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
                  title="Klik untuk melihat detail aplikasi & kontak PIC"
                >
                  {row.namaLayanan || row.url}
                </button>
                <span className="flist-sub-line tbl-mono" title={row.url}>
                  {row.url}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        key: 'namaAplikasi',
        label: 'Instansi',
        width: 'minmax(0, 1.05fr)',
        render: (row) => (
          <div className="flist-opd-cell">
            <strong className="flist-opd-main" title={toReadableName(row.namaAplikasi)}>
              {row.singkatan || toReadableName(row.namaAplikasi)}
            </strong>
            <span className="flist-sub-line" title={toReadableName(row.namaAplikasi)}>
              {toReadableName(row.namaAplikasi)}
            </span>
          </div>
        ),
      },
      {
        key: 'layanan',
        label: 'Sektor & PIC',
        width: 'minmax(0, 0.95fr)',
        render: (row) => {
          const isPublik = row.layanan === 'Layanan Publik';
          return (
            <div className="flist-type-cell">
              <span className={`flist-type-icon ${isPublik ? 'is-web' : 'is-app'}`} aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div className="flist-type-copy">
                <strong className="flist-type-title">
                  {isPublik ? 'Layanan Publik' : 'Administrasi'}
                </strong>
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
        title={row.namaLayanan || row.url}
        subtitle={`${row.url} · ${toReadableName(row.namaAplikasi)}${row.singkatan ? ` (${row.singkatan})` : ''}`}
        domain={row.url}
        badges={[
          {
            label: row.layanan,
            className: `badge-cat ${row.layanan === 'Layanan Publik' ? 'is-web' : 'is-app'}`,
          },
          ...(row.kategori
            ? [{ label: formatKategoriLabel(row.kategori), className: 'badge-blue' }]
            : []),
        ]}
        description={row.deskripsi}
        metaItems={[
          { label: 'Dinas / Instansi', value: toReadableName(row.namaAplikasi) },
          { label: 'Kategori Instansi', value: formatKategoriLabel(row.kategori) },
          { label: 'Sektor Layanan', value: row.layanan },
          { label: 'Alamat URL', value: row.url, mono: true },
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
    <div className="page-stack page-theme-violet">
      {/* HERO Katalog Aplikasi (Tema Ungu Pembeda) */}
      <PurwakartaHero
        themeTone="violet"
        headlinePrefix="Direktori"
        headlineHighlight="Katalog Aplikasi"
        headlineLine2="Kabupaten Purwakarta"
        subtitle="Jelajahi seluruh aplikasi layanan publik dan sistem administrasi pemerintahan beserta informasi instansi pengelola serta kontak PIC."
        ctaLabel="Lihat Katalog"
        bubbles={{
          left: 'Butuh layanan online pemerintah?',
          right: 'Pilih sektor & lihat katalog aplikasinya.',
        }}
        onCtaClick={() => filterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      />

      {/* Bar Filter & Kontrol Utama */}
      <div ref={filterRef} className="filter-hub-card">
        <div className="filter-hub-copy">
          <h2 className="filter-hub-title">Filter Katalog Aplikasi</h2>
          <p className="filter-hub-sub">Saring aplikasi berdasarkan sektor layanan atau pilih instansi pengelola tertentu</p>
        </div>

        <div className="page-head-controls">
          <div className="ctrl-group">
            <span className="ctrl-label">Sektor Layanan</span>
            <div className="seg-control" role="tablist" aria-label="Pilih sektor layanan aplikasi">
              {LAYANAN_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={layananFilter === opt.id}
                  className={`seg-btn ${layananFilter === opt.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setLayananFilter(opt.id);
                    setExpandedRowId(null);
                    setPage(1);
                  }}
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
              allLabel={`Semua Instansi (${filterItems.length || 25})`}
              items={filterItems}
              selectedKeys={selectedNames}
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
            {layananFilter !== 'all' && (
              <span className="filter-chip">
                {layananFilter}
                <button
                  type="button"
                  onClick={() => {
                    setLayananFilter('all');
                    setPage(1);
                  }}
                  aria-label="Hapus filter layanan"
                >
                  ×
                </button>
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
                <button type="button" onClick={onClearSearch} aria-label="Hapus kata kunci">
                  ×
                </button>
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

      {/* Row 1: 4 Kartu KPI Berwarna Lembut Berbeda */}
      <section className="kpi-grid-4" aria-label="Ringkasan katalog aplikasi">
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
            <span className="badge-blue">{formatPercent(kpi.totalAplikasi, filterItems.length || 25, 0)}</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalAplikasi)}</span>
            <span className="kpi-unit">instansi</span>
          </div>
          <p className="kpi-helper">Instansi penyedia layanan digital resmi</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-violet">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-violet" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                </svg>
              </span>
              <span className="kpi-label">Total Aplikasi</span>
              <InfoTip text="Jumlah seluruh aplikasi dan layanan web digital yang tersedia sesuai filter aktif." />
            </span>
            <span className="badge-violet-soft">Terdata</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalUrl)}</span>
            <span className="kpi-unit">layanan</span>
          </div>
          <p className="kpi-helper">Gabungan layanan publik & administrasi</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-green">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-green" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </span>
              <span className="kpi-label">Layanan Publik</span>
              <InfoTip text="Aplikasi dan portal informasi yang dapat langsung dimanfaatkan oleh masyarakat umum." />
            </span>
            <span className="badge-green-soft">{formatPercent(kpi.totalPublik, kpi.totalUrl)}</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalPublik)}</span>
            <span className="kpi-unit">layanan</span>
          </div>
          <p className="kpi-helper">Layanan langsung bagi masyarakat umum</p>
        </article>

        <article className="bento-card kpi-card kpi-tone-amber">
          <div className="kpi-top">
            <span className="kpi-title-wrap">
              <span className="kpi-icon-box is-amber" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <path d="M14 2v6h6M8 13h8M8 17h5" />
                </svg>
              </span>
              <span className="kpi-label">Administrasi</span>
              <InfoTip text="Sistem informasi pendukung tata kelola dan operasional administrasi pemerintahan." />
            </span>
            <span className="badge-amber-soft">{formatPercent(kpi.totalAdministrasi, kpi.totalUrl)}</span>
          </div>
          <div className="kpi-bottom">
            <span className="kpi-value">{formatNumber(kpi.totalAdministrasi)}</span>
            <span className="kpi-unit">layanan</span>
          </div>
          <p className="kpi-helper">Sistem pendukung administrasi pemerintahan</p>
        </article>
      </section>

      {/* Row 2: Panel Khusus Sektor Layanan & Kategori Instansi (Netral, Lega) */}
      <section aria-label="Sektor layanan dan kategori instansi">
        <article className="bento-card breakdown-card">
          <div className="card-head">
            <div>
              <div className="card-title-row">
                <h2 className="card-title">Sektor & Kategori Instansi</h2>
                <InfoTip text="Layanan Publik ditujukan langsung untuk masyarakat umum. Layanan Administrasi mendukung operasional pemerintahan." />
              </div>
              <p className="card-hint">Klik sektor layanan untuk menyaring seluruh panel</p>
            </div>
            <div className="mini-ring" title={`${publikPct}% merupakan Layanan Publik`}>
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
              <span className="mini-ring-text">{publikPct}%</span>
            </div>
          </div>

          <div className="breakdown-wide-grid">
            <div className="bk-section">
              <span className="bk-group-label">Sektor Layanan (bisa diklik)</span>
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

            <div className="bk-section">
              <span className="bk-group-label">Sebaran Kategori Instansi</span>
              {byKategori.length === 0 ? (
                <span className="tbl-muted-text">Tidak ada data</span>
              ) : (
                byKategori.map((kat, idx) => {
                  const pct = kpi.totalUrl > 0 ? Math.round((kat.total / kpi.totalUrl) * 100) : 0;
                  const toneClass = KATEGORI_TONES[idx % KATEGORI_TONES.length];
                  return (
                    <div key={kat.kategori} className="bk-row">
                      <div className="bk-row-head">
                        <span className="bk-name">{formatKategoriLabel(kat.kategori)}</span>
                        <span className="bk-val">
                          <strong>{kat.total}</strong> ({pct}%)
                        </span>
                      </div>
                      <div className="bk-track">
                        <span
                          className={`bk-fill ${toneClass}`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </article>
      </section>

      {/* Row 4: Panel Khusus Tabel Lengkap Katalog Aplikasi (Full Width, Lega) */}
      <section ref={tableRef} aria-label="Daftar lengkap katalog aplikasi">
        <article className="bento-card table-card">
          <div className="flist-section-head">
            <h2 className="flist-section-title">Daftar Lengkap Katalog Aplikasi</h2>
            <p className="flist-section-hint">
              Klik alamat aplikasi atau baris mana saja untuk melihat <strong>deskripsi layanan, instansi, &amp; kontak PIC</strong>
            </p>

            <div className="inline-tabs" role="tablist" aria-label="Pilih tab sektor layanan">
              <button
                type="button"
                role="tab"
                aria-selected={layananFilter === 'all'}
                className={`inline-tab ${layananFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => {
                  setLayananFilter('all');
                  setExpandedRowId(null);
                  setPage(1);
                }}
              >
                Semua <span>{tabCounts.all}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={layananFilter === 'Layanan Publik'}
                className={`inline-tab ${layananFilter === 'Layanan Publik' ? 'is-active' : ''}`}
                onClick={() => {
                  setLayananFilter('Layanan Publik');
                  setExpandedRowId(null);
                  setPage(1);
                }}
              >
                Layanan Publik <span>{tabCounts.publik}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={layananFilter === 'Layanan Administrasi'}
                className={`inline-tab ${layananFilter === 'Layanan Administrasi' ? 'is-active' : ''}`}
                onClick={() => {
                  setLayananFilter('Layanan Administrasi');
                  setExpandedRowId(null);
                  setPage(1);
                }}
              >
                Administrasi <span>{tabCounts.administrasi}</span>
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
            getCopyText={(row) => row.url}
            emptyTitle="Tidak ada aplikasi ditemukan"
            emptyDescription="Coba pilih sektor 'Semua' atau klik tombol di bawah untuk mengembalikan daftar lengkap."
            onResetFilter={isFiltered ? onRequestReset : undefined}
          />
        </article>
      </section>

      {/* Row 5: Panel Khusus Layanan per Instansi (Logo Resmi, Netral) */}
      <section aria-label="Layanan per instansi">
        <article className="bento-card server-card">
          <div className="card-head">
            <div>
              <div className="card-title-row">
                <h2 className="card-title">Sebaran Layanan per Instansi ({topInstansi.length})</h2>
                <InfoTip text="Menampilkan seluruh instansi sesuai filter. Klik nama instansi untuk menyaring daftar aplikasinya." />
              </div>
              <p className="card-hint">
                Klik salah satu instansi di bawah untuk menyaring daftar aplikasinya di tabel
              </p>
            </div>
            {singleSelectedName && (
              <button
                type="button"
                className="link-subtle"
                onClick={() => handleSelectedChange(filterItems.map((i) => i.key))}
              >
                Lihat Semua
              </button>
            )}
          </div>

          {topInstansi.length === 0 ? (
            <div className="panel-empty">Tidak ada instansi pada filter ini.</div>
          ) : (
            <ul className="owner-grid" role="list">
              {topInstansi.map((inst) => {
                const isSelected = singleSelectedName === inst.namaAplikasi;
                const fullName = toReadableName(inst.namaAplikasi);
                const logoSrc = getOpdLogo(inst.singkatan, inst.namaAplikasi);
                return (
                  <li key={inst.namaAplikasi}>
                    <button
                      type="button"
                      className={`owner-row ${isSelected ? 'is-active' : ''}`}
                      onClick={() => {
                        handleToggleInstansi(inst.namaAplikasi);
                        tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      title={`Klik untuk menyaring layanan milik ${fullName}`}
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
                        <span className="owner-name">{inst.singkatan || fullName}</span>
                        <span className="owner-sub">
                          {inst.publik} publik · {inst.administrasi} administrasi
                        </span>
                      </span>
                      <span className="owner-pill-count">{inst.total}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      <TestimonialSliderCard activePage="katalog" />
      <ClosingLogoMarquee activePage="katalog" onNavigate={onNavigate} />

      <FloatingResetButton
        visible={isFiltered}
        label={singleSelectedName ? toReadableName(singleSelectedName) : 'Tampilkan semua katalog'}
        onReset={onRequestReset}
      />
    </div>
  );
}
