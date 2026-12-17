import pool from '../config/db.js';
import { getClientIp } from '../middleware/adminSecurity.js';

const MOOD_LABELS = {
  1: 'Sangat Kurang',
  2: 'Kurang',
  3: 'Cukup',
  4: 'Baik',
  5: 'Sangat Baik',
};

const ALLOWED_PAGES = new Set(['subdomain', 'katalog', 'desa']);

function cleanText(val, maxLen) {
  return String(val || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

async function fetchSummaryPayload() {
  const [[agg]] = await pool.query(
    `SELECT COUNT(*) AS total, ROUND(AVG(rating), 2) AS avgRating
     FROM public_testimonials`
  );

  const [distRows] = await pool.query(
    `SELECT rating, COUNT(*) AS cnt
     FROM public_testimonials
     GROUP BY rating`
  );

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of distRows) {
    const key = Number(r.rating);
    if (key >= 1 && key <= 5) distribution[key] = Number(r.cnt || 0);
  }

  const [recent] = await pool.query(
    `SELECT
      id,
      rating,
      mood_label AS moodLabel,
      nama_pengunjung AS namaPengunjung,
      komentar,
      halaman,
      created_at AS createdAt
     FROM public_testimonials
     ORDER BY id DESC
     LIMIT 6`
  );

  return {
    total: Number(agg?.total || 0),
    averageRating: agg?.avgRating ? Number(agg.avgRating) : 0,
    distribution,
    recent,
  };
}

export async function getTestimonialSummary(_req, res, next) {
  try {
    const data = await fetchSummaryPayload();
    res.json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
}

export async function submitTestimonial(req, res, next) {
  try {
    const rating = Number(req.body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ ok: false, message: 'Pilihan penilaian harus antara 1 sampai 5.' });
    }

    const moodLabel = MOOD_LABELS[rating];
    const namaPengunjung = cleanText(req.body?.namaPengunjung, 80) || 'Pengunjung Publik';
    const komentar = cleanText(req.body?.komentar, 400) || null;
    const rawPage = cleanText(req.body?.halaman, 32).toLowerCase();
    const halaman = ALLOWED_PAGES.has(rawPage) ? rawPage : 'subdomain';
    const ip = getClientIp(req);

    const [result] = await pool.execute(
      `INSERT INTO public_testimonials (rating, mood_label, nama_pengunjung, komentar, halaman, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [rating, moodLabel, namaPengunjung, komentar, halaman, ip]
    );

    const summary = await fetchSummaryPayload();
    return res.status(201).json({
      ok: true,
      id: result.insertId,
      message: 'Terima kasih! Penilaian Anda berhasil tersimpan.',
      ...summary,
    });
  } catch (err) {
    return next(err);
  }
}
