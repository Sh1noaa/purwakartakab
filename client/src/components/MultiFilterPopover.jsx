import React, { useState, useMemo, useRef, useEffect } from 'react';
import { toReadableName } from '../utils/format.js';

export default function MultiFilterPopover({
  entityLabel = 'OPD',
  allLabel = 'Semua OPD',
  items = [], // [{ key, label, count }]
  selectedKeys = [],
  onChangeSelected,
  loading = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef(null);
  const searchRef = useRef(null);

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);
  const isAll = items.length > 0 && selectedKeys.length === items.length;
  const isNone = items.length > 0 && selectedKeys.length === 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.label.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => searchRef.current?.focus(), 20);
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggleItem = (key) => {
    if (selectedSet.has(key)) {
      onChangeSelected(selectedKeys.filter((k) => k !== key));
    } else {
      onChangeSelected([...selectedKeys, key]);
    }
  };

  const handleOnly = (e, key) => {
    e.preventDefault();
    e.stopPropagation();
    onChangeSelected([key]);
    setOpen(false);
  };

  const buttonText = useMemo(() => {
    if (loading) return `Memuat ${entityLabel}...`;
    if (isAll) return allLabel;
    if (isNone) return `0 ${entityLabel}`;
    if (selectedKeys.length === 1) {
      const found = items.find((i) => i.key === selectedKeys[0]);
      if (found) {
        const readable = toReadableName(found.label);
        return readable.length > 18 ? `${readable.slice(0, 17)}…` : readable;
      }
    }
    return `${selectedKeys.length} / ${items.length} ${entityLabel}`;
  }, [loading, isAll, isNone, selectedKeys, items, allLabel, entityLabel]);

  return (
    <div className="mfp-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`btn-pill-white mfp-trigger ${!isAll && !loading ? 'is-filtered' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" strokeLinecap="round" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" strokeLinecap="round" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" />
        </svg>
        <span className="mfp-trigger-text">{buttonText}</span>
        <svg
          className={`mfp-chevron ${open ? 'is-open' : ''}`}
          width="13"
          height="13"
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
        <div className="mfp-panel" role="dialog" aria-label={`Filter ${entityLabel}`}>
          <div className="mfp-search-row">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              ref={searchRef}
              type="text"
              className="mfp-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Cari ${entityLabel.toLowerCase()}...`}
              aria-label={`Cari ${entityLabel}`}
            />
            {query && (
              <button
                type="button"
                className="mfp-clear-btn"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian"
              >
                ×
              </button>
            )}
          </div>

          <div className="mfp-bulk-row">
            <span className="mfp-count">
              {selectedKeys.length} dari {items.length} dipilih
            </span>
            <div className="mfp-bulk-actions">
              <button
                type="button"
                className="mfp-link-btn"
                onClick={() => onChangeSelected(items.map((i) => i.key))}
              >
                Pilih semua
              </button>
              <span className="mfp-sep">·</span>
              <button
                type="button"
                className="mfp-link-btn"
                onClick={() => onChangeSelected([])}
              >
                Kosongkan
              </button>
            </div>
          </div>

          <ul className="mfp-list" role="listbox" aria-multiselectable="true">
            {filtered.length === 0 ? (
              <li className="mfp-empty">Tidak ditemukan {entityLabel.toLowerCase()} yang cocok.</li>
            ) : (
              filtered.map((item) => {
                const checked = selectedSet.has(item.key);
                const readable = toReadableName(item.label);
                return (
                  <li key={item.key} className={`mfp-item ${checked ? 'is-checked' : ''}`}>
                    <label className="mfp-item-label" title={readable}>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={checked}
                        onChange={() => toggleItem(item.key)}
                      />
                      <span className="mfp-box" aria-hidden="true">
                        {checked && (
                          <svg viewBox="0 0 12 12" width="10" height="10">
                            <path d="M2 6.2 4.8 9 10 3" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span className="mfp-item-name">{readable}</span>
                      {typeof item.count === 'number' && (
                        <span className="mfp-item-count">{item.count}</span>
                      )}
                    </label>
                    <button
                      type="button"
                      className="mfp-only-btn"
                      onClick={(e) => handleOnly(e, item.key)}
                    >
                      Hanya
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
