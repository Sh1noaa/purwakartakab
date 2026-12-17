import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './config/db.js';
import { ensureSchemaAndAdmin } from './config/ensureSchema.js';
import { isOriginAllowed, publicApiRateLimiter } from './middleware/adminSecurity.js';
import subdomainRoutes from './routes/subdomainRoutes.js';
import katalogRoutes from './routes/katalogRoutes.js';
import desaRoutes from './routes/desaRoutes.js';
import testimonialRoutes from './routes/testimonialRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
// Hanya aktifkan trust proxy jika benar-benar berada di belakang reverse proxy (Nginx/Cloudflare)
app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);
const PORT = Number(process.env.PORT || 5000);
const IS_PROD = process.env.NODE_ENV === 'production';

// HTTP Security Headers (termasuk CSP & HSTS di produksi)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );
  if (IS_PROD) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin tidak diizinkan oleh CORS');
      err.status = 403;
      return callback(err);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Requested-With'],
  })
);
app.use(express.json({ limit: '64kb' }));

// API Healthcheck (tanpa membocorkan host, port, nama database, atau pesan error internal)
app.get('/api/health', async (_req, res) => {
  try {
    await testConnection();
    res.json({ ok: true, status: 'healthy' });
  } catch {
    res.status(503).json({ ok: false, status: 'unavailable' });
  }
});

// Routes utama untuk 3 halaman dashboard publik (dengan rate-limit anti-abuse)
app.use('/api/subdomains', publicApiRateLimiter, subdomainRoutes);
app.use('/api/katalog', publicApiRateLimiter, katalogRoutes);
app.use('/api/desa', publicApiRateLimiter, desaRoutes);
app.use('/api/testimonials', publicApiRateLimiter, testimonialRoutes);

// Routes tersembunyi khusus portal kelola administrator
app.use('/api/kelola-pwk', adminRoutes);

// 404 khusus endpoint API
app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, message: 'Endpoint API tidak ditemukan' });
});

// Blokir probing file sensitif / dotfile (.env, .git, .sql, .bak, .log, dll.)
const BLOCKED_PATH_RE = /(?:^|\/)\.(?!well-known(?:\/|$))|\.(?:env|sql|bak|log|zip|tar|gz|ini|pem|key|sh)$/i;
app.use((req, res, next) => {
  if (BLOCKED_PATH_RE.test(req.path)) {
    return res.status(404).json({ ok: false, message: 'Tidak ditemukan' });
  }
  return next();
});

// Sajikan hasil build React (client/dist) saat mode produksi / single-server
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { dotfiles: 'deny', index: false }));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global error handler (tanpa membocorkan stack trace ke klien)
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, message: 'Format JSON tidak valid' });
  }
  const status = err.status || 500;
  if (status >= 500) {
    console.error('[API Error]', IS_PROD ? err.message : err);
  }
  return res.status(status).json({
    ok: false,
    message: status === 403 ? 'Akses ditolak' : 'Terjadi kesalahan pada server',
  });
});

app.listen(PORT, async () => {
  try {
    await testConnection();
    await ensureSchemaAndAdmin();
    console.log(`[Server] Berjalan di http://localhost:${PORT} (MySQL terhubung: ${process.env.DB_NAME || 'dashboard_purwakarta'})`);
  } catch (err) {
    console.warn(`[Server] Berjalan di http://localhost:${PORT}, namun MySQL belum terhubung:`, err.message);
  }
});
