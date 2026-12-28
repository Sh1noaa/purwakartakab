import pool from '../config/db.js';
import { hashSessionToken, generateCsrfToken, safeEqualStrings } from '../utils/authCrypto.js';

export const ADMIN_COOKIE_NAME = 'pwk_admin_sid';
export const CSRF_COOKIE_NAME = 'pwk_csrf_token';
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 jam
export const MAX_SESSIONS_PER_ADMIN = 5;

function createRateLimiter({ name = 'api', windowMs, maxAttempts, message, onLimit, persistent = false }) {
  const buckets = new Map();
  let lastDbCleanup = 0;

  async function checkPersistent(ip, now) {
    const windowSec = Math.max(1, Math.floor(windowMs / 1000));
    const key = `${name}:${ip}`.slice(0, 128);

    await pool.execute(
      `INSERT INTO api_rate_limits (bucket_key, hits, window_start)
       VALUES (?, 1, NOW())
       ON DUPLICATE KEY UPDATE
         hits = IF(TIMESTAMPDIFF(SECOND, window_start, NOW()) >= ?, 1, hits + 1),
         window_start = IF(TIMESTAMPDIFF(SECOND, window_start, NOW()) >= ?, NOW(), window_start)`,
      [key, windowSec, windowSec]
    );

    const [[row]] = await pool.query(
      `SELECT hits,
              GREATEST(1, ? - TIMESTAMPDIFF(SECOND, window_start, NOW())) AS retryAfterSec
       FROM api_rate_limits
       WHERE bucket_key = ?
       LIMIT 1`,
      [windowSec, key]
    );

    // Bersihkan record kadaluwarsa secara berkala agar tabel tetap ringan
    if (now - lastDbCleanup > 5 * 60 * 1000) {
      lastDbCleanup = now;
      pool
        .execute('DELETE FROM api_rate_limits WHERE window_start < DATE_SUB(NOW(), INTERVAL 30 MINUTE)')
        .catch(() => {});
    }

    return {
      hits: Number(row?.hits || 1),
      retryAfterSec: Math.max(1, Number(row?.retryAfterSec || 1)),
    };
  }

  async function middleware(req, res, next) {
    const ip = getClientIp(req);
    const now = Date.now();

    if (persistent) {
      try {
        const { hits, retryAfterSec } = await checkPersistent(ip, now);
        if (hits > maxAttempts) {
          res.setHeader('Retry-After', String(retryAfterSec));
          if (typeof onLimit === 'function') {
            onLimit(req, ip, retryAfterSec);
          }
          return res.status(429).json({
            ok: false,
            message: typeof message === 'function' ? message(retryAfterSec) : message,
          });
        }
        return next();
      } catch {
        // Fallback halus ke in-memory limiter jika DB sementara tidak terjangkau
      }
    }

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
    const ip = getClientIp(req);
    buckets.delete(ip);
    if (persistent) {
      const key = `${name}:${ip}`.slice(0, 128);
      pool.execute('DELETE FROM api_rate_limits WHERE bucket_key = ?', [key]).catch(() => {});
    }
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

export function setSessionCookie(res, rawToken, csrfToken = generateCsrfToken()) {
  const isProd = process.env.NODE_ENV === 'production';
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  const sidParts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    `Max-Age=${maxAgeSec}`,
  ];
  const csrfParts = [
    `${CSRF_COOKIE_NAME}=${encodeURIComponent(csrfToken)}`,
    'SameSite=Strict',
    'Path=/',
    `Max-Age=${maxAgeSec}`,
  ];
  if (isProd) {
    sidParts.push('Secure');
    csrfParts.push('Secure');
  }
  res.setHeader('Set-Cookie', [sidParts.join('; '), csrfParts.join('; ')]);
  return csrfToken;
}

export function clearSessionCookie(res) {
  const isProd = process.env.NODE_ENV === 'production';
  const sidParts = [
    `${ADMIN_COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Strict',
    'Path=/',
    'Max-Age=0',
  ];
  const csrfParts = [
    `${CSRF_COOKIE_NAME}=`,
    'SameSite=Strict',
    'Path=/',
    'Max-Age=0',
  ];
  if (isProd) {
    sidParts.push('Secure');
    csrfParts.push('Secure');
  }
  res.setHeader('Set-Cookie', [sidParts.join('; '), csrfParts.join('; ')]);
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
 * 3. Memastikan Content-Type application/json untuk request bermuatan body (blokir form-urlencoded CSRF).
 * 4. Memverifikasi Origin (atau Referer jika Origin tidak ada) berasal dari daftar yang diizinkan.
 * 5. Double-Submit Cryptographic CSRF Token (X-CSRF-Token harus cocok constant-time dengan cookie pwk_csrf_token)
 *    untuk seluruh request mutasi ketika sesi admin aktif.
 */
export function csrfProtection(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }

  const ip = getClientIp(req);
  const rejectCsrf = (detail, message) => {
    writeAuditLog({
      action: 'CSRF_BLOCKED',
      entity: req.path,
      detail,
      ip,
    });
    return res.status(403).json({ ok: false, message });
  };

  const fetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  if (fetchSite === 'cross-site') {
    return rejectCsrf('Sec-Fetch-Site cross-site', 'Permintaan lintas situs ditolak oleh proteksi keamanan (CSRF).');
  }

  const xrw = String(req.headers['x-requested-with'] || '');
  if (xrw !== 'XMLHttpRequest') {
    return rejectCsrf('Missing X-Requested-With header', 'Permintaan ditolak oleh proteksi keamanan (CSRF).');
  }

  // Tolak simple-request content-type (text/plain, form-urlencoded) saat ada body pada POST/PUT
  if ((req.method === 'POST' || req.method === 'PUT') && Number(req.headers['content-length'] || 0) > 0) {
    const ct = String(req.headers['content-type'] || '').toLowerCase();
    if (!ct.includes('application/json')) {
      return rejectCsrf(`Invalid Content-Type: ${ct.slice(0, 60)}`, 'Tipe konten permintaan tidak diizinkan.');
    }
  }

  const origin = req.headers.origin;
  if (origin && !isOriginAllowed(origin)) {
    return rejectCsrf(`Disallowed Origin: ${origin.slice(0, 80)}`, 'Origin tidak diizinkan.');
  }

  if (!origin && req.headers.referer) {
    try {
      const refOrigin = new URL(req.headers.referer).origin;
      if (!isOriginAllowed(refOrigin)) {
        return rejectCsrf(`Disallowed Referer: ${refOrigin.slice(0, 80)}`, 'Referer tidak diizinkan.');
      }
    } catch {
      return rejectCsrf('Malformed Referer header', 'Header Referer tidak valid.');
    }
  }

  // Verifikasi Double-Submit CSRF Token untuk seluruh mutasi ber-sesi (kecuali /auth/login)
  const isLoginPath = req.path === '/auth/login';
  if (!isLoginPath) {
    const cookies = parseCookies(req.headers.cookie);
    const hasSession = Boolean(cookies[ADMIN_COOKIE_NAME]);
    const cookieToken = cookies[CSRF_COOKIE_NAME] || '';
    const headerToken = String(req.headers['x-csrf-token'] || '');
    if (hasSession && cookieToken && !safeEqualStrings(cookieToken, headerToken)) {
      return rejectCsrf('Invalid or missing X-CSRF-Token', 'Token keamanan CSRF tidak valid. Muat ulang halaman dan coba lagi.');
    }
  }

  return next();
}

// Rate limiter khusus login (maks 8 percobaan / 15 menit per IP — in-memory + persisten di MySQL)
const memoryLoginRateLimiter = createRateLimiter({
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

export async function loginRateLimiter(req, res, next) {
  const ip = getClientIp(req);
  try {
    const [[row]] = await pool.query(
      `SELECT COUNT(*) AS failCount,
              TIMESTAMPDIFF(SECOND, NOW(), DATE_ADD(MIN(created_at), INTERVAL 15 MINUTE)) AS retrySec
       FROM admin_audit_logs
       WHERE ip_address = ?
         AND action IN ('LOGIN_FAILED', 'LOGIN_2FA_FAILED')
         AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)`,
      [ip]
    );
    if (Number(row?.failCount || 0) >= 8) {
      const retryAfterSec = Math.max(60, Number(row?.retrySec || 900));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        ok: false,
        message: `Terlalu banyak percobaan login gagal dari alamat ini. Coba lagi dalam ${Math.ceil(retryAfterSec / 60)} menit.`,
      });
    }
  } catch {
    // Fallback ke in-memory limiter jika DB sedang sibuk
  }
  return memoryLoginRateLimiter(req, res, next);
}

loginRateLimiter.resetForReq = (req) => {
  memoryLoginRateLimiter.resetForReq(req);
};

// Rate limiter umum untuk API publik (maks 180 request / menit per IP, persisten di MySQL + fallback memori)
export const publicApiRateLimiter = createRateLimiter({
  name: 'pub',
  windowMs: 60 * 1000,
  maxAttempts: 180,
  persistent: true,
  message: 'Terlalu banyak permintaan. Silakan tunggu sebentar.',
});

// Rate limiter untuk operasi admin (maks 80 request / menit per IP, persisten di MySQL + fallback memori)
export const adminApiRateLimiter = createRateLimiter({
  name: 'adm',
  windowMs: 60 * 1000,
  maxAttempts: 80,
  persistent: true,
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
        s.user_agent AS sessionUa,
        u.id AS adminId,
        u.username,
        u.nama_lengkap AS namaLengkap,
        u.role,
        u.totp_enabled AS totpEnabled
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

    // Deteksi perubahan User-Agent mencurigakan (potensi pencurian cookie sesi)
    const reqUa = String(req.headers['user-agent'] || '').slice(0, 255);
    if (rows[0].sessionUa && reqUa && rows[0].sessionUa !== reqUa) {
      await writeAuditLog({
        adminId: rows[0].adminId,
        username: rows[0].username,
        action: 'SUSPICIOUS_SESSION_UA',
        detail: 'Perubahan User-Agent terdeteksi pada sesi aktif',
        ip: getClientIp(req),
      });
    }

    req.admin = {
      id: rows[0].adminId,
      username: rows[0].username,
      namaLengkap: rows[0].namaLengkap,
      role,
      totpEnabled: Boolean(rows[0].totpEnabled),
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
