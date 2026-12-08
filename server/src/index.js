import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './config/db.js';
import subdomainRoutes from './routes/subdomainRoutes.js';
import katalogRoutes from './routes/katalogRoutes.js';
import desaRoutes from './routes/desaRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 5000);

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
      return callback(new Error('Origin tidak diizinkan oleh CORS'));
    },
  })
);
app.use(express.json());

// API Healthcheck
app.get('/api/health', async (_req, res) => {
  try {
    await testConnection();
    res.json({
      ok: true,
      database: process.env.DB_NAME || 'dashboard_purwakarta',
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      message: 'Koneksi database MySQL Laragon gagal',
      error: err.message,
    });
  }
});

// Routes utama untuk 3 halaman dashboard
app.use('/api/subdomains', subdomainRoutes);
app.use('/api/katalog', katalogRoutes);
app.use('/api/desa', desaRoutes);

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
  console.error('[API Error]', err);
  res.status(500).json({
    ok: false,
    message: 'Terjadi kesalahan pada server',
    error: process.env.NODE_ENV === 'production' ? undefined : err.message,
  });
});

app.listen(PORT, async () => {
  try {
    await testConnection();
    console.log(`[Server] Berjalan di http://localhost:${PORT} (MySQL terhubung: ${process.env.DB_NAME || 'dashboard_purwakarta'})`);
  } catch (err) {
    console.warn(`[Server] Berjalan di http://localhost:${PORT}, namun MySQL belum terhubung:`, err.message);
  }
});
