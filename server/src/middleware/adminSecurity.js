import pool from '../config/db.js';
import { hashSessionToken } from '../utils/authCrypto.js';

export const ADMIN_COOKIE_NAME = 'pwk_admin_sid';
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 jam

// In-memory sliding window rate limiter per IP untuk login (maks 8 percobaan / 15 menit)
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;
const loginAttemptsByIp = new Map();

export function getClientIp(req) {
  const raw = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '';
  return String(raw).split(',')[0].trim().slice(0, 64) || 'unknown';
}

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return out;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function setSessionCookie(res, rawToken) {
  const isProd = process.env.NODE_ENV === 'production';
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isProd) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res) {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${ADMIN_COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    'Max-Age=0',
  ];
  if (isProd) {
    parts.push('Secure');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

/**
 * Header keamanan khusus endpoint admin (no-store, no-referrer, no-sniff).
 */
export function adminNoStoreHeaders(_req, res, next) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  next();
}

/**
 * Proteksi CSRF berlapis untuk request mutasi (POST/PUT/DELETE):
 * 1. Memastikan header kustom X-Requested-With: XMLHttpRequest (tidak bisa dikirim cross-site form).
 * 2. Memverifikasi Origin/Referer jika tersedia berasal dari origin yang diizinkan.
 */
export function csrfProtection(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }

  const xrw = String(req.headers['x-requested-with'] || '');
  if (xrw !== 'XMLHttpRequest') {
    return res.status(403).json({
      ok: false,
      message: 'Permintaan ditolak oleh proteksi keamanan (CSRF).',
    });
  }

  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const origin = req.headers.origin;
  if (origin) {
    const isAllowed =
      allowedOrigins.includes(origin) ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    if (!isAllowed) {
      return res.status(403).json({
        ok: false,
        message: 'Origin tidak diizinkan.',
      });
    }
  }

  return next();
}

/**
 * Rate limiter khusus login untuk mencegah brute-force.
 */
export function loginRateLimiter(req, res, next) {
  const ip = getClientIp(req);
  const now = Date.now();
  const prev = (loginAttemptsByIp.get(ip) || []).filter((ts) => now - ts < LOGIN_WINDOW_MS);

  if (prev.length >= LOGIN_MAX_ATTEMPTS) {
    const retryAfterSec = Math.ceil((LOGIN_WINDOW_MS - (now - prev[0])) / 1000);
    res.setHeader('Retry-After', String(Math.max(1, retryAfterSec)));
    return res.status(429).json({
      ok: false,
      message: `Terlalu banyak percobaan login. Silakan coba lagi dalam ${Math.ceil(retryAfterSec / 60)} menit.`,
    });
  }

  prev.push(now);
  loginAttemptsByIp.set(ip, prev);

  // Pembersihan berkala agar map tidak membengkak
  if (loginAttemptsByIp.size > 2000) {
    for (const [k, list] of loginAttemptsByIp.entries()) {
      const valid = list.filter((ts) => now - ts < LOGIN_WINDOW_MS);
      if (valid.length === 0) loginAttemptsByIp.delete(k);
      else loginAttemptsByIp.set(k, valid);
    }
  }

  return next();
}

export function resetIpLoginAttempts(req) {
  const ip = getClientIp(req);
  loginAttemptsByIp.delete(ip);
}

/**
 * Middleware autentikasi admin berbasis HttpOnly session cookie -> SHA-256 hash di MySQL.
 */
export async function requireAdminAuth(req, res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[ADMIN_COOKIE_NAME];
    if (!rawToken || rawToken.length < 32) {
      return res.status(401).json({ ok: false, message: 'Sesi tidak valid atau telah berakhir.' });
    }

    const tokenHash = hashSessionToken(rawToken);
    const [rows] = await pool.query(
      `SELECT
        s.id AS sessionId,
        s.expires_at AS expiresAt,
        u.id AS adminId,
        u.username,
        u.nama_lengkap AS namaLengkap,
        u.role
       FROM admin_sessions s
       INNER JOIN admin_users u ON u.id = s.admin_id
       WHERE s.token_hash = ? AND s.expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    );

    if (rows.length === 0) {
      clearSessionCookie(res);
      return res.status(401).json({ ok: false, message: 'Sesi tidak valid atau telah berakhir.' });
    }

    req.admin = {
      id: rows[0].adminId,
      username: rows[0].username,
      namaLengkap: rows[0].namaLengkap,
      role: rows[0].role,
      sessionId: rows[0].sessionId,
      tokenHash,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

export async function writeAuditLog({ adminId = null, username = null, action, entity = null, entityId = null, detail = null, ip = null }) {
  try {
    await pool.execute(
      `INSERT INTO admin_audit_logs (admin_id, username, action, entity, entity_id, detail, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        adminId,
        username ? String(username).slice(0, 64) : null,
        String(action).slice(0, 64),
        entity ? String(entity).slice(0, 64) : null,
        entityId !== null && entityId !== undefined ? String(entityId).slice(0, 64) : null,
        detail ? String(detail).slice(0, 255) : null,
        ip ? String(ip).slice(0, 64) : null,
      ]
    );
  } catch (err) {
    console.warn('[AuditLog] Gagal mencatat log:', err.message);
  }
}
