import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import mysql from 'mysql2';
import pool from '../config/db.js';
import { getClientIp, writeAuditLog } from '../middleware/adminSecurity.js';

const SAFE_BACKUP_FILENAME_RE = /^[a-zA-Z0-9._-]+\.sql\.gz$/;
const EXCLUDED_TABLES = new Set(['admin_sessions', 'api_rate_limits']);
const INSERT_BATCH_SIZE = 100;
const MIN_VALID_GZ_BYTES = 64;
const MIN_VALID_SQL_BYTES = 180;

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

export function isValidGzipBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < MIN_VALID_GZ_BYTES) return false;
  if (buf[0] !== 0x1f || buf[1] !== 0x8b) return false;
  try {
    const unzipped = zlib.gunzipSync(buf);
    return unzipped.length >= MIN_VALID_SQL_BYTES;
  } catch {
    return false;
  }
}

export async function buildSqlBackupPayload(dbPool = pool, dbName = process.env.DB_NAME || 'dashboard_purwakarta', { compress = true } = {}) {
  const [tableRows] = await dbPool.query("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
  const tables = tableRows
    .map((r) => Object.values(r)[0])
    .filter((t) => typeof t === 'string' && !EXCLUDED_TABLES.has(t.toLowerCase()));

  if (tables.length === 0) {
    const err = new Error('Tidak ditemukan tabel pada database untuk di-backup.');
    err.status = 500;
    throw err;
  }

  const chunks = [
    `-- Dashboard Purwakarta MySQL Backup`,
    `-- Database: ${dbName}`,
    `-- Generated: ${new Date().toISOString()}`,
    `SET NAMES utf8mb4;`,
    `SET FOREIGN_KEY_CHECKS = 0;`,
    '',
  ];

  let exportedTables = 0;
  for (const table of tables) {
    const qTable = quoteIdent(table);
    const [[createRow]] = await dbPool.query(`SHOW CREATE TABLE ${qTable}`);
    const createSql =
      createRow?.['Create Table'] ||
      createRow?.['CREATE TABLE'] ||
      (createRow ? Object.values(createRow)[1] : null);
    if (typeof createSql !== 'string' || !createSql.trim()) continue;

    exportedTables += 1;
    chunks.push(`DROP TABLE IF EXISTS ${qTable};`);
    chunks.push(`${createSql};`);
    chunks.push('');

    const [rows] = await dbPool.query(`SELECT * FROM ${qTable}`);
    if (rows.length > 0) {
      const cols = Object.keys(rows[0]);
      const colList = cols.map(quoteIdent).join(', ');
      for (let i = 0; i < rows.length; i += INSERT_BATCH_SIZE) {
        const batch = rows.slice(i, i + INSERT_BATCH_SIZE);
        const valuesSql = batch
          .map((row) => `(${cols.map((c) => mysql.escape(row[c])).join(', ')})`)
          .join(',\n  ');
        chunks.push(`INSERT INTO ${qTable} (${colList}) VALUES\n  ${valuesSql};`);
      }
      chunks.push('');
    }
  }

  chunks.push('SET FOREIGN_KEY_CHECKS = 1;');
  chunks.push('');

  const sqlBuffer = Buffer.from(chunks.join('\n'), 'utf8');
  if (exportedTables === 0 || sqlBuffer.length < MIN_VALID_SQL_BYTES) {
    const err = new Error('Hasil dump SQL kosong. Periksa hak akses user database.');
    err.status = 500;
    throw err;
  }

  const safeDb = dbName.replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!compress) {
    return {
      buffer: sqlBuffer,
      filename: `${safeDb}_${formatTimestamp()}.sql`,
      tableCount: exportedTables,
      rawBytes: sqlBuffer.length,
    };
  }

  const gzBuffer = zlib.gzipSync(sqlBuffer, { level: 9 });
  if (!isValidGzipBuffer(gzBuffer)) {
    const err = new Error('Gagal memverifikasi arsip backup .sql.gz.');
    err.status = 500;
    throw err;
  }

  return {
    buffer: gzBuffer,
    filename: `${safeDb}_${formatTimestamp()}.sql.gz`,
    tableCount: exportedTables,
    rawBytes: sqlBuffer.length,
  };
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
            const fullPath = path.join(backupDir, name);
            const st = await fs.promises.stat(fullPath);
            let isValid = st.size >= MIN_VALID_GZ_BYTES;
            if (isValid) {
              const fh = await fs.promises.open(fullPath, 'r');
              try {
                const head = Buffer.alloc(2);
                const { bytesRead } = await fh.read(head, 0, 2, 0);
                isValid = bytesRead === 2 && head[0] === 0x1f && head[1] === 0x8b;
              } finally {
                await fh.close();
              }
            }
            return {
              name,
              sizeBytes: st.size,
              isValid,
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
    const requestedFormat = String(req.body?.format || 'gz').trim().toLowerCase();

    // Mode 1: Unduh file arsip backup terjadwal dari server (validasi anti path-traversal + integritas gzip)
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

      let fileBuf;
      try {
        const stat = await fs.promises.stat(targetPath);
        if (!stat.isFile()) {
          return res.status(404).json({ ok: false, message: 'File backup tidak ditemukan di server.' });
        }
        fileBuf = await fs.promises.readFile(targetPath);
      } catch {
        return res.status(404).json({ ok: false, message: 'File backup tidak ditemukan di server.' });
      }

      if (!isValidGzipBuffer(fileBuf)) {
        return res.status(422).json({
          ok: false,
          message: `File arsip "${requestedFile}" di server kosong atau rusak (${fileBuf.length} byte). Gunakan tombol Unduh Backup Live untuk snapshot terbaru.`,
        });
      }

      await writeAuditLog({
        adminId: req.admin.id,
        username: req.admin.username,
        action: 'DOWNLOAD_DB_BACKUP',
        entity: 'backup',
        detail: `Arsip server: ${requestedFile} (${fileBuf.length} bytes)`,
        ip,
      });

      if (req.body?.delivery === 'binary') {
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Content-Encoding', 'identity');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private, no-transform');
        res.setHeader('Content-Disposition', `attachment; filename="${requestedFile}"`);
        res.setHeader('Content-Length', String(fileBuf.length));
        return res.status(200).end(fileBuf);
      }

      return res.json({
        ok: true,
        filename: requestedFile,
        sizeBytes: fileBuf.length,
        encoding: 'base64',
        data: fileBuf.toString('base64'),
      });
    }

    // Mode 2: Generate live SQL backup (.sql.gz atau .sql) langsung dari MySQL (tanpa shell exec)
    const compress = requestedFormat !== 'sql';
    const { buffer, filename, tableCount, rawBytes } = await buildSqlBackupPayload(
      pool,
      process.env.DB_NAME || 'dashboard_purwakarta',
      { compress }
    );

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'DOWNLOAD_DB_BACKUP',
      entity: 'backup',
      detail: `Live snapshot (${compress ? 'sql.gz' : 'sql'}): ${tableCount} tabel (${buffer.length} bytes, raw ${rawBytes} bytes)`,
      ip,
    });

    if (req.body?.delivery === 'binary') {
      res.setHeader('Content-Type', compress ? 'application/octet-stream' : 'text/plain; charset=utf-8');
      res.setHeader('Content-Encoding', 'identity');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private, no-transform');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('X-Backup-Bytes', String(buffer.length));
      res.setHeader('X-Backup-Tables', String(tableCount));
      return res.status(200).end(buffer);
    }

    return res.json({
      ok: true,
      filename,
      sizeBytes: buffer.length,
      rawBytes,
      tableCount,
      encoding: 'base64',
      data: buffer.toString('base64'),
    });
  } catch (err) {
    return next(err);
  }
}
