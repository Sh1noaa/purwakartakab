import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';

function getVisibleCount() {
  if (typeof window === 'undefined') return 10;
  if (window.innerWidth < 520) return 5;
  if (window.innerWidth < 760) return 6;
  if (window.innerWidth < 1080) return 8;
  return 10;
}

function computeScale(peak) {
  if (peak <= 0) return { yMax: 4, ticks: [4, 2, 0] };
  if (peak <= 4) {
    const top = Math.max(2, Math.ceil(peak));
    return { yMax: top, ticks: [top, Math.round(top / 2), 0] };
  }
  const rawStep = peak / 4;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const norm = rawStep / mag;
  let niceStep = mag;
  if (norm <= 1) niceStep = 1 * mag;
  else if (norm <= 2) niceStep = 2 * mag;
  else if (norm <= 2.5) niceStep = 2.5 * mag;
  else if (norm <= 5) niceStep = 5 * mag;
  else niceStep = 10 * mag;

  const yMax = Math.ceil(peak / niceStep) * niceStep;
  const step = yMax / 4;
  const ticks = [
    Math.round(yMax),
    Math.round(yMax - step),
    Math.round(yMax - step * 2),
    Math.round(yMax - step * 3),
    0,
  ];
  // Deduplicate if small integer rounding repeats
  const uniqueTicks = Array.from(new Set(ticks));
  return { yMax, ticks: uniqueTicks };
}

/**
 * Grafik batang editorial dengan skala Y-axis, garis bantu, strip info interaktif,
 * serta slider minimap kustom yang menampilkan seluruh data secara lengkap.
 */
