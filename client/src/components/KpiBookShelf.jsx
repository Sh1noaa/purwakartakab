import React from 'react';
import InfoTip from './InfoTip.jsx';

function parseRatioPercent(item) {
  if (typeof item.ratio === 'number') {
    return Math.max(6, Math.min(100, item.ratio));
  }
  const raw = item.percent || item.value || '';
  const match = String(raw).replace(',', '.').match(/(\d+(?:\.\d+)?)\s*%/);
  if (match) {
    return Math.max(6, Math.min(100, parseFloat(match[1])));
  }
  return 100;
}

/**
 * KpiBookShelf — Gabungan Gaya Swiss Editorial Index + File-Tab Cards:
 * - 1 baris ringkas berisi 4 kartu putih bersih ber-tab map di sudut kiri atas
 *   (menyambung identitas visual folder Data Master Purwakarta).
 * - Nomor indeks tipografi Swiss (01-04), garis aksen puncak 2.5px sesuai kategori,
 *   angka besar tajam (tabular-nums), dan garis proporsi minimalis di bawah angka.
 * - Statis, nol 3D, nol animasi berat — instan & 0% beban CPU di laptop low-spec.
 */
export default function KpiBookShelf({
  ariaLabel = 'Ringkasan data',
  editionPrefix = 'PWK',
  items = [],
  loading = false,
}) {
  return (
    <section className="kpi-index-tabs-grid" aria-label={ariaLabel} aria-busy={loading}>
      {items.map((item, idx) => {
        const indexNo = String(idx + 1).padStart(2, '0');
        const fillPct = loading ? 0 : parseRatioPercent(item);
        const tone = item.tone || 'blue';

        return (
          <article key={item.id || item.label} className={`kpi-ftab-card is-tone-${tone}`}>
            {/* Tonjolan Tab Map Kiri Atas + Indeks Swiss (01-04) */}
            <div className="kpi-ftab-ear">
              <span className="kpi-ftab-index">{indexNo}</span>
              <span className="kpi-ftab-code">{editionPrefix}</span>
            </div>

            {/* Badan Kartu Putih Bersih dengan Garis Puncak Aksen 2.5px */}
            <div className="kpi-ftab-body">
              <div className="kpi-ftab-head">
                <span className="kpi-ftab-label-wrap">
                  <span className="kpi-ftab-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="kpi-ftab-label">{item.label}</span>
                  {item.tip && <InfoTip text={item.tip} />}
                </span>
                {loading ? (
                  <span className="skeleton kpi-ftab-pct-sk" aria-hidden="true" />
                ) : (
                  item.percent && <span className="kpi-ftab-pct">{item.percent}</span>
                )}
              </div>

              <div className="kpi-ftab-metric">
                {loading ? (
                  <span className="skeleton kpi-ftab-val-sk" aria-label="Memuat angka" />
                ) : (
                  <>
                    <strong className="kpi-ftab-value">{item.value}</strong>
                    {item.unit && <span className="kpi-ftab-unit">{item.unit}</span>}
                  </>
                )}
              </div>

              {/* Garis Proporsi Tipis Minimalis ala Swiss Index */}
              <div className="kpi-ftab-meter" aria-hidden="true">
                <span className="kpi-ftab-meter-fill" style={{ width: `${fillPct}%` }} />
              </div>

              <p className="kpi-ftab-helper">{item.helper}</p>
            </div>
          </article>
        );
      })}
    </section>
  );
}
