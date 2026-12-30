import React, { useState, useRef, useLayoutEffect, useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';

const DOCK_OPEN_EVENT = 'pwk-dir-dock-open';

function DirIcon({ id }) {
  if (id === 'subdomain') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
    );
  }
  if (id === 'katalog') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z" strokeLinejoin="round" />
    </svg>
  );
}

export default function MasterLinksPopover({ row, onNavigate }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [coords, setCoords] = useState(null);
  const btnRef = useRef(null);
  const dockRef = useRef(null);
  const closeTimerRef = useRef(null);
  const instanceId = useId();

  const links = row?.links || {};
  const sub = links.subdomain || { count: 0, query: '' };
  const kat = links.katalog || { count: 0, query: '' };
  const desa = links.desa || { count: 0, query: '' };
  const totalAvailable = (sub.count > 0 ? 1 : 0) + (kat.count > 0 ? 1 : 0) + (desa.count > 0 ? 1 : 0);

  const closeSmooth = useCallback((returnFocus = false) => {
    setOpen(false);
    setClosing(true);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setMounted(false);
      setClosing(false);
      if (returnFocus) btnRef.current?.focus();
    }, 220);
  }, []);

  const openMenu = useCallback(() => {
    window.dispatchEvent(new CustomEvent(DOCK_OPEN_EVENT, { detail: instanceId }));
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    setClosing(false);
    setMounted(true);
    setOpen(true);
  }, [instanceId]);

  useEffect(() => {
    const onOtherOpen = (e) => {
      if (e.detail !== instanceId && mounted) {
        closeSmooth(false);
      }
    };
    window.addEventListener(DOCK_OPEN_EVENT, onOtherOpen);
    return () => window.removeEventListener(DOCK_OPEN_EVENT, onOtherOpen);
  }, [instanceId, mounted, closeSmooth]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    if (!mounted || !btnRef.current) return undefined;
    const updatePos = () => {
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect) return;
      const isCompact = window.innerWidth <= 520;
      const dockW = isCompact ? Math.min(358, window.innerWidth - 20) : 374;
      const margin = 10;
      const btnCenterX = rect.left + rect.width / 2;
      // Rata kanan ke tombol jika muat, tetap jaga agar selalu di dalam layar
      const desiredLeft = rect.right - dockW;
      const clampedLeft = Math.max(margin, Math.min(window.innerWidth - dockW - margin, desiredLeft));
      const placeBelow = rect.top < 118;
      // Titik asal relatif terhadap dock agar 3 kartu benar-benar memancar keluar dari tengah tombol
      const originX = Math.max(40, Math.min(dockW - 40, btnCenterX - clampedLeft));

      setCoords({
        left: Math.round(clampedLeft),
        top: Math.round(placeBelow ? rect.bottom + 12 : rect.top - 12),
        width: Math.round(dockW),
        placeBelow,
        originX: Math.round(originX),
      });
    };

    updatePos();
    window.addEventListener('scroll', updatePos, true);
    window.addEventListener('resize', updatePos);
    return () => {
      window.removeEventListener('scroll', updatePos, true);
      window.removeEventListener('resize', updatePos);
    };
  }, [mounted]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (
        btnRef.current &&
        !btnRef.current.contains(e.target) &&
        dockRef.current &&
        !dockRef.current.contains(e.target)
      ) {
        closeSmooth(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeSmooth(true);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, closeSmooth]);

  const items = [
    {
      id: 'subdomain',
      label: 'Subdomain',
      count: sub.count,
      countText: `${sub.count} alamat`,
      emptyText: 'Kosong',
      tone: 'is-blue',
      query: sub.query,
    },
    {
      id: 'katalog',
      label: 'Aplikasi',
      count: kat.count,
      countText: `${kat.count} layanan`,
      emptyText: 'Kosong',
      tone: 'is-violet',
      query: kat.query,
    },
    {
      id: 'desa',
      label: 'Desa.id',
      count: desa.count,
      countText: `${desa.count} desa`,
      emptyText: 'Kosong',
      tone: 'is-green',
      query: desa.query,
    },
  ];

  // Hitung offset awal tiap kartu agar meluncur keluar dari tengah tombol secara horizontal
  const launchDirY = coords?.placeBelow ? -28 : 28;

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
          if (open) closeSmooth(false);
          else openMenu();
        }}
        title={`Lihat tautan Subdomain, Aplikasi, dan Desa.id untuk ${row.namaInstansi}`}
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

      {mounted &&
        coords &&
        createPortal(
          <div
            ref={dockRef}
            className={`master-dir-dock ${coords.placeBelow ? 'is-below' : 'is-above'} ${closing ? 'is-closing' : 'is-open'}`}
            role="dialog"
            aria-label={`Direktori layanan ${row.namaInstansi}`}
            style={{
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              width: `${coords.width}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {items.map((item, idx) => {
              const available = item.count > 0;
              // Perkiraan posisi tengah tiap kartu dari kiri dock
              const cardCenter = ((idx + 0.5) / items.length) * coords.width;
              const fromX = Math.round(coords.originX - cardCenter);
              const chipStyle = {
                '--launch-x': `${fromX}px`,
                '--launch-y': `${launchDirY}px`,
                '--launch-delay': `${idx * 48}ms`,
                '--float-delay': `${idx * 0.45}s`,
              };

              const inner = (
                <>
                  <span className="master-dir-chip-icon" aria-hidden="true">
                    <DirIcon id={item.id} />
                  </span>
                  <span className="master-dir-chip-copy">
                    <strong className="master-dir-chip-label">{item.label}</strong>
                    <span className="master-dir-chip-sub">
                      {available ? item.countText : item.emptyText}
                    </span>
                  </span>
                </>
              );

              if (!available) {
                return (
                  <div
                    key={item.id}
                    className={`master-dir-chip is-empty ${item.tone}`}
                    style={chipStyle}
                    aria-disabled="true"
                    title={`${item.label} belum terdaftar untuk ${row.namaInstansi}`}
                  >
                    {inner}
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`master-dir-chip is-available ${item.tone}`}
                  style={chipStyle}
                  onClick={() => {
                    closeSmooth(false);
                    onNavigate?.(item.id, { search: item.query });
                  }}
                >
                  {inner}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
