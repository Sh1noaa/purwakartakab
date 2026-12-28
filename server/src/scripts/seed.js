import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { SERVER_IPS, KECAMATAN_DESA_SAMPLE } from './seedData.js';
import { REAL_OPD_LIST, REAL_SUBDOMAIN_RECORDS } from './realSubdomainData.js';
import { hashPassword, generateRandomStrongPassword } from '../utils/authCrypto.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DB_NAME = process.env.DB_NAME || 'dashboard_purwakarta';

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

async function seed() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    multipleStatements: true,
    charset: 'utf8mb4',
  });

  try {
    console.log('1. Menjalankan schema database...');
    const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await conn.query(schemaSql);
    await conn.changeUser({ database: DB_NAME });

    console.log('2. Membersihkan data lama...');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('DROP TABLE IF EXISTS subdomains');
    await conn.query('DROP TABLE IF EXISTS katalog_aplikasi');
    await conn.query('DROP TABLE IF EXISTS desa_domains');
    await conn.query('DROP TABLE IF EXISTS opd');
    await conn.query('DROP TABLE IF EXISTS admin_sessions');
    await conn.query('DROP TABLE IF EXISTS admin_audit_logs');
    await conn.query('DROP TABLE IF EXISTS admin_users');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    await conn.query(schemaSql);
    await conn.changeUser({ database: DB_NAME });

    // 3. Insert 25 OPD Resmi dari Data Pendataan 2026
    console.log(`3. Memasukkan ${REAL_OPD_LIST.length} OPD resmi beserta data PIC...`);
    const opdIdByCode = new Map();
    const opdInfoByCode = new Map();
    for (const item of REAL_OPD_LIST) {
      const emailSlug = slugify(item.singkatan || item.nama);
      const [res] = await conn.execute(
        `INSERT INTO opd (nama_opd, singkatan, kategori, alamat_kantor, pic_nama, pic_jabatan, pic_kontak, pic_email)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.nama,
          item.singkatan,
          item.kategori,
          item.alamat,
          item.picNama,
          `PIC Pengelola Layanan ${item.singkatan}`,
          item.picKontak,
          `pic.${emailSlug}@purwakartakab.go.id`,
        ]
      );
      opdIdByCode.set(item.code, res.insertId);
      opdInfoByCode.set(item.code, item);
    }

    // 4. Insert 101 Data Resmi Subdomain (Halaman 1) — tanpa status aktif/tidak aktif
    console.log(`4. Memasukkan ${REAL_SUBDOMAIN_RECORDS.length} data resmi subdomain (Halaman 1)...`);
    const subdomainRows = REAL_SUBDOMAIN_RECORDS.map((r) => {
      const opdId = opdIdByCode.get(r.opdCode);
      const opd = opdInfoByCode.get(r.opdCode);
      if (!opdId || !opd) throw new Error(`OPD tidak ditemukan: ${r.opdCode}`);
      const hostSlug = slugify(r.domain.split('.')[0]);
      return [
        opdId,
        r.domain,
        r.keterangan,
        r.keterangan === 'WEBSITE' ? 1 : 0,
        'Aktif', // default internal DB, tidak ditampilkan di UI
        r.deskripsi,
        r.namaLayanan,
        r.picNama,
        r.picNama ? `PIC ${r.namaLayanan.slice(0, 60)}` : null,
        r.picKontak,
        r.picNama ? `admin.${hostSlug}@purwakartakab.go.id` : null,
      ];
    });

    await conn.query(
      `INSERT INTO subdomains
        (opd_id, domain_name, keterangan, is_main_domain, status, deskripsi, catatan, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES ?`,
      [subdomainRows]
    );

    // 5. Insert 101 Data Resmi ke Katalog Aplikasi (Halaman 2) — konsisten 100% dengan data pendataan 2026
    console.log(`5. Memasukkan ${REAL_SUBDOMAIN_RECORDS.length} data resmi katalog aplikasi (Halaman 2)...`);
    const katalogRows = REAL_SUBDOMAIN_RECORDS.map((r, idx) => {
      const opdId = opdIdByCode.get(r.opdCode);
      const opd = opdInfoByCode.get(r.opdCode);
      const ip = SERVER_IPS[idx % SERVER_IPS.length];
      const lokasi =
        ip === '163.53.193.214' || ip.startsWith('163.53.') || ip.startsWith('202.')
          ? 'Luar Diskominfo'
          : 'Diskominfo';
      const hostSlug = slugify(r.domain.split('.')[0]);
      return [
        opdId,
        opd.nama,
        r.domain,
        r.layanan,
        'Aktif', // default internal DB, tidak ditampilkan di UI
        ip,
        lokasi,
        r.deskripsi,
        r.namaLayanan,
        r.picNama,
        r.picNama ? `PIC ${r.namaLayanan.slice(0, 60)}` : null,
        r.picKontak,
        r.picNama ? `admin.${hostSlug}@purwakartakab.go.id` : null,
      ];
    });

    await conn.query(
      `INSERT INTO katalog_aplikasi
        (opd_id, nama_aplikasi, url, layanan, status, server_ip, lokasi_server, deskripsi, catatan, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES ?`,
      [katalogRows]
    );

    // 6. Insert Domain Desa.id (Halaman 3): 17 Kecamatan, 133 Desa — tanpa status aktif/mati di UI
    console.log('6. Memasukkan data domain desa_domains (Halaman 3)...');
    const desaRows = [];
    const seenDesaDomains = new Set();
    for (const group of KECAMATAN_DESA_SAMPLE) {
      for (const namaDesa of group.desa) {
        const slug = slugify(namaDesa);
        let domain = `${slug}.desa.id`;
        if (seenDesaDomains.has(domain)) {
          domain = `${slug}-${slugify(group.kecamatan)}.desa.id`;
        }
        seenDesaDomains.add(domain);

        desaRows.push([
          group.kecamatan,
          namaDesa.toUpperCase(),
          domain,
          'Aktif',
          'WEBSITE DESA',
          `Website resmi Pemerintah Desa ${namaDesa} Kecamatan ${group.kecamatan}`,
          null,
          'Operator SID & Website Desa',
          null,
          null,
        ]);
      }
    }

    await conn.query(
      `INSERT INTO desa_domains
        (kecamatan, nama_desa, domain_desa, status, keterangan, catatan, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES ?`,
      [desaRows]
    );

    // 7. Insert Default Admin User (nol hardcoded password di source code)
    console.log('7. Membuat akun administrator default terenkripsi (scrypt)...');
    const adminUsername = (process.env.ADMIN_INIT_USERNAME || 'admin_diskominfo').trim();
    const envAdminPassword = (process.env.ADMIN_INIT_PASSWORD || '').trim();
    const adminPassword = envAdminPassword || generateRandomStrongPassword();
    const passwordHash = await hashPassword(adminPassword);
    await conn.execute(
      `INSERT INTO admin_users (username, nama_lengkap, password_hash, role)
       VALUES (?, ?, ?, 'superadmin')`,
      [adminUsername, 'Administrator Diskominfo Purwakarta', passwordHash]
    );
    if (!envAdminPassword) {
      console.warn(`[Seed] Password acak satu kali untuk '${adminUsername}': ${adminPassword} (segera ubah di panel admin).`);
    }

    const [[subStat]] = await conn.query(`
      SELECT
        COUNT(DISTINCT opd_id) AS total_opd,
        COUNT(*) AS total_rows,
        COUNT(DISTINCT domain_name) AS total_distinct_domain,
        SUM(CASE WHEN keterangan = 'WEBSITE' THEN 1 ELSE 0 END) AS total_website,
        SUM(CASE WHEN keterangan = 'APLIKASI' THEN 1 ELSE 0 END) AS total_aplikasi
      FROM subdomains
    `);
    const [[katStat]] = await conn.query(`
      SELECT
        COUNT(DISTINCT nama_aplikasi) AS total_instansi,
        COUNT(*) AS total_url,
        SUM(CASE WHEN layanan = 'Layanan Publik' THEN 1 ELSE 0 END) AS total_publik,
        SUM(CASE WHEN layanan = 'Layanan Administrasi' THEN 1 ELSE 0 END) AS total_administrasi,
        COUNT(DISTINCT CASE WHEN server_ip <> '-' AND server_ip <> '' THEN server_ip END) AS total_server
      FROM katalog_aplikasi
    `);
    const [[desaStat]] = await conn.query(`
      SELECT
        COUNT(DISTINCT kecamatan) AS total_kecamatan,
        COUNT(*) AS total_desa
      FROM desa_domains
    `);

    console.log('\n=== SEED DATA ASLI 2026 BERHASIL ===');
    console.log('Subdomain (Page 1):', subStat);
    console.log('Katalog   (Page 2):', katStat);
    console.log('Desa.id   (Page 3):', desaStat);
  } finally {
    await conn.end();
  }
}

seed().catch((err) => {
  console.error('Gagal menjalankan seed:', err);
  process.exit(1);
});
