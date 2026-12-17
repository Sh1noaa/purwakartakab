import React, { useState, useEffect, useRef, useCallback } from 'react';
import { getTestimonialSummary, submitTestimonial } from '../services/api.js';

const MOODS = [
  { rating: 1, label: 'Sangat Kurang', color: '#b47cff', ink: '#461a7d' },
  { rating: 2, label: 'Kurang', color: '#f28533', ink: '#6b2c04' },
  { rating: 3, label: 'Cukup', color: '#9e734e', ink: '#3d2511' },
  { rating: 4, label: 'Baik', color: '#f4b41a', ink: '#5e3d00' },
  { rating: 5, label: 'Sangat Baik', color: '#87a855', ink: '#293b10' },
];

function MoodFaceSvg({ rating, active = false, color = '#b5b5ba' }) {
  const stroke = active ? color : '#b8b8be';
  const fill = active ? color : '#b8b8be';
  const size = active ? 44 : 26;

  if (rating === 1) {
    // Mata melengkung turun + mulut sedih tebal (persis emoji ungu kiri)
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M10 19c2 3.8 6.5 3.8 8.5 0" stroke={stroke} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M29.5 19c2 3.8 6.5 3.8 8.5 0" stroke={stroke} strokeWidth="4.2" strokeLinecap="round" />
        <path d="M14 35c2.2-6 17.8-6 20 0H14Z" fill={fill} />
      </svg>
    );
  }
  if (rating === 2) {
    // Dua mata bulat + mulut cemberut melengkung turun (persis emoji oranye)
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="16.5" cy="19.5" r="3.4" fill={fill} />
        <circle cx="31.5" cy="19.5" r="3.4" fill={fill} />
        <path d="M15 34.5c3.5-5.5 14.5-5.5 18 0" stroke={stroke} strokeWidth="4.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (rating === 3) {
    // Dua mata bulat + senyum tenang (persis emoji cokelat tengah)
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="16.5" cy="19.5" r="3.4" fill={fill} />
        <circle cx="31.5" cy="19.5" r="3.4" fill={fill} />
        <path d="M16.5 30.5c3 4.2 12 4.2 15 0" stroke={stroke} strokeWidth="4.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (rating === 4) {
    // Dua mata bulat + senyum ceria lebar (persis emoji kuning)
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="16.5" cy="19" r="3.4" fill={fill} />
        <circle cx="31.5" cy="19" r="3.4" fill={fill} />
        <path d="M14.5 29c3.8 6.5 15.2 6.5 19 0" stroke={stroke} strokeWidth="4.4" strokeLinecap="round" />
      </svg>
    );
  }
  // Rating 5: Mata melengkung ceria ^ ^ + mulut tertawa penuh (persis emoji hijau kanan)
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M10.5 21c2-4.2 6.5-4.2 8.5 0" stroke={stroke} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M29 21c2-4.2 6.5-4.2 8.5 0" stroke={stroke} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M14 28h20c-1.2 8.2-18.8 8.2-20 0Z" fill={fill} />
    </svg>
  );
}

/**
 * Widget testimoni interaktif dengan slider 5 emoji persis Gambar 4.
 * Mendukung drag mouse (desktop) maupun sentuh/geser (HP) serta klik langsung,
 * dan menyimpan penilaian ke database MySQL agar bisa dipantau di Panel Admin.
 */
