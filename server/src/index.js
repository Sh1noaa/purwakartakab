import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './config/db.js';
import { ensureSchemaAndAdmin } from './config/ensureSchema.js';
import subdomainRoutes from './routes/subdomainRoutes.js';
import katalogRoutes from './routes/katalogRoutes.js';
import desaRoutes from './routes/desaRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT || 5000);

// HTTP Security Headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  next();
});

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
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

// Routes utama untuk 3 halaman dashboard publik
app.use('/api/subdomains', subdomainRoutes);
app.use('/api/katalog', katalogRoutes);
app.use('/api/desa', desaRoutes);

// Routes tersembunyi khusus portal kelola administrator
app.use('/api/kelola-pwk', adminRoutes);

// 404 khusus endpoint API
app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, message: 'Endpoint API tidak ditemukan' });
});

// Sajikan hasil build React (client/dist) saat mode produksi / single-server
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global error handler
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error('[API Error]', err);
  res.status(status).json({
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
