import React from 'react';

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
  onResetFilter,
  minWidth = '560px',
  maxBodyHeight = 360,
}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const canPrev = page > 1 && !loading;
  const canNext = page < totalPages && !loading;
  const startIdx = (page - 1) * limit;

  return (
    <div className="tbl-root">
      <div className="tbl-scroll" style={maxBodyHeight ? { maxHeight: maxBodyHeight } : undefined}>
        <table className="tbl-table" style={{ minWidth }}>
          <thead>
            <tr>
              <th className="tbl-th-num" scope="col">#</th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  style={col.width ? { width: col.width } : undefined}
                  className={col.align === 'right' ? 'is-right' : col.align === 'center' ? 'is-center' : ''}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && rows.length === 0 ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={`sk-${i}`} className="tbl-sk-row" aria-hidden="true">
                  <td className="tbl-td-num"><span className="skeleton sk-xs" /></td>
                  {columns.map((col) => (
                    <td key={col.key}><span className="skeleton sk-line" /></td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="tbl-empty-cell">
                  <div className="tbl-empty" role="status">
                    <p className="tbl-empty-title">{emptyTitle}</p>
                    <p className="tbl-empty-desc">{emptyDescription}</p>
                    {onResetFilter && (
                      <button type="button" className="btn-soft btn-sm" onClick={onResetFilter}>
                        Reset Filter
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={row.id ?? `${page}-${idx}`} className="tbl-row">
                  <td className="tbl-td-num">{startIdx + idx + 1}</td>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`${col.cellClass || ''} ${
                        col.align === 'right' ? 'is-right' : col.align === 'center' ? 'is-center' : ''
                      }`}
                    >
                      {col.render ? col.render(row, startIdx + idx) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="tbl-footer">
        <span className="tbl-range">
          {total === 0 ? (
            'Menampilkan 0 data'
          ) : (
            <>
              Menampilkan <strong>{from}–{to}</strong> dari <strong>{total}</strong> data
            </>
          )}
        </span>

        <div className="tbl-pager" role="navigation" aria-label="Paginasi tabel">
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