export default function TestimonialSliderCard({ activePage = 'subdomain' }) {
  const [rating, setRating] = useState(4);
  const [dragPct, setDragPct] = useState(null); // 0..100 selama user sedang drag halus
  const [nama, setNama] = useState('');
  const [komentar, setKomentar] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [summary, setSummary] = useState({ total: 0, averageRating: 0, recent: [] });

  const trackRef = useRef(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    getTestimonialSummary(controller.signal)
      .then((res) => {
        if (res?.ok) {
          setSummary({
            total: Number(res.total || 0),
            averageRating: Number(res.averageRating || 0),
            recent: Array.isArray(res.recent) ? res.recent : [],
          });
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const updateFromClientX = useCallback((clientX) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const pad = Math.min(36, rect.width * 0.09);
    const usable = Math.max(1, rect.width - pad * 2);
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left - pad) / usable));
    setDragPct(ratio * 100);
    const nextRating = Math.min(5, Math.max(1, Math.round(ratio * 4) + 1));
    setRating(nextRating);
  }, []);

  const handlePointerDown = (e) => {
    e.preventDefault();
    draggingRef.current = true;
    trackRef.current?.setPointerCapture?.(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    trackRef.current?.releasePointerCapture?.(e.pointerId);
    setDragPct(null); // Snap halus ke slot rating terpilih
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setRating((r) => Math.min(5, r + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setRating((r) => Math.max(1, r - 1));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await submitTestimonial({
        rating,
        namaPengunjung: nama.trim(),
        komentar: komentar.trim(),
        halaman: activePage,
      });
      setSummary({
        total: Number(res.total || 0),
        averageRating: Number(res.averageRating || 0),
        recent: Array.isArray(res.recent) ? res.recent : [],
      });
      setNama('');
      setKomentar('');
      setFeedback({
        type: 'success',
        text: res.message || 'Terima kasih! Penilaian Anda berhasil tersimpan.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal menyimpan penilaian. Silakan coba lagi.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const currentMood = MOODS[rating - 1] || MOODS[3];
  const thumbPct = dragPct !== null ? dragPct : ((rating - 1) / 4) * 100;

  return (
    <section className="testi-section" aria-label="Testimoni dan penilaian pengunjung">
      <div className="testi-head">
        <h2 className="testi-title">Bagaimana pengalaman Anda?</h2>
        <p className="testi-subtitle">
          Geser ikon ke kiri atau kanan untuk memberi penilaian — masukan Anda tersimpan untuk membantu peningkatan portal publik Purwakarta.
        </p>
      </div>

      {/* Interactive 5-Emoji Mood Slider (Persis Gambar 4) */}
      <div className="mood-slider-stage">
        <div
          ref={trackRef}
          className={`mood-track ${dragPct !== null ? 'is-dragging' : ''}`}
          role="slider"
          tabIndex={0}
          aria-label="Geser penilaian pengalaman dari 1 sampai 5"
          aria-valuemin={1}
          aria-valuemax={5}
          aria-valuenow={rating}
          aria-valuetext={`${currentMood.label} (${rating} dari 5)`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
        >
          {/* 5 Slot Wajah Muted + Garis Pemisah Vertikal */}
          <div className="mood-slots" aria-hidden="true">
            {MOODS.map((m, idx) => (
              <React.Fragment key={m.rating}>
                <span className="mood-slot">
                  <MoodFaceSvg rating={m.rating} active={false} />
                </span>
                {idx < MOODS.length - 1 && <span className="mood-divider" />}
              </React.Fragment>
            ))}
          </div>

          {/* Lingkaran Emoji Besar Berwarna yang Menggeser Halus (tepat di tengah tiap slot 10%..90%) */}
          <div
            className="mood-thumb-wrap"
            style={{ left: `${10 + thumbPct * 0.8}%` }}
            aria-hidden="true"
          >
            <div
              className="mood-thumb"
              style={{ backgroundColor: currentMood.color }}
            >
              <MoodFaceSvg rating={currentMood.rating} active={true} color={currentMood.ink} />
            </div>
          </div>
        </div>

        <div className="mood-status-row">
          <span
            className="mood-selected-badge"
            style={{
              backgroundColor: `${currentMood.color}24`,
              color: currentMood.ink,
              borderColor: `${currentMood.color}66`,
            }}
          >
            {currentMood.label} · {rating}/5
          </span>
          {summary.total > 0 && (
            <span className="mood-agg-text">
              Rata-rata <strong>{summary.averageRating.toFixed(1)}/5</strong> dari{' '}
              <strong>{summary.total}</strong> penilaian
            </span>
          )}
        </div>
      </div>

      {/* Form Ringkas Opsional + Tombol Simpan ke Database */}
      <form className="testi-form" onSubmit={handleSubmit}>
        <div className="testi-inputs">
          <input
            type="text"
            className="testi-input"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            maxLength={80}
            placeholder="Nama Anda (opsional)"
            aria-label="Nama Anda (opsional)"
          />
          <input
            type="text"
            className="testi-input testi-input-msg"
            value={komentar}
            onChange={(e) => setKomentar(e.target.value)}
            maxLength={400}
            placeholder="Tulis testimoni atau saran singkat (opsional)..."
            aria-label="Testimoni atau saran singkat"
          />
          <button
            type="submit"
            className="testi-submit-btn"
            disabled={submitting}
          >
            {submitting ? 'Menyimpan...' : 'Kirim Penilaian'}
          </button>
        </div>

        {feedback.text && (
          <div
            className={`testi-feedback ${feedback.type === 'error' ? 'is-error' : 'is-success'}`}
            role="status"
          >
            {feedback.text}
          </div>
        )}
      </form>
    </section>
  );
}
