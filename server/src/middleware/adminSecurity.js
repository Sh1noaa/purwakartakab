import pool from '../config/db.js';
import { hashSessionToken } from '../utils/authCrypto.js';

export const ADMIN_COOKIE_NAME = 'pwk_admin_sid';
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 jam
export const MAX_SESSIONS_PER_ADMIN = 5;

function createRateLimiter({ windowMs, maxAttempts, message, onLimit }) {
  const buckets = new Map();

  function middleware(req, res, next) {
    const ip = getClientIp(req);
    const now = Date.now();
    const prev = (buckets.get(ip) || []).filter((ts) => now - ts < windowMs);

    if (prev.length >= maxAttempts) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - prev[0])) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      if (typeof onLimit === 'function') {
        onLimit(req, ip, retryAfterSec);
      }
      return res.status(429).json({
        ok: false,
        message: typeof message === 'function' ? message(retryAfterSec) : message,
      });
    }

    prev.push(now);
    buckets.set(ip, prev);

    if (buckets.size > 3000) {
      for (const [k, list] of buckets.entries()) {
        const valid = list.filter((ts) => now - ts < windowMs);
        if (valid.length === 0) buckets.delete(k);
        else buckets.set(k, valid);
      }
    }

    return next();
  }

  middleware.resetForReq = (req) => {
    buckets.delete(getClientIp(req));
  };

  return middleware;
}

/**
 * Menggunakan req.ip yang dihitung aman oleh Express (tidak mempercayai header X-Forwarded-For mentah
 * kecuali TRUST_PROXY=1 diaktifkan secara eksplisit di belakang reverse proxy terpercaya).
 */
export function getClientIp(req) {
  const raw = req.ip || req.socket?.remoteAddress || 'unknown';
  return String(raw).replace(/[\r\n\t]/g, '').slice(0, 64) || 'unknown';
}

export function isOriginAllowed(origin) {
  if (!origin) return true;
  const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (allowedOrigins.includes(origin)) return true;

  // Hanya izinkan wildcard localhost pada mode development (bukan produksi)
  if (process.env.NODE_ENV !== 'production') {
    return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  }
  return false;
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
 * Header keamanan khusus endpoint admin (no-store, no-referrer, noindex).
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
 * 1. Menolak request lintas-situs berdasarkan header Fetch Metadata (Sec-Fetch-Site).
 * 2. Memastikan header kustom X-Requested-With: XMLHttpRequest.
 * 3. Memverifikasi Origin (atau Referer jika Origin tidak ada) berasal dari daftar yang diizinkan.
 */
export function csrfProtection(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }

  const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (fetchSite === 'cross-site') {
    return res.status(403).json({
      ok: false,
      message: 'Permintaan lintas situs ditolak oleh proteksi keamanan (CSRF).',
    });
  }

  const xrw = String(req.headers['x-requested-with'] || '');
  if (xrw !== 'XMLHttpRequest') {
    return res.status(403).json({
      ok: false,
      message: 'Permintaan ditolak oleh proteksi keamanan (CSRF).',
    });
  }

  const origin = req.headers.origin;
  if (origin && !isOriginAllowed(origin)) {
    return res.status(403).json({
      ok: false,
      message: 'Origin tidak diizinkan.',
    });
  }

  if (!origin && req.headers.referer) {
    try {
      const refOrigin = new URL(req.headers.referer).origin;
      if (!isOriginAllowed(refOrigin)) {
        return res.status(403).json({
          ok: false,
          message: 'Referer tidak diizinkan.',
        });
      }
    } catch {
      return res.status(403).json({
        ok: false,
        message: 'Header Referer tidak valid.',
      });
    }
  }

  return next();
}

// Rate limiter khusus login (maks 8 percobaan / 15 menit per IP + catat ke audit log)
export const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 8,
  message: (sec) => `Terlalu banyak percobaan login. Silakan coba lagi dalam ${Math.ceil(sec / 60)} menit.`,
  onLimit: (req, ip, retryAfterSec) => {
    writeAuditLog({
      username: String(req.body?.username || '').trim().slice(0, 64) || null,
      action: 'LOGIN_RATE_LIMITED',
      detail: `IP dibatasi sementara (${Math.ceil(retryAfterSec / 60)} menit)`,
      ip,
    });
  },
});

// Rate limiter umum untuk API publik (maks 180 request / menit per IP)
export const publicApiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxAttempts: 180,
  message: 'Terlalu banyak permintaan. Silakan tunggu sebentar.',
});

// Rate limiter untuk operasi admin (maks 80 request / menit per IP)
export const adminApiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxAttempts: 80,
  message: 'Terlalu banyak permintaan pada panel kelola. Silakan tunggu sebentar.',
});

export function resetIpLoginAttempts(req) {
  loginRateLimiter.resetForReq(req);
}

/**
 * Escape karakter wildcard LIKE (% dan _) serta backslash agar pencarian aman & tidak memicu full-scan palsu.
 */
export function escapeLike(str) {
  return String(str || '').replace(/[\\%_]/g, '\\$&');
}

const ALLOWED_ADMIN_ROLES = new Set(['superadmin', 'admin']);

/**
 * Middleware autentikasi & otorisasi role admin berbasis HttpOnly session cookie -> SHA-256 hash di MySQL.
 */
export async function requireAdminAuth(req, res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[ADMIN_COOKIE_NAME];
    if (!rawToken || rawToken.length < 32 || rawToken.length > 128) {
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

    const role = String(rows[0].role || '').toLowerCase();
    if (!ALLOWED_ADMIN_ROLES.has(role)) {
      clearSessionCookie(res);
      return res.status(403).json({ ok: false, message: 'Hak akses tidak mencukupi.' });
    }

    req.admin = {
      id: rows[0].adminId,
      username: rows[0].username,
      namaLengkap: rows[0].namaLengkap,
      role,
      sessionId: rows[0].sessionId,
      tokenHash,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

export async function writeAuditLog({ adminId = null, username = null, action, entity = null, entityId = null, detail = null, ip = null }) {
  const sanitize = (v, max) =>
    v !== null && v !== undefined
      ? String(v).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max)
      : null;

  try {
    await pool.execute(
      `INSERT INTO admin_audit_logs (admin_id, username, action, entity, entity_id, detail, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        adminId,
        sanitize(username, 64),
        sanitize(action, 64) || 'UNKNOWN',
        sanitize(entity, 64),
        sanitize(entityId, 64),
        sanitize(detail, 255),
        sanitize(ip, 64),
      ]
    );
  } catch (err) {
    console.warn('[AuditLog] Gagal mencatat log:', err.message);
  }
}
