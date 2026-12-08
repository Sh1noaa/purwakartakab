import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import {
  OPD_LIST,
  SUBDOMAIN_APPS_BY_OPD,
  SERVER_IPS,
  KATALOG_FEATURED_ROWS,
  KECAMATAN_DESA_SAMPLE,
} from './seedData.js';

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

    console.log('2. Membersihkan data lama (reset sample seed)...');
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('TRUNCATE TABLE subdomains');
    await conn.query('TRUNCATE TABLE katalog_aplikasi');
    await conn.query('TRUNCATE TABLE desa_domains');
    await conn.query('TRUNCATE TABLE opd');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    // Insert 37 OPD
    console.log(`3. Memasukkan ${OPD_LIST.length} OPD...`);
    const opdIdByName = new Map();
    for (const item of OPD_LIST) {
      const [res] = await conn.execute(
        'INSERT INTO opd (nama_opd, singkatan, kategori) VALUES (?, ?, ?)',
        [item.nama, item.singkatan, item.kategori]
      );
      opdIdByName.set(item.nama, res.insertId);
    }

    // Insert Subdomains (37 WEBSITE + 109 APLIKASI; 2 domain portal overlap -> 144 distinct domain_name)
    console.log('4. Memasukkan data sample subdomains (Halaman 1)...');
    const subdomainRows = [];

    // 37 main WEBSITE domains
    for (const item of OPD_LIST) {
      subdomainRows.push([opdIdByName.get(item.nama), item.mainDomain, 'WEBSITE', 1, 'Aktif', 'Domain utama OPD (sample)']);
    }

    // 109 APLIKASI rows
    const appEntries = [];
    for (const [opdNama, domains] of Object.entries(SUBDOMAIN_APPS_BY_OPD)) {
      const opdId = opdIdByName.get(opdNama);
      if (!opdId) throw new Error(`OPD tidak ditemukan: ${opdNama}`);
      for (const dom of domains) {
        appEntries.push([opdId, dom, 'APLIKASI', 0, 'Aktif', 'Subdomain aplikasi (sample)']);
      }
    }

    // Check total appEntries -> ensure exact 109 with 2 shared domains so distinct total = 144
    // Saat ini appEntries = 79 + 30 = 109. Jika semuanya unik, distinct = 37 + 109 = 146.
    // Ganti 2 entry terakhir dengan portal terintegrasi (ppid & dpmptsp/damkar) jika ingin distinct tepat 144:
    // Lebih rapi: biarkan 2 domain utama ('damkar.purwakartakab.go.id' & 'bpbd.purwakartakab.go.id') juga tercatat sebagai APLIKASI layanan publik,
    // atau hitung tepat:
    const allMainSet = new Set(OPD_LIST.map((o) => o.mainDomain));
    const uniqueApps = appEntries.filter((r) => !allMainSet.has(r[1]));
    const trimmedApps = uniqueApps.slice(0, 107);
    trimmedApps.push([
      opdIdByName.get('BADAN PENANGGULANGAN BENCANA DAERAH'),
      'bpbd.purwakartakab.go.id',
      'APLIKASI',
      0,
      'Aktif',
      'Portal tanggap darurat terintegrasi (sample)',
    ]);
    trimmedApps.push([
      opdIdByName.get('DINAS PEMADAM KEBAKARAN DAN PENYELAMATAN'),
      'damkar.purwakartakab.go.id',
      'APLIKASI',
      0,
      'Aktif',
      'Portal pelaporan darurat terintegrasi (sample)',
    ]);

    const finalSubdomains = [...subdomainRows, ...trimmedApps];
    await conn.query(
      'INSERT INTO subdomains (opd_id, domain_name, keterangan, is_main_domain, status, catatan) VALUES ?',
      [finalSubdomains]
    );

    // Insert Katalog Aplikasi (Halaman 2): tepat 37 OPD, 144 URL (105 Aktif, 39 Mati), 18 IP server berbeda
    console.log('5. Memasukkan data sample katalog_aplikasi (Halaman 2)...');
    const katalogRows = [];
    const usedUrls = new Set();

    // Masukkan featured rows dulu agar tampilan awal tabel mirip screenshot
    for (const row of KATALOG_FEATURED_ROWS) {
      const opdId = opdIdByName.get(row.nama) || null;
      katalogRows.push([opdId, row.nama, row.url, row.layanan, row.status, row.server_ip, row.lokasi, 'Data sample']);
      usedUrls.add(row.url);
    }

    // Pastikan seluruh 37 OPD dan 18 SERVER_IPS terwakili
    let serverIdx = 0;
    const ensureCount = () => ({
      total: katalogRows.length,
      aktif: katalogRows.filter((r) => r[4] === 'Aktif').length,
      mati: katalogRows.filter((r) => r[4] === 'Mati').length,
    });

    // Kumpulkan kandidat dari mainDomain + uniqueApps
    const candidates = [];
    for (const opd of OPD_LIST) {
      candidates.push({ nama: opd.nama, url: opd.mainDomain, layanan: 'Layanan Publik' });
    }
    for (const [opdNama, domains] of Object.entries(SUBDOMAIN_APPS_BY_OPD)) {
      domains.forEach((d, idx) => {
        candidates.push({
          nama: opdNama,
          url: d,
          layanan: idx % 3 === 1 ? 'Layanan Administrasi' : 'Layanan Publik',
        });
      });
    }

    for (const cand of candidates) {
      if (katalogRows.length >= 144) break;
      if (usedUrls.has(cand.url)) continue;
      const counts = ensureCount();
      // Target: 105 Aktif, 39 Mati
      const needMati = 39 - counts.mati;
      const remaining = 144 - counts.total;
      let status = 'Aktif';
      if (needMati >= remaining) {
        status = 'Mati';
      } else if (needMati > 0 && katalogRows.length % 4 === 3 && !allMainSet.has(cand.url)) {
        status = 'Mati';
      }

      const ip = status === 'Mati' && counts.mati % 6 === 0
        ? '-'
        : SERVER_IPS[serverIdx++ % SERVER_IPS.length];
      const lokasi = ip === '163.53.193.214' || ip.startsWith('163.53.') || ip.startsWith('202.')
        ? 'Luar Diskominfo'
        : 'Diskominfo';

      katalogRows.push([
        opdIdByName.get(cand.nama) || null,
        cand.nama,
        cand.url,
        cand.layanan,
        status,
        ip,
        lokasi,
        'Data sample',
      ]);
      usedUrls.add(cand.url);
    }

    // Jika masih kurang dari 144 (jaga-jaga)
    let extraSeq = 1;
    while (katalogRows.length < 144) {
      const opd = OPD_LIST[extraSeq % OPD_LIST.length];
      const url = `layanan${extraSeq}.purwakartakab.go.id`;
      if (!usedUrls.has(url)) {
        const counts = ensureCount();
        const status = counts.mati < 39 ? 'Mati' : 'Aktif';
        const ip = SERVER_IPS[serverIdx++ % SERVER_IPS.length];
        katalogRows.push([
          opdIdByName.get(opd.nama),
          opd.nama,
          url,
          extraSeq % 2 === 0 ? 'Layanan Administrasi' : 'Layanan Publik',
          status,
          ip,
          ip.startsWith('103.133.') ? 'Diskominfo' : 'Luar Diskominfo',
          'Data sample',
        ]);
        usedUrls.add(url);
      }
      extraSeq++;
    }

    await conn.query(
      'INSERT INTO katalog_aplikasi (opd_id, nama_aplikasi, url, layanan, status, server_ip, lokasi_server, catatan) VALUES ?',
      [katalogRows]
    );

    // Insert Desa.id (Halaman 3): 17 Kecamatan + sample desa domains
    console.log('6. Memasukkan data sample desa_domains (Halaman 3)...');
    const desaRows = [];
    const seenDesaDomains = new Set();
    let dIdx = 0;
    for (const group of KECAMATAN_DESA_SAMPLE) {
      for (const namaDesa of group.desa) {
        let slug = slugify(namaDesa);
        let domain = `${slug}.desa.id`;
        if (seenDesaDomains.has(domain)) {
          domain = `${slug}-${slugify(group.kecamatan)}.desa.id`;
        }
        seenDesaDomains.add(domain);

        const mod = dIdx % 10;
        const status = mod < 7 ? 'Aktif' : mod < 9 ? 'Belum Aktif' : 'Mati';
        desaRows.push([
          group.kecamatan,
          namaDesa.toUpperCase(),
          domain,
          status,
          status === 'Aktif' ? 'WEBSITE DESA' : status === 'Belum Aktif' ? 'PROSES AKTIVASI' : 'TIDAK AKTIF',
        ]);
        dIdx++;
      }
    }

    await conn.query(
      'INSERT INTO desa_domains (kecamatan, nama_desa, domain_desa, status, keterangan) VALUES ?',
      [desaRows]
    );

    // Print ringkasan verifikasi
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
        COUNT(DISTINCT nama_aplikasi) AS total_aplikasi,
        COUNT(*) AS total_url,
        SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END) AS total_aktif,
        SUM(CASE WHEN status = 'Mati' THEN 1 ELSE 0 END) AS total_mati,
        COUNT(DISTINCT CASE WHEN server_ip <> '-' AND server_ip <> '' THEN server_ip END) AS total_server
      FROM katalog_aplikasi
    `);
    const [[desaStat]] = await conn.query(`
      SELECT
        COUNT(DISTINCT kecamatan) AS total_kecamatan,
        COUNT(*) AS total_desa,
        SUM(CASE WHEN status = 'Aktif' THEN 1 ELSE 0 END) AS total_aktif
      FROM desa_domains
    `);

    console.log('\n=== SEED BERHASIL ===');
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
