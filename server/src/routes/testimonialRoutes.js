import { Router } from 'express';
import { getTestimonialSummary, submitTestimonial } from '../controllers/testimonialController.js';
import { getClientIp } from '../middleware/adminSecurity.js';

const router = Router();

// Rate limiter khusus submit testimoni (maks 12 kali / 15 menit per IP)
const submitBuckets = new Map();
function testimonialSubmitLimiter(req, res, next) {
  const ip = getClientIp(req);
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const prev = (submitBuckets.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= 12) {
    return res.status(429).json({
      ok: false,
      message: 'Terlalu banyak pengiriman penilaian. Silakan coba lagi beberapa menit lagi.',
    });
  }
  prev.push(now);
  submitBuckets.set(ip, prev);
  if (submitBuckets.size > 2000) {
    for (const [k, list] of submitBuckets.entries()) {
      const valid = list.filter((ts) => now - ts < windowMs);
      if (valid.length === 0) submitBuckets.delete(k);
      else submitBuckets.set(k, valid);
    }
  }
  return next();
}

router.get('/', getTestimonialSummary);
router.post('/', testimonialSubmitLimiter, submitTestimonial);

export default router;
