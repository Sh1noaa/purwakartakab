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
  `catatan` VARCHAR(255) DEFAULT NULL,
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
  `catatan` VARCHAR(255) DEFAULT NULL,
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
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_desa_domain` (`domain_desa`),
  KEY `idx_desa_kecamatan` (`kecamatan`),
  KEY `idx_desa_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
