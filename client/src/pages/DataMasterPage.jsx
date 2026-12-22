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

const OTHER_PAGES = [
  {
    id: 'subdomain',
    badge: 'Direktori Web',
    tone: 'blue',
    title: 'Data Subdomain',
    desc: '101 alamat website resmi & subdomain instansi Purwakarta beserta kontak PIC.',
  },
  {
    id: 'katalog',
    badge: 'Layanan Digital',
    tone: 'violet',
    title: 'Katalog Aplikasi',
    desc: 'Daftar aplikasi layanan publik dan administrasi pemerintahan per instansi.',
  },
  {
    id: 'desa',
    badge: 'Wilayah Desa',
    tone: 'green',
    title: 'Website Desa.id',
    desc: '133 website resmi desa (*.desa.id) tersebar di 17 kecamatan Purwakarta.',
  },
];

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

  const [jenisFilter, setJenisFilter] = useState('all');
  const [subJenisFilter, setSubJenisFilter] = useState('all');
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

  const handleSelectJenis = useCallback((nextJenis, shouldScroll = false) => {
    setJenisFilter(nextJenis);
    setSubJenisFilter('all');
    setPage(1);
    if (shouldScroll) {
      setTimeout(() => {
        tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, []);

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
        render: (row) => (
          <div className="flist-opd-cell">
            <span className="flist-type-title">{row.subJenis || row.jenis}</span>
            <span className="flist-sub-line">Kab. Purwakarta</span>
          </div>
        ),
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
    const c = summary.counts[jenisFilter] ?? 0;
    return `${jenisFilter} (${c})`;
  }, [jenisFilter, summary]);

  return (
    <div className="page-stack page-theme-amber">
      {/* PANGGUNG UTAMA BERANIMASI (00:00-00:06.5): Intro Kartu OPD Mekar -> Masuk Folder OPD */}
      <MasterScrollStage
        counts={summary.counts}
        activeJenis={jenisFilter}
        loading={summary.loading}
        searchQuery={rawSearchQuery ?? searchQuery}
        onSearchChange={onSearchChange}
        onSearchSubmit={onSearchSubmit}
        onSelectJenis={(next) => handleSelectJenis(next, next !== 'all')}
        onScrollToTable={() => tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        foldersAnchorRef={folderRef}
      />

      {error && (
        <div className="alert-banner" role="alert">
          {error}
        </div>
      )}

      {/* SOROTAN EDITORIAL (00:07-00:09.5) + STRIP LOGO INSTANSI (00:11) */}
      <MasterEditorialSpotlight
        counts={summary.counts}
        onSelectJenis={handleSelectJenis}
        onNavigate={onNavigate}
      />

      {/* Bar Status Filter Aktif */}
      {isFiltered && (
        <div className="active-filter-bar" role="status">
          <div className="active-filter-left">
            <span className="active-filter-label">Filter sedang aktif:</span>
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
            Tampilkan Semua Data
          </button>
        </div>
      )}

      {/* DAFTAR NAMA & JENIS DATA MASTER (Gaya Kartu Baris Mengambang) */}
      <section ref={tableRef} style={{ scrollMarginTop: '92px' }} aria-label="Daftar data master instansi dan wilayah">
        <article className="bento-card table-card">
          <div className="flist-section-head">
            <h2 className="flist-section-title">Daftar Data Master Instansi</h2>
            <p className="flist-section-hint">
              Menampilkan daftar resmi <strong>nama perangkat daerah dan jenisnya</strong> di Kabupaten Purwakarta ({activeCountLabel})
            </p>

            {/* Tab Pilihan Jenis */}
            <div className="inline-tabs" role="tablist" aria-label="Pilih jenis data master">
              {JENIS_TABS.map((tab) => {
                const cnt = tab.id === 'all' ? summary.totalMasterCore : summary.counts[tab.id] ?? 0;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={jenisFilter === tab.id}
                    className={`inline-tab ${jenisFilter === tab.id ? 'is-active' : ''}`}
                    onClick={() => handleSelectJenis(tab.id, false)}
                  >
                    {tab.label} <span>{cnt}</span>
                  </button>
                );
              })}
            </div>

            {/* Sub-filter khusus jenis OPD (Dinas, Badan, Sekretariat, Inspektorat, RSUD, Satpol PP) */}
            {jenisFilter === 'OPD' && summary.opdBreakdown.length > 0 && (
              <div className="master-sub-pills" role="group" aria-label="Saring sub-jenis OPD">
                <button
                  type="button"
                  className={`master-sub-pill ${subJenisFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => { setSubJenisFilter('all'); setPage(1); }}
                >
                  Semua OPD ({summary.counts.OPD})
                </button>
                {summary.opdBreakdown.map((item) => (
                  <button
                    key={item.subJenis}
                    type="button"
                    className={`master-sub-pill ${subJenisFilter === item.subJenis ? 'is-active' : ''}`}
                    onClick={() => { setSubJenisFilter(item.subJenis); setPage(1); }}
                  >
                    {item.subJenis} ({item.count})
                  </button>
                ))}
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

      {/* JELAJAHI HALAMAN LAINNYA (Subdomain, Katalog Aplikasi, Website Desa.id) */}
      <section className="bento-card master-pages-hub" aria-label="Halaman direktori lainnya">
        <div className="master-hub-head">
          <h2 className="card-title">Halaman Direktori Lainnya</h2>
          <p className="card-hint">
            Lanjutkan penelusuran ke halaman alamat website dinas, katalog aplikasi publik, dan direktori website desa
          </p>
        </div>

        <div className="master-hub-grid">
          {OTHER_PAGES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`master-hub-card is-tone-${item.tone}`}
              onClick={() => onNavigate?.(item.id)}
            >
              <span className="master-hub-badge">{item.badge}</span>
              <strong className="master-hub-title">{item.title}</strong>
              <span className="master-hub-desc">{item.desc}</span>
              <span className="master-hub-cta">Buka Halaman →</span>
            </button>
          ))}
        </div>
      </section>

      <ClosingLogoMarquee activePage="master" onNavigate={onNavigate} />

      <FloatingResetButton
        visible={isFiltered}
        label={jenisFilter !== 'all' ? jenisFilter : 'Tampilkan semua data'}
        onReset={onRequestReset}
      />
    </div>
  );
}
