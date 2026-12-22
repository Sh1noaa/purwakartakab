-- Database: dashboard_purwakarta
-- Kompatibel dengan MySQL 8.0 / MariaDB 10.4 (Laragon & phpMyAdmin)

CREATE DATABASE IF NOT EXISTS `dashboard_purwakarta`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `dashboard_purwakarta`;

-- 1. Master Tabel OPD (Organisasi Perangkat Daerah)
CREATE TABLE IF NOT EXISTS `opd` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nama_opd` VARCHAR(200) NOT NULL,
  `singkatan` VARCHAR(60) DEFAULT NULL,
  `kategori` ENUM('SEKRETARIAT','INSPEKTORAT','DINAS','BADAN','SATPOL_PP','KECAMATAN','RSUD','LAINNYA') NOT NULL DEFAULT 'DINAS',
  `alamat_kantor` VARCHAR(255) DEFAULT NULL,
  `pic_nama` VARCHAR(120) DEFAULT NULL,
  `pic_jabatan` VARCHAR(120) DEFAULT NULL,
  `pic_kontak` VARCHAR(60) DEFAULT NULL,
  `pic_email` VARCHAR(150) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_opd_nama` (`nama_opd`),
  KEY `idx_opd_kategori` (`kategori`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel Subdomain (Halaman 1: Data Subdomain Purwakarta)
CREATE TABLE IF NOT EXISTS `subdomains` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `opd_id` INT UNSIGNED NOT NULL,
  `domain_name` VARCHAR(255) NOT NULL,
  `keterangan` ENUM('WEBSITE','APLIKASI') NOT NULL DEFAULT 'APLIKASI',
  `is_main_domain` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = Domain Utama (WEBSITE), 0 = Subdomain (APLIKASI)',
  `status` ENUM('Aktif','Mati') NOT NULL DEFAULT 'Aktif',
  `deskripsi` TEXT DEFAULT NULL,
  `catatan` VARCHAR(255) DEFAULT NULL,
  `pic_nama` VARCHAR(120) DEFAULT NULL,
  `pic_jabatan` VARCHAR(120) DEFAULT NULL,
  `pic_kontak` VARCHAR(60) DEFAULT NULL,
  `pic_email` VARCHAR(150) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_subdomains_opd` (`opd_id`),
  KEY `idx_subdomains_keterangan` (`keterangan`),
  KEY `idx_subdomains_domain` (`domain_name`),
  KEY `idx_subdomains_main` (`is_main_domain`),
  CONSTRAINT `fk_subdomains_opd`
    FOREIGN KEY (`opd_id`) REFERENCES `opd` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel Katalog Aplikasi (Halaman 2: Katalog Aplikasi Kab. Purwakarta)
CREATE TABLE IF NOT EXISTS `katalog_aplikasi` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `opd_id` INT UNSIGNED DEFAULT NULL,
  `nama_aplikasi` VARCHAR(200) NOT NULL COMMENT 'Nama OPD / Instansi pengelola aplikasi',
  `url` VARCHAR(255) NOT NULL,
  `layanan` ENUM('Layanan Publik','Layanan Administrasi') NOT NULL DEFAULT 'Layanan Publik',
  `status` ENUM('Aktif','Mati') NOT NULL DEFAULT 'Aktif',
  `server_ip` VARCHAR(64) NOT NULL DEFAULT '-',
  `lokasi_server` VARCHAR(100) NOT NULL DEFAULT 'Diskominfo',
  `deskripsi` TEXT DEFAULT NULL,
  `catatan` VARCHAR(255) DEFAULT NULL,
  `pic_nama` VARCHAR(120) DEFAULT NULL,
  `pic_jabatan` VARCHAR(120) DEFAULT NULL,
  `pic_kontak` VARCHAR(60) DEFAULT NULL,
  `pic_email` VARCHAR(150) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_katalog_opd` (`opd_id`),
  KEY `idx_katalog_nama` (`nama_aplikasi`),
  KEY `idx_katalog_status` (`status`),
  KEY `idx_katalog_layanan` (`layanan`),
  KEY `idx_katalog_server` (`server_ip`),
  CONSTRAINT `fk_katalog_opd`
    FOREIGN KEY (`opd_id`) REFERENCES `opd` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel Domain Desa.id (Halaman 3: Dashboard Data Domain Desa.id)
CREATE TABLE IF NOT EXISTS `desa_domains` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `kecamatan` VARCHAR(100) NOT NULL,
  `nama_desa` VARCHAR(120) NOT NULL,
  `domain_desa` VARCHAR(255) NOT NULL,
  `status` ENUM('Aktif','Belum Aktif','Mati') NOT NULL DEFAULT 'Aktif',
  `keterangan` VARCHAR(100) NOT NULL DEFAULT 'WEBSITE DESA',
  `catatan` VARCHAR(255) DEFAULT NULL,
  `pic_nama` VARCHAR(120) DEFAULT NULL,
  `pic_jabatan` VARCHAR(120) DEFAULT NULL,
  `pic_kontak` VARCHAR(60) DEFAULT NULL,
  `pic_email` VARCHAR(150) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_desa_domain` (`domain_desa`),
  KEY `idx_desa_kecamatan` (`kecamatan`),
  KEY `idx_desa_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel Admin Users (Autentikasi Terenkripsi scrypt + Lockout)
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(64) NOT NULL,
  `nama_lengkap` VARCHAR(120) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('superadmin','admin') NOT NULL DEFAULT 'admin',
  `failed_attempts` INT UNSIGNED NOT NULL DEFAULT 0,
  `locked_until` DATETIME DEFAULT NULL,
  `last_login_at` DATETIME DEFAULT NULL,
  `totp_secret` VARCHAR(128) DEFAULT NULL,
  `totp_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel Admin Sessions (Menyimpan hash SHA-256 token sesi)
CREATE TABLE IF NOT EXISTS `admin_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `token_hash` CHAR(64) NOT NULL,
  `admin_id` INT UNSIGNED NOT NULL,
  `ip_address` VARCHAR(64) DEFAULT NULL,
  `user_agent` VARCHAR(255) DEFAULT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_session_token_hash` (`token_hash`),
  KEY `idx_session_admin` (`admin_id`),
  KEY `idx_session_expires` (`expires_at`),
  CONSTRAINT `fk_session_admin`
    FOREIGN KEY (`admin_id`) REFERENCES `admin_users` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabel Audit Log Admin (Jejak Keamanan & Perubahan Data)
CREATE TABLE IF NOT EXISTS `admin_audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `admin_id` INT UNSIGNED DEFAULT NULL,
  `username` VARCHAR(64) DEFAULT NULL,
  `action` VARCHAR(64) NOT NULL,
  `entity` VARCHAR(64) DEFAULT NULL,
  `entity_id` VARCHAR(64) DEFAULT NULL,
  `detail` VARCHAR(255) DEFAULT NULL,
  `ip_address` VARCHAR(64) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_created` (`created_at`),
  KEY `idx_audit_admin` (`admin_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tabel Data Master Perangkat Daerah & Wilayah (OPD, Kecamatan, Kelurahan, Desa, Puskesmas)
CREATE TABLE IF NOT EXISTS `master_instansi` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `urutan` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `nama_instansi` VARCHAR(200) NOT NULL,
  `singkatan` VARCHAR(60) DEFAULT NULL,
  `jenis` ENUM('OPD','Kecamatan','Kelurahan','Desa','Puskesmas') NOT NULL DEFAULT 'OPD',
  `sub_jenis` VARCHAR(60) NOT NULL DEFAULT 'Dinas',
  `domain` VARCHAR(180) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_master_nama_jenis` (`nama_instansi`, `jenis`),
  KEY `idx_master_jenis` (`jenis`),
  KEY `idx_master_urutan` (`urutan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
