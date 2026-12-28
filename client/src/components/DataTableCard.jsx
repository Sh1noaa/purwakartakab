import React, { useEffect } from 'react';
import CopyButton from './CopyButton.jsx';

// Daftar data bergaya kartu baris melayang
export default function DataTableCard({
  columns = [], // [{ key, label, width?, align?, render? }]
  rows = [],
  total = 0,
  page = 1,
  limit = 25,
  from = 0,
  to = 0,
  loading = false,
  onPageChange,
  emptyTitle = 'Tidak ada data',
  emptyDescription = 'Coba ubah filter atau kata kunci pencarian.',
  errorMessage = '',
  onRetry,
  suggestions = [],
  onSelectSuggestion,
  onResetFilter,
  expandedRowId = null,
  onRowClick,
  renderExpandedRow,
  getCopyText, // optional: (row) => string untuk tombol Salin kotak ala referensi
  gridTemplate, // optional CSS grid-template-columns untuk desktop
  twoColumn = false, // optional: tampilkan kartu 2 kolom sejajar agar tidak terlalu panjang ke bawah
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const canPrev = page > 1 && !loading;
  const canNext = page < totalPages && !loading;
  const startIdx = (page - 1) * limit;
  const isExpandable = typeof onRowClick === 'function' && typeof renderExpandedRow === 'function';

  const colTemplate =
    gridTemplate ||
    `${columns.map((c) => c.width || 'minmax(0, 1fr)').join(' ')}${isExpandable ? ' auto' : ''}`;

  // Tutup detail baris yang terbuka dengan tombol Escape agar navigasi keyboard cepat
  useEffect(() => {
    if (!isExpandable || expandedRowId === null || expandedRowId === undefined) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      const expandedRow = rows.find((r, i) => (r.id ?? `${page}-${i}`) === expandedRowId);
      if (expandedRow) {
        onRowClick(expandedRow);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpandable, expandedRowId, rows, page, onRowClick]);

  const handleRowMouseClick = (e, row) => {
    if (!isExpandable) return;
    if (e.target.closest('a, button, input')) return;
    onRowClick(row);
  };

  return (
    <div className="flist-root">
      {/* Header Kolom Minimalis (Desktop — disembunyikan pada mode 2 kolom) */}
      {!twoColumn && (
        <div
          className="flist-head"
          style={{ gridTemplateColumns: colTemplate }}
          aria-hidden="true"
        >
          {columns.map((col) => (
            <span
              key={col.key}
              className={`flist-th ${col.align === 'right' ? 'is-right' : col.align === 'center' ? 'is-center' : ''}`}
            >
              {col.label}
            </span>
          ))}
          {isExpandable && <span className="flist-th is-right">Aksi</span>}
        </div>
      )}

      {/* Daftar Kartu Baris Melayang */}
      <div className={`flist-body ${twoColumn ? 'is-two-col' : ''}`} role="list">
        {loading && rows.length === 0 ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={`sk-${i}`} className="flist-card flist-sk-card" aria-hidden="true">
              <span className="skeleton sk-line" style={{ width: '36%' }} />
              <span className="skeleton sk-line" style={{ width: '24%' }} />
              <span className="skeleton sk-line" style={{ width: '18%' }} />
            </div>
          ))
        ) : errorMessage ? (
          <div className="flist-empty flist-error-state" role="alert">
            <p className="tbl-empty-title">Gagal memuat daftar data</p>
            <p className="tbl-empty-desc">{errorMessage}</p>
            {typeof onRetry === 'function' && (
              <button type="button" className="btn-soft btn-sm" onClick={onRetry}>
                Coba Muat Ulang
              </button>
            )}
          </div>
        ) : rows.length === 0 ? (
          <div className="flist-empty" role="status">
            <p className="tbl-empty-title">{emptyTitle}</p>
            {Array.isArray(suggestions) && suggestions.length > 0 && typeof onSelectSuggestion === 'function' ? (
              <div className="fuzzy-suggest-box">
                <span className="fuzzy-suggest-label">Mungkin maksud Anda:</span>
                <div className="fuzzy-suggest-chips">
                  {suggestions.map((s) => (
                    <button
                      key={`${s.query}-${s.label}`}
                      type="button"
                      className="fuzzy-suggest-chip"
                      onClick={() => onSelectSuggestion(s.query)}
                    >
                      <span>{s.label}</span>
                      {s.sub && <small>{s.sub}</small>}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="tbl-empty-desc">{emptyDescription}</p>
            )}
            {onResetFilter && (
              <button type="button" className="btn-soft btn-sm" onClick={onResetFilter}>
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          rows.map((row, idx) => {
            const rowKey = row.id ?? `${page}-${idx}`;
            const isExpanded = isExpandable && expandedRowId === rowKey;
            const copyVal = typeof getCopyText === 'function' ? getCopyText(row) : null;

            return (
              <div
                key={rowKey}
                role="listitem"
                className={`flist-card ${twoColumn ? 'is-two-col-card' : ''} ${isExpandable ? 'is-clickable' : ''} ${isExpanded ? 'is-expanded' : ''}`}
              >
                <div
                  className={`flist-row ${twoColumn ? 'is-two-col-row' : ''}`}
                  style={twoColumn ? undefined : { gridTemplateColumns: colTemplate }}
                  onClick={(e) => handleRowMouseClick(e, row)}
                >
                  {columns.map((col) => (
                    <div
                      key={col.key}
                      className={`flist-cell ${col.cellClass || ''} ${
                        col.align === 'right' ? 'is-right' : col.align === 'center' ? 'is-center' : ''
                      }`}
                    >
                      {col.label && <span className="sr-only">{col.label}: </span>}
                      {col.render ? col.render(row, startIdx + idx) : row[col.key]}
                    </div>
                  ))}

                  {isExpandable && (
                    <div className="flist-actions">
                      {copyVal && (
                        <CopyButton
                          text={copyVal}
                          label={`Salin ${copyVal}`}
                          className="flist-copy-square"
                        />
                      )}
                      <button
                        type="button"
                        className={`flist-detail-btn ${isExpanded ? 'is-open' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRowClick(row);
                        }}
                        aria-expanded={isExpanded}
                        aria-label={isExpanded ? 'Tutup detail' : 'Lihat info lengkap'}
                      >
                        {isExpanded ? 'Tutup ▴' : 'Detail ▾'}
                      </button>
                    </div>
                  )}
                </div>

                {isExpanded && (
                  <div className="flist-expand-body">
                    {renderExpandedRow(row)}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer Paginasi Rapi */}
      <div className="tbl-footer flist-footer">
        <span className="tbl-range" role="status" aria-live="polite">
          {total === 0 ? (
            'Menampilkan 0 data'
          ) : (
            <>
              Menampilkan <strong>{from}–{to}</strong> dari <strong>{total}</strong> data
            </>
          )}
        </span>

        <div className="tbl-pager" role="navigation" aria-label="Paginasi daftar">
          <span className="tbl-page-info">
            Hal {total === 0 ? 0 : page} / {total === 0 ? 0 : totalPages}
          </span>
          <button
            type="button"
            className="tbl-page-btn"
            disabled={!canPrev}
            onClick={() => canPrev && onPageChange(page - 1)}
            aria-label="Halaman sebelumnya"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className="tbl-page-btn"
            disabled={!canNext}
            onClick={() => canNext && onPageChange(page + 1)}
            aria-label="Halaman berikutnya"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
