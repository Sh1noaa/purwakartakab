import pool from './db.js';
import { hashPassword, generateRandomStrongPassword } from '../utils/authCrypto.js';
import { MASTER_INSTANSI_SEED, PUSKESMAS_MASTER_SEED } from '../scripts/masterInstansiData.js';

async function columnExists(tableName, colName) {
  const [rows] = await pool.query(
    `SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
     LIMIT 1`,
    [tableName, colName]
  );
  return rows.length > 0;
}

async function addColumnIfMissing(tableName, colName, colDef) {
  const exists = await columnExists(tableName, colName);
  if (!exists) {
    await pool.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${colName}\` ${colDef}`);
  }
}

export async function ensureSchemaAndAdmin() {
  // Pastikan kolom PIC & deskripsi tersedia di tabel eksisting
  await addColumnIfMissing('opd', 'alamat_kantor', 'VARCHAR(255) DEFAULT NULL');
  await addColumnIfMissing('opd', 'pic_nama', 'VARCHAR(120) DEFAULT NULL');
  await addColumnIfMissing('opd', 'pic_jabatan', 'VARCHAR(120) DEFAULT NULL');
  await addColumnIfMissing('opd', 'pic_kontak', 'VARCHAR(60) DEFAULT NULL');
  await addColumnIfMissing('opd', 'pic_email', 'VARCHAR(150) DEFAULT NULL');

  await addColumnIfMissing('subdomains', 'deskripsi', 'TEXT DEFAULT NULL');
  await addColumnIfMissing('subdomains', 'pic_nama', 'VARCHAR(120) DEFAULT NULL');
  await addColumnIfMissing('subdomains', 'pic_jabatan', 'VARCHAR(120) DEFAULT NULL');
  await addColumnIfMissing('subdomains', 'pic_kontak', 'VARCHAR(60) DEFAULT NULL');
  await addColumnIfMissing('subdomains', 'pic_email', 'VARCHAR(150) DEFAULT NULL');

  await addColumnIfMissing('katalog_aplikasi', 'deskripsi', 'TEXT DEFAULT NULL');
  await addColumnIfMissing('katalog_aplikasi', 'pic_nama', 'VARCHAR(120) DEFAULT NULL');
  await addColumnIfMissing('katalog_aplikasi', 'pic_jabatan', 'VARCHAR(120) DEFAULT NULL');
  await addColumnIfMissing('katalog_aplikasi', 'pic_kontak', 'VARCHAR(60) DEFAULT NULL');
  await addColumnIfMissing('katalog_aplikasi', 'pic_email', 'VARCHAR(150) DEFAULT NULL');

  await addColumnIfMissing('desa_domains', 'catatan', 'VARCHAR(255) DEFAULT NULL');
  await addColumnIfMissing('desa_domains', 'pic_nama', 'VARCHAR(120) DEFAULT NULL');
  await addColumnIfMissing('desa_domains', 'pic_jabatan', 'VARCHAR(120) DEFAULT NULL');
  await addColumnIfMissing('desa_domains', 'pic_kontak', 'VARCHAR(60) DEFAULT NULL');
  await addColumnIfMissing('desa_domains', 'pic_email', 'VARCHAR(150) DEFAULT NULL');

  // Pastikan tabel autentikasi & audit log ada
  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`admin_users\` (
      \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`username\` VARCHAR(64) NOT NULL,
      \`nama_lengkap\` VARCHAR(120) NOT NULL,
      \`password_hash\` VARCHAR(255) NOT NULL,
      \`role\` ENUM('superadmin','admin') NOT NULL DEFAULT 'admin',
      \`failed_attempts\` INT UNSIGNED NOT NULL DEFAULT 0,
      \`locked_until\` DATETIME DEFAULT NULL,
      \`last_login_at\` DATETIME DEFAULT NULL,
      \`totp_secret\` VARCHAR(255) DEFAULT NULL,
      \`totp_enabled\` TINYINT(1) NOT NULL DEFAULT 0,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uq_admin_username\` (\`username\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`admin_sessions\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`token_hash\` CHAR(64) NOT NULL,
      \`admin_id\` INT UNSIGNED NOT NULL,
      \`ip_address\` VARCHAR(64) DEFAULT NULL,
      \`user_agent\` VARCHAR(255) DEFAULT NULL,
      \`expires_at\` DATETIME NOT NULL,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uq_session_token_hash\` (\`token_hash\`),
      KEY \`idx_session_admin\` (\`admin_id\`),
      KEY \`idx_session_expires\` (\`expires_at\`),
      CONSTRAINT \`fk_session_admin\`
        FOREIGN KEY (\`admin_id\`) REFERENCES \`admin_users\` (\`id\`)
        ON DELETE CASCADE
        ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`admin_audit_logs\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`admin_id\` INT UNSIGNED DEFAULT NULL,
      \`username\` VARCHAR(64) DEFAULT NULL,
      \`action\` VARCHAR(64) NOT NULL,
      \`entity\` VARCHAR(64) DEFAULT NULL,
      \`entity_id\` VARCHAR(64) DEFAULT NULL,
      \`detail\` VARCHAR(255) DEFAULT NULL,
      \`ip_address\` VARCHAR(64) DEFAULT NULL,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      KEY \`idx_audit_created\` (\`created_at\`),
      KEY \`idx_audit_admin\` (\`admin_id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`api_rate_limits\` (
      \`bucket_key\` VARCHAR(128) NOT NULL,
      \`hits\` INT UNSIGNED NOT NULL DEFAULT 1,
      \`window_start\` DATETIME NOT NULL,
      PRIMARY KEY (\`bucket_key\`),
      KEY \`idx_rl_window\` (\`window_start\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS \`master_instansi\` (
      \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`urutan\` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
      \`nama_instansi\` VARCHAR(200) NOT NULL,
      \`singkatan\` VARCHAR(60) DEFAULT NULL,
      \`jenis\` ENUM('OPD','Kecamatan','Kelurahan','Desa','Puskesmas') NOT NULL DEFAULT 'OPD',
      \`sub_jenis\` VARCHAR(60) NOT NULL DEFAULT 'Dinas',
      \`domain\` VARCHAR(180) DEFAULT NULL,
      \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`updated_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uq_master_nama_jenis\` (\`nama_instansi\`, \`jenis\`),
      KEY \`idx_master_jenis\` (\`jenis\`),
      KEY \`idx_master_urutan\` (\`urutan\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  // Tambahkan kolom domain bila tabel lama belum memilikinya
  const [domainCol] = await pool.query("SHOW COLUMNS FROM `master_instansi` LIKE 'domain'");
  if (domainCol.length === 0) {
    await pool.query('ALTER TABLE `master_instansi` ADD COLUMN `domain` VARCHAR(180) DEFAULT NULL AFTER `sub_jenis`');
  }

  // Auto-seed seluruh Data Master bila tabel masih kosong
  const [[masterCountRow]] = await pool.query('SELECT COUNT(*) AS cnt FROM master_instansi');
  if (Number(masterCountRow?.cnt || 0) === 0 && MASTER_INSTANSI_SEED.length > 0) {
    const placeholders = MASTER_INSTANSI_SEED.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
    const values = [];
    for (const item of MASTER_INSTANSI_SEED) {
      values.push(item.urutan, item.nama, item.singkatan || null, item.jenis, item.subJenis, item.domain || null);
    }
    await pool.query(
      `INSERT IGNORE INTO master_instansi (urutan, nama_instansi, singkatan, jenis, sub_jenis, domain)
       VALUES ${placeholders}`,
      values
    );
  } else if (PUSKESMAS_MASTER_SEED.length > 0) {
    // Auto-seed 20 Puskesmas jika belum ada di tabel master_instansi
    const [[pkmCountRow]] = await pool.query("SELECT COUNT(*) AS cnt FROM master_instansi WHERE jenis = 'Puskesmas'");
    if (Number(pkmCountRow?.cnt || 0) === 0) {
      const placeholders = PUSKESMAS_MASTER_SEED.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
      const values = [];
      for (const item of PUSKESMAS_MASTER_SEED) {
        values.push(item.urutan, item.nama, item.singkatan || null, item.jenis, item.subJenis, item.domain || null);
      }
      await pool.query(
        `INSERT IGNORE INTO master_instansi (urutan, nama_instansi, singkatan, jenis, sub_jenis, domain)
         VALUES ${placeholders}`,
        values
      );
    }
  }

  // Tambahkan kolom TOTP 2FA pada admin_users bila belum ada, dan pastikan lebar cukup untuk AES-256-GCM
  const [totpCols] = await pool.query("SHOW COLUMNS FROM `admin_users` LIKE 'totp_enabled'");
  if (totpCols.length === 0) {
    await pool.query(
      'ALTER TABLE `admin_users` ADD COLUMN `totp_secret` VARCHAR(255) DEFAULT NULL AFTER `last_login_at`, ADD COLUMN `totp_enabled` TINYINT(1) NOT NULL DEFAULT 0 AFTER `totp_secret`'
    );
  } else {
    const [secretCol] = await pool.query("SHOW COLUMNS FROM `admin_users` LIKE 'totp_secret'");
    if (secretCol[0] && String(secretCol[0].Type || '').toLowerCase() === 'varchar(128)') {
      await pool.query('ALTER TABLE `admin_users` MODIFY COLUMN `totp_secret` VARCHAR(255) DEFAULT NULL');
    }
  }

  // Bersihkan sesi kedaluwarsa
  await pool.query('DELETE FROM admin_sessions WHERE expires_at < NOW()');

  // Buat admin default jika belum ada (NOL hardcoded password di source code)
  const [[countRow]] = await pool.query('SELECT COUNT(*) AS cnt FROM admin_users');
  if (Number(countRow?.cnt || 0) === 0) {
    const isProd = process.env.NODE_ENV === 'production';
    const username = (process.env.ADMIN_INIT_USERNAME || 'admin_diskominfo').trim();
    const envPassword = (process.env.ADMIN_INIT_PASSWORD || '').trim();
    if (isProd && !envPassword) {
      console.warn('[Security] NODE_ENV=production: ADMIN_INIT_PASSWORD belum diset di .env, skip pembuatan akun default.');
    } else {
      const generated = !envPassword;
      const password = envPassword || generateRandomStrongPassword();
      const hash = await hashPassword(password);
      await pool.execute(
        `INSERT INTO admin_users (username, nama_lengkap, password_hash, role)
         VALUES (?, ?, ?, 'superadmin')`,
        [username, 'Administrator Diskominfo Purwakarta', hash]
      );
      if (generated) {
        console.warn(
          `[Security] Akun admin awal '${username}' dibuat dengan password acak satu kali (development): ${password} — segera ubah di panel admin atau set ADMIN_INIT_PASSWORD di .env.`
        );
      }
    }
  }
}
