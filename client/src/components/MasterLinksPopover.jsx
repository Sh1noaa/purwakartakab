import React, { useState, useRef, useLayoutEffect, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function MasterLinksPopover({ row, onNavigate }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState(null);
  const btnRef = useRef(null);
  const panelRef = useRef(null);

  const links = row?.links || {};
  const sub = links.subdomain || { count: 0, query: '' };
  const kat = links.katalog || { count: 0, query: '' };
  const desa = links.desa || { count: 0, query: '' };
  const totalAvailable = (sub.count > 0 ? 1 : 0) + (kat.count > 0 ? 1 : 0) + (desa.count > 0 ? 1 : 0);

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return undefined;
    const updatePos = () => {
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect) return;
      const panelW = 264;
      const margin = 12;
      const rightAlignedLeft = rect.right - panelW;
      const clampedLeft = Math.max(margin, Math.min(window.innerWidth - panelW - margin, rightAlignedLeft));
      const placeBelow = rect.top < 220;
      setCoords({
        left: Math.round(clampedLeft),
        top: Math.round(placeBelow ? rect.bottom + 8 : rect.top - 8),
        placeBelow,
      });
    };

    updatePos();
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (
        btnRef.current &&
        !btnRef.current.contains(e.target) &&
        panelRef.current &&
        !panelRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const items = [
    {
      id: 'subdomain',
      label: 'Data Subdomain',
      count: sub.count,
      countText: `${sub.count} alamat`,
      emptyText: 'Belum terdaftar',
      tone: 'is-blue',
      query: sub.query,
    },
    {
      id: 'katalog',
      label: 'Katalog Aplikasi',
      count: kat.count,
      countText: `${kat.count} aplikasi`,
      emptyText: 'Belum terdaftar',
      tone: 'is-violet',
      query: kat.query,
    },
    {
      id: 'desa',
      label: 'Website Desa.id',
      count: desa.count,
      countText: `${desa.count} desa`,
      emptyText: 'Tidak ada data',
      tone: 'is-green',
      query: desa.query,
    },
  ];

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`master-action-btn master-dir-trigger ${open ? 'is-active' : ''} ${totalAvailable === 0 ? 'is-muted' : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        title={`Lihat ketersediaan Subdomain, Katalog Aplikasi, dan Desa.id untuk ${row.namaInstansi}`}
      >
        <span>Direktori</span>
        <svg
          className={`master-dir-caret ${open ? 'is-open' : ''}`}
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={panelRef}
            className={`master-dir-popover ${coords.placeBelow ? 'is-below' : 'is-above'}`}
            role="dialog"
            aria-label={`Direktori layanan ${row.namaInstansi}`}
            style={{ left: `${coords.left}px`, top: `${coords.top}px` }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="master-dir-head">
              <strong title={row.namaInstansi}>{row.singkatan || row.namaInstansi}</strong>
              <span>Pilih direktori terkait</span>
            </div>
            <div className="master-dir-list">
              {items.map((item) => {
                const available = item.count > 0;
                if (!available) {
                  return (
                    <div key={item.id} className="master-dir-item is-empty" aria-disabled="true">
                      <span className="master-dir-item-label">{item.label}</span>
                      <span className="master-dir-item-empty">{item.emptyText}</span>
                    </div>
                  );
                }
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`master-dir-item is-available ${item.tone}`}
                    onClick={() => {
                      setOpen(false);
                      onNavigate?.(item.id, { search: item.query });
                    }}
                  >
                    <span className="master-dir-item-label">{item.label}</span>
                    <span className="master-dir-item-meta">
                      <span>{item.countText}</span>
                      <span aria-hidden="true">→</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
