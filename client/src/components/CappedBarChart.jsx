import React, { useState, useMemo } from 'react';

/**
 * Grafik batang vertikal gradasi lembut dengan top cap & angka di atas batang.
 * Mendukung variasi tema: tone="blue" (Diskominfo) | tone="green" (Desa.id).
 */
export default function CappedBarChart({
  data = [], // [{ key, label, fullLabel, value, valueLabel, subtext? }]
  maxValue,
  selectedKey = null,
  onBarClick,
  tone = 'blue', // 'blue' | 'green'
  emptyText = 'Tidak ada data untuk ditampilkan',
  height = 228,
}) {
  const [hoveredKey, setHoveredKey] = useState(null);

  const computedMax = useMemo(() => {
    if (maxValue && maxValue > 0) return maxValue;
    const peak = data.reduce((m, d) => Math.max(m, Number(d.value || 0)), 0);
    return peak > 0 ? peak : 1;
  }, [data, maxValue]);

  const peakKey = useMemo(() => {
    if (data.length === 0) return null;
    let best = data[0];
    for (const item of data) {
      if (Number(item.value || 0) > Number(best.value || 0)) best = item;
    }
    return best?.key ?? null;
  }, [data]);

  const activeHighlightKey = hoveredKey ?? selectedKey ?? peakKey;

  if (!data || data.length === 0) {
    return (
      <div className="cbc-empty" style={{ height }} role="status">
        {emptyText}
      </div>
    );
  }

  return (
    <div className={`cbc-scroll ${tone === 'green' ? 'cbc-tone-green' : ''}`}>
      <div
        className="cbc-grid"
        style={{
          height,
          gridTemplateColumns: `repeat(${data.length}, minmax(54px, 1fr))`,
        }}
        role="list"
        aria-label="Grafik perbandingan data"
      >
        {data.map((item) => {
          const val = Number(item.value || 0);
          const ratio = Math.max(val > 0 ? 14 : 4, Math.round((val / computedMax) * 100));
          const isHighlight = item.key === activeHighlightKey;
          const isSelected = selectedKey !== null && item.key === selectedKey;
          const isClickable = typeof onBarClick === 'function';

          return (
            <button
              key={item.key}
              type="button"
              role="listitem"
              className={`cbc-col ${isHighlight ? 'is-highlight' : ''} ${isSelected ? 'is-selected' : ''} ${
                isClickable ? 'is-clickable' : ''
              }`}
              onClick={() => isClickable && onBarClick(item)}
              onMouseEnter={() => setHoveredKey(item.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onFocus={() => setHoveredKey(item.key)}
              onBlur={() => setHoveredKey(null)}
              title={`${item.fullLabel || item.label}: ${item.valueLabel ?? val}${item.subtext ? ` (${item.subtext})` : ''}. Klik untuk menyaring data.`}
              aria-pressed={isClickable ? isSelected : undefined}
            >
              <div className="cbc-track">
                <div className="cbc-bar-wrap" style={{ height: `${ratio}%` }}>
                  <span className="cbc-pill">{item.valueLabel ?? val}</span>
                  <div className="cbc-bar">
                    <span className="cbc-cap" />
                    <span className="cbc-stem" />
                  </div>
                </div>
              </div>
              <span className="cbc-label">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
