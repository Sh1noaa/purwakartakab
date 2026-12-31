import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import pool from '../config/db.js';
import { getClientIp, writeAuditLog } from '../middleware/adminSecurity.js';

const SAFE_BACKUP_FILENAME_RE = /^[a-zA-Z0-9._-]+\.sql\.gz$/;
const EXCLUDED_TABLES = new Set(['admin_sessions', 'api_rate_limits']);
const INSERT_BATCH_SIZE = 100;

function resolveBackupDir() {
  return path.resolve(process.env.BACKUP_DIR || path.join(os.homedir(), 'backups', 'mysql'));
}

function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function quoteIdent(name) {
  return `\`${String(name).replace(/`/g, '``')}\``;
}

// GET /api/kelola-pwk/backup/list
export async function adminListBackups(_req, res, next) {
  try {
    const backupDir = resolveBackupDir();
    let files = [];

    if (fs.existsSync(backupDir)) {
      const entries = await fs.promises.readdir(backupDir, { withFileTypes: true });
      const candidates = entries
        .filter((e) => e.isFile() && SAFE_BACKUP_FILENAME_RE.test(e.name))
        .map((e) => e.name);

      const stats = await Promise.all(
        candidates.map(async (name) => {
          try {
            const st = await fs.promises.stat(path.join(backupDir, name));
            return {
              name,
              sizeBytes: st.size,
              modifiedAt: st.mtime.toISOString(),
            };
          } catch {
            return null;
          }
        })
      );

      files = stats
        .filter(Boolean)
        .sort((a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime())
        .slice(0, 30);
    }

    return res.json({
      ok: true,
      schedule: 'Setiap 3 hari pukul 02:00',
      cron: '0 2 */3 * *',
      retentionDays: Number(process.env.RETENTION_DAYS || 30),
      files,
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/kelola-pwk/backup/download
export async function adminDownloadBackup(req, res, next) {
  try {
    const ip = getClientIp(req);
    const requestedFile = typeof req.body?.filename === 'string' ? req.body.filename.trim() : '';

    // Mode 1: Unduh file arsip backup terjadwal dari server (validasi anti path-traversal ketat)
    if (requestedFile) {
      if (!SAFE_BACKUP_FILENAME_RE.test(requestedFile)) {
        return res.status(400).json({ ok: false, message: 'Nama file backup tidak valid.' });
      }
      const backupDir = resolveBackupDir();
      const targetPath = path.resolve(backupDir, requestedFile);
      const normalizedBase = backupDir.endsWith(path.sep) ? backupDir : `${backupDir}${path.sep}`;

      if (!targetPath.startsWith(normalizedBase)) {
        return res.status(400).json({ ok: false, message: 'Path file backup ditolak.' });
      }

      let stat;
      try {
        stat = await fs.promises.stat(targetPath);
      } catch {
        return res.status(404).json({ ok: false, message: 'File backup tidak ditemukan di server.' });
      }

      if (!stat.isFile()) {
        return res.status(404).json({ ok: false, message: 'File backup tidak ditemukan di server.' });
      }

      await writeAuditLog({
        adminId: req.admin.id,
        username: req.admin.username,
        action: 'DOWNLOAD_DB_BACKUP',
        entity: 'backup',
        detail: `Arsip server: ${requestedFile} (${stat.size} bytes)`,
        ip,
      });

      res.setHeader('Content-Type', 'application/gzip');
      res.setHeader('Content-Disposition', `attachment; filename="${requestedFile}"`);
      res.setHeader('Content-Length', String(stat.size));
      return fs.createReadStream(targetPath).pipe(res);
    }

    // Mode 2: Generate live SQL backup terkompresi (.sql.gz) langsung dari MySQL (tanpa shell exec)
    const dbName = process.env.DB_NAME || 'dashboard_purwakarta';
    const [tableRows] = await pool.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
    const tables = tableRows
      .map((r) => Object.values(r)[0])
      .filter((t) => typeof t === 'string' && !EXCLUDED_TABLES.has(t.toLowerCase()));

    const chunks = [
      `-- Dashboard Purwakarta MySQL Backup`,
      `-- Database: ${dbName}`,
      `-- Generated: ${new Date().toISOString()}`,
      `SET NAMES utf8mb4;`,
      `SET FOREIGN_KEY_CHECKS = 0;`,
      '',
    ];

    for (const table of tables) {
      const qTable = quoteIdent(table);
      const [[createRow]] = await pool.query(`SHOW CREATE TABLE ${qTable}`);
      const createSql = createRow?.['Create Table'];
      if (!createSql) continue;

      chunks.push(`DROP TABLE IF EXISTS ${qTable};`);
      chunks.push(`${createSql};`);
      chunks.push('');

      const [rows] = await pool.query(`SELECT * FROM ${qTable}`);
      if (rows.length > 0) {
        const cols = Object.keys(rows[0]);
        const colList = cols.map(quoteIdent).join(', ');
        for (let i = 0; i < rows.length; i += INSERT_BATCH_SIZE) {
          const batch = rows.slice(i, i + INSERT_BATCH_SIZE);
          const valuesSql = batch
            .map((row) => `(${cols.map((c) => pool.escape(row[c])).join(', ')})`)
            .join(',\n  ');
          chunks.push(`INSERT INTO ${qTable} (${colList}) VALUES\n  ${valuesSql};`);
        }
        chunks.push('');
      }
    }

    chunks.push('SET FOREIGN_KEY_CHECKS = 1;');
    chunks.push('');

    const gzBuffer = zlib.gzipSync(Buffer.from(chunks.join('\n'), 'utf8'), { level: 9 });
    const filename = `${dbName.replace(/[^a-zA-Z0-9_-]/g, '_')}_${formatTimestamp()}.sql.gz`;

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'DOWNLOAD_DB_BACKUP',
      entity: 'backup',
      detail: `Live snapshot: ${tables.length} tabel (${gzBuffer.length} bytes)`,
      ip,
    });

    res.setHeader('Content-Type', 'application/gzip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(gzBuffer.length));
    return res.send(gzBuffer);
  } catch (err) {
    return next(err);
  }
}