export default function CappedBarChart({
  data = [], // [{ key, label, fullLabel, value, valueLabel, subtext? }]
  maxValue,
  selectedKey = null,
  onBarClick,
  tone = 'blue', // 'blue' | 'green'
  itemLabel = 'data',
  emptyText = 'Tidak ada data untuk ditampilkan',
  height = 232,
}) {
  const [hoveredKey, setHoveredKey] = useState(null);
  const [visibleCount, setVisibleCount] = useState(getVisibleCount);
  const [startIndex, setStartIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const rootRef = useRef(null);
  const railRef = useRef(null);
  const dragStateRef = useRef(null);
  const startIndexRef = useRef(startIndex);
  const wheelAccumRef = useRef({ delta: 0, timer: null });

  useEffect(() => {
    startIndexRef.current = startIndex;
  }, [startIndex]);

  useEffect(() => {
    const onResize = () => setVisibleCount(getVisibleCount());
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const total = data.length;
  const effectiveVisible = Math.min(visibleCount, Math.max(1, total));
  const maxStart = Math.max(0, total - effectiveVisible);
  const needsSlider = total > effectiveVisible;

  // Jaga agar startIndex selalu valid ketika data berubah akibat filter
  useEffect(() => {
    setStartIndex((prev) => Math.min(prev, maxStart));
  }, [maxStart]);

  // Jika ada selectedKey di luar jendela saat ini, geser otomatis agar terlihat
  useEffect(() => {
    if (selectedKey === null || !needsSlider) return;
    const idx = data.findIndex((d) => d.key === selectedKey);
    if (idx === -1) return;
    setStartIndex((prev) => {
      if (idx < prev) return idx;
      if (idx >= prev + effectiveVisible) return Math.min(maxStart, idx - effectiveVisible + 1);
      return prev;
    });
  }, [selectedKey, data, effectiveVisible, maxStart, needsSlider]);

  const { yMax, ticks, peakKey } = useMemo(() => {
    const rawPeak =
      maxValue && maxValue > 0
        ? maxValue
        : data.reduce((m, d) => Math.max(m, Number(d.value || 0)), 0);
    const scale = computeScale(rawPeak);
    let best = data[0] || null;
    for (const item of data) {
      if (Number(item.value || 0) > Number(best?.value || 0)) best = item;
    }
    return {
      yMax: scale.yMax,
      ticks: scale.ticks,
      peakKey: best?.key ?? null,
    };
  }, [data, maxValue]);

  const visibleData = useMemo(
    () => data.slice(startIndex, startIndex + effectiveVisible),
    [data, startIndex, effectiveVisible]
  );

  const activeKey = hoveredKey ?? selectedKey ?? null;
  const activeItem = useMemo(
    () =>
      data.find((d) => d.key === hoveredKey) ||
      data.find((d) => d.key === selectedKey) ||
      null,
    [data, hoveredKey, selectedKey]
  );

  const clampStart = useCallback(
    (next) => Math.max(0, Math.min(maxStart, Math.round(next))),
    [maxStart]
  );

  const handleStep = useCallback(
    (delta) => {
      setStartIndex((prev) => clampStart(prev + delta));
    },
    [clampStart]
  );

  // Pointer drag & click pada minimap rail
  const updateFromClientX = useCallback(
    (clientX, grabRatio = 0.5) => {
      const rail = railRef.current;
      if (!rail || maxStart <= 0) return;
      const rect = rail.getBoundingClientRect();
      const thumbWidthRatio = effectiveVisible / total;
      const thumbPx = rect.width * thumbWidthRatio;
      const travelPx = Math.max(1, rect.width - thumbPx);
      const targetLeftPx = clientX - rect.left - thumbPx * grabRatio;
      const progress = Math.max(0, Math.min(1, targetLeftPx / travelPx));
      setStartIndex(clampStart(progress * maxStart));
    },
    [clampStart, effectiveVisible, maxStart, total]
  );

  const handleRailPointerDown = useCallback(
    (e) => {
      if (!needsSlider) return;
      const rail = railRef.current;
      if (!rail) return;
      e.preventDefault();
      rail.setPointerCapture?.(e.pointerId);

      const rect = rail.getBoundingClientRect();
      const thumbWidthRatio = effectiveVisible / total;
      const thumbLeftRatio = startIndex / total;
      const thumbLeftPx = rect.left + thumbLeftRatio * rect.width;
      const thumbWidthPx = thumbWidthRatio * rect.width;

      // Jika klik tepat di dalam thumb, pertahankan titik pegangan; jika di luar, pusatkan ke titik klik
      let grabRatio = 0.5;
      if (e.clientX >= thumbLeftPx && e.clientX <= thumbLeftPx + thumbWidthPx) {
        grabRatio = (e.clientX - thumbLeftPx) / Math.max(1, thumbWidthPx);
      } else {
        updateFromClientX(e.clientX, 0.5);
      }

      dragStateRef.current = { pointerId: e.pointerId, grabRatio };
      setIsDragging(true);
    },
    [needsSlider, effectiveVisible, total, startIndex, updateFromClientX]
  );

  const handleRailPointerMove = useCallback(
    (e) => {
      if (!dragStateRef.current) return;
      updateFromClientX(e.clientX, dragStateRef.current.grabRatio);
    },
    [updateFromClientX]
  );

  const handleRailPointerUp = useCallback((e) => {
    if (!dragStateRef.current) return;
    railRef.current?.releasePointerCapture?.(e.pointerId);
    dragStateRef.current = null;
    setIsDragging(false);
  }, []);

  const handleRailKeyDown = useCallback(
    (e) => {
      if (!needsSlider) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStep(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStep(-1);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        handleStep(effectiveVisible);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        handleStep(-effectiveVisible);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setStartIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setStartIndex(maxStart);
      }
    },
    [needsSlider, handleStep, effectiveVisible, maxStart]
  );

  // Native non-passive wheel listener: scroll down -> geser kanan, scroll up -> geser kiri
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !needsSlider) return undefined;

    const onWheel = (e) => {
      const rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(rawDelta) < 2) return;

      const cur = startIndexRef.current;
      const goingRight = rawDelta > 0;
      const canSlide = goingRight ? cur < maxStart : cur > 0;
      if (!canSlide) {
        wheelAccumRef.current.delta = 0;
        return;
      }

      e.preventDefault();

      // Akumulasi delta agar mouse wheel maupun touchpad terasa halus & responsif
      const acc = wheelAccumRef.current;
      if (acc.timer) clearTimeout(acc.timer);
      acc.delta += rawDelta;
      acc.timer = setTimeout(() => {
        acc.delta = 0;
      }, 150);

      const threshold = 32;
      if (Math.abs(acc.delta) >= threshold) {
        const steps = Math.max(1, Math.min(3, Math.floor(Math.abs(acc.delta) / 60) || 1));
        const dir = acc.delta > 0 ? 1 : -1;
        acc.delta = 0;
        setStartIndex((prev) => clampStart(prev + dir * steps));
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      if (wheelAccumRef.current.timer) clearTimeout(wheelAccumRef.current.timer);
    };
  }, [needsSlider, maxStart, clampStart]);

  if (!data || data.length === 0) {
    return (
      <div className="cbc-empty" style={{ height }} role="status">
        {emptyText}
      </div>
    );
  }

  const thumbLeftPct = total > 0 ? (startIndex / total) * 100 : 0;
  const thumbWidthPct = total > 0 ? (effectiveVisible / total) * 100 : 100;
  const rangeStart = startIndex + 1;
  const rangeEnd = Math.min(total, startIndex + visibleData.length);

  return (
    <div
      ref={rootRef}
      className={`cbc-root ${tone === 'green' ? 'cbc-tone-green' : ''}`}
    >
      {/* Strip info aktif di atas grafik (netral, berubah saat sorot/klik batang) */}
      <div className="cbc-focus-strip" aria-live="polite">
        {activeItem ? (
          <>
            <div className="cbc-focus-left">
              <span className="cbc-focus-dot" aria-hidden="true" />
              <strong className="cbc-focus-name">{activeItem.fullLabel || activeItem.label}</strong>
              {activeItem.subtext && <span className="cbc-focus-sub">{activeItem.subtext}</span>}
            </div>
            <span className="cbc-focus-val">{activeItem.valueLabel ?? activeItem.value}</span>
          </>
        ) : (
          <div className="cbc-focus-left">
            <span className="cbc-focus-sub">
              Arahkan kursor atau klik batang untuk melihat rincian data instansi · Scroll untuk menggeser grafik
            </span>
          </div>
        )}
      </div>

      {/* Plot Area dengan Skala Y-Axis & Garis Bantu */}
      <div className="cbc-stage" style={{ height }}>
        <div className="cbc-yaxis" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="cbc-ytick">
              {t}
            </span>
          ))}
        </div>

        <div className="cbc-plot">
          <div className="cbc-gridlines" aria-hidden="true">
            {ticks.map((t, idx) => (
              <span
                key={t}
                className={`cbc-gridline ${idx === ticks.length - 1 ? 'is-base' : ''}`}
              />
            ))}
          </div>

          <div
            className="cbc-bars-row"
            style={{
              gridTemplateColumns: `repeat(${visibleData.length}, minmax(0, 1fr))`,
            }}
            role="list"
            aria-label="Grafik batang perbandingan data"
          >
            {visibleData.map((item) => {
              const val = Number(item.value || 0);
              const pct = yMax > 0 ? Math.min(100, (val / yMax) * 100) : 0;
              const barHeight = val > 0 ? Math.max(8, pct) : 2;
              const isSelected = selectedKey !== null && item.key === selectedKey;
              const isHighlight = item.key === activeKey;
              const isClickable = typeof onBarClick === 'function';

              return (
                <button
                  key={item.key}
                  type="button"
                  role="listitem"
                  className={`cbc-col ${isHighlight ? 'is-highlight' : ''} ${
                    isSelected ? 'is-selected' : ''
                  } ${isClickable ? 'is-clickable' : ''}`}
                  onClick={() => isClickable && onBarClick(item)}
                  onMouseEnter={() => setHoveredKey(item.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(item.key)}
                  onBlur={() => setHoveredKey(null)}
                  title={`${item.fullLabel || item.label}: ${item.valueLabel ?? val}${
                    item.subtext ? ` (${item.subtext})` : ''
                  }. Klik untuk menyaring data.`}
                  aria-pressed={isClickable ? isSelected : undefined}
                >
                  <div className="cbc-track">
                    <div className="cbc-bar-wrap" style={{ height: `${barHeight}%` }}>
                      <span className="cbc-val-num">{item.valueLabel ?? val}</span>
                      <div className="cbc-bar" />
                    </div>
                  </div>
                  <span className="cbc-label">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Decorated Minimap Scrubber Slider (tampil saat data > jendela tampilan) */}
      {needsSlider && (
        <div className="cbc-slider-dock">
          <div className="cbc-slider-meta">
            <span className="cbc-slider-range">
              Menampilkan <strong>{rangeStart}–{rangeEnd}</strong> dari <strong>{total}</strong> {itemLabel}
            </span>
            <div className="cbc-slider-shortcuts">
              {startIndex > 0 && (
                <button
                  type="button"
                  className="cbc-slider-jump"
                  onClick={() => setStartIndex(0)}
                >
                  ‹ Awal
                </button>
              )}
              {startIndex < maxStart && (
                <button
                  type="button"
                  className="cbc-slider-jump"
                  onClick={() => setStartIndex(maxStart)}
                >
                  Akhir ›
                </button>
              )}
            </div>
          </div>

          <div className="cbc-scrubber-row">
            <button
              type="button"
              className="cbc-nav-btn"
              disabled={startIndex <= 0}
              onClick={() => handleStep(-1)}
              aria-label={`Geser kiri ${itemLabel}`}
              title="Geser ke kiri"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <div
              ref={railRef}
              className={`cbc-minimap-rail ${isDragging ? 'is-dragging' : ''}`}
              role="slider"
              tabIndex={0}
              aria-label={`Geser rentang ${itemLabel} pada grafik`}
              aria-valuemin={1}
              aria-valuemax={maxStart + 1}
              aria-valuenow={rangeStart}
              aria-valuetext={`Menampilkan ${rangeStart} sampai ${rangeEnd} dari ${total} ${itemLabel}`}
              onPointerDown={handleRailPointerDown}
              onPointerMove={handleRailPointerMove}
              onPointerUp={handleRailPointerUp}
              onPointerCancel={handleRailPointerUp}
              onKeyDown={handleRailKeyDown}
            >
              {/* Mini silhouette bars dari seluruh data */}
              <div className="cbc-minimap-bars" aria-hidden="true">
                {data.map((d, idx) => {
                  const v = Number(d.value || 0);
                  const h = yMax > 0 ? Math.max(14, Math.round((v / yMax) * 100)) : 14;
                  const inView = idx >= startIndex && idx < startIndex + effectiveVisible;
                  const isSel = selectedKey !== null && d.key === selectedKey;
                  return (
                    <span
                      key={d.key}
                      className={`cbc-mini-bar ${inView ? 'is-in-view' : ''} ${
                        isSel ? 'is-selected' : ''
                      }`}
                      style={{ height: `${h}%` }}
                    />
                  );
                })}
              </div>

              {/* Decorated draggable viewport lens thumb */}
              <div
                className="cbc-minimap-thumb"
                style={{
                  left: `${thumbLeftPct}%`,
                  width: `${thumbWidthPct}%`,
                }}
                aria-hidden="true"
              >
                <span className="cbc-thumb-edge is-left" />
                <span className="cbc-thumb-grip">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="cbc-thumb-edge is-right" />
              </div>
            </div>

            <button
              type="button"
              className="cbc-nav-btn"
              disabled={startIndex >= maxStart}
              onClick={() => handleStep(1)}
              aria-label={`Geser kanan ${itemLabel}`}
              title="Geser ke kanan"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
