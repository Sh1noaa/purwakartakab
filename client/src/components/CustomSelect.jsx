import React, { useState, useRef, useEffect, useMemo } from 'react';

/**
 * Custom dropdown select modern dengan fitur pencarian opsional, sublabel, badge, dan status dot.
 * Menggantikan <select> bawaan OS agar tampilan rapi, seragam, dan mudah dicari (terutama daftar 37 OPD).
 */
export default function CustomSelect({
  value,
  onChange,
  options = [], // [{ value, label, sublabel?, badge?, dotColor? }]
  placeholder = 'Pilih opsi...',
  searchable = false,
  searchPlaceholder = 'Cari pilihan...',
  required = false,
  id,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef(null);
  const searchInputRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((opt) => String(opt.value) === String(value ?? '')) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!searchable || !q) return options;
    return options.filter(
      (opt) =>
        String(opt.label || '').toLowerCase().includes(q) ||
        String(opt.sublabel || '').toLowerCase().includes(q) ||
        String(opt.badge || '').toLowerCase().includes(q)
    );
  }, [options, query, searchable]);

  useEffect(() => {
    if (!open) return;
    if (searchable) {
      const t = setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleSelect = (opt) => {
    onChange(opt.value);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className={`csel-wrap ${open ? 'is-open' : ''} ${className}`} ref={wrapRef}>
      {/* Hidden native input untuk validasi form required jika diperlukan */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          className="csel-hidden-req"
          value={value ?? ''}
          onChange={() => {}}
          required
        />
      )}

      <button
        id={id}
        type="button"
        className={`csel-trigger ${!selectedOption ? 'is-placeholder' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="csel-trigger-main">
          {selectedOption?.dotColor && (
            <span className="csel-dot" style={{ backgroundColor: selectedOption.dotColor }} aria-hidden="true" />
          )}
          {selectedOption?.badge && <span className="csel-badge">{selectedOption.badge}</span>}
          <span className="csel-trigger-text">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <svg
          className={`csel-chevron ${open ? 'is-open' : ''}`}
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="csel-menu" role="listbox">
          {searchable && (
            <div className="csel-search-row">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                className="csel-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
              {query && (
                <button
                  type="button"
                  className="csel-search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Hapus pencarian"
                >
                  ×
                </button>
              )}
            </div>
          )}

          <ul className="csel-list">
            {filteredOptions.length === 0 ? (
              <li className="csel-empty">Tidak ada pilihan yang cocok.</li>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value ?? '');
                return (
                  <li key={String(opt.value)}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`csel-option ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => handleSelect(opt)}
                    >
                      <span className="csel-opt-left">
                        {opt.dotColor && (
                          <span className="csel-dot" style={{ backgroundColor: opt.dotColor }} aria-hidden="true" />
                        )}
                        <span className="csel-opt-texts">
                          <span className="csel-opt-label-row">
                            {opt.badge && <span className="csel-badge">{opt.badge}</span>}
                            <span className="csel-opt-label">{opt.label}</span>
                          </span>
                          {opt.sublabel && <span className="csel-opt-sub">{opt.sublabel}</span>}
                        </span>
                      </span>

                      {isSelected && (
                        <svg
                          className="csel-check"
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          aria-hidden="true"
                        >
                          <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
