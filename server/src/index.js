import dotenv from 'dotenv';
import { testConnection } from './config/db.js';
import { ensureSchemaAndAdmin } from './config/ensureSchema.js';
import { createApp } from './app.js';

dotenv.config();

const PORT = Number(process.env.PORT || 5000);
const app = createApp();

app.listen(PORT, async () => {
  try {
    await testConnection();
    await ensureSchemaAndAdmin();
    console.log(`[Server] Berjalan di http://localhost:${PORT} (MySQL terhubung: ${process.env.DB_NAME || 'dashboard_purwakarta'})`);
  } catch (err) {
    console.warn(`[Server] Berjalan di http://localhost:${PORT}, namun MySQL belum terhubung:`, err.message);
  }
});
