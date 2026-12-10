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
import { hashPassword } from '../utils/authCrypto.js';
import {
  generateDummyOpdPic,
  generateDummySubdomainPic,
  generateDummyDesaPic,
} from '../utils/picDummy.js';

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
    await conn.query('DROP TABLE IF EXISTS subdomains');
    await conn.query('DROP TABLE IF EXISTS katalog_aplikasi');
    await conn.query('DROP TABLE IF EXISTS desa_domains');
    await conn.query('DROP TABLE IF EXISTS opd');
    await conn.query('DROP TABLE IF EXISTS admin_sessions');
    await conn.query('DROP TABLE IF EXISTS admin_audit_logs');
    await conn.query('DROP TABLE IF EXISTS admin_users');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    // Recreate all tables cleanly with updated schema
    await conn.query(schemaSql);
    await conn.changeUser({ database: DB_NAME });

    // Insert 37 OPD + Dummy PIC
    console.log(`3. Memasukkan ${OPD_LIST.length} OPD beserta data PIC dummy...`);
    const opdIdByName = new Map();
    const opdPicByName = new Map();
    for (let i = 0; i < OPD_LIST.length; i++) {
      const item = OPD_LIST[i];
      const pic = generateDummyOpdPic(item.nama, item.singkatan, i);
      const [res] = await conn.execute(
        `INSERT INTO opd (nama_opd, singkatan, kategori, alamat_kantor, pic_nama, pic_jabatan, pic_kontak, pic_email)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.nama,
          item.singkatan,
          item.kategori,
          pic.alamat_kantor,
          pic.pic_nama,
          pic.pic_jabatan,
          pic.pic_kontak,
          pic.pic_email,
        ]
      );
      opdIdByName.set(item.nama, res.insertId);
      opdPicByName.set(item.nama, pic);
    }

    // Insert Subdomains (37 WEBSITE + 109 APLIKASI; 2 domain portal overlap -> 144 distinct domain_name)
    console.log('4. Memasukkan data sample subdomains & PIC (Halaman 1)...');
    const subdomainRows = [];

    // 37 main WEBSITE domains
    for (const item of OPD_LIST) {
      const pic = opdPicByName.get(item.nama);
      subdomainRows.push([
        opdIdByName.get(item.nama),
        item.mainDomain,
        'WEBSITE',
        1,
        'Aktif',
        `Portal website profil resmi ${item.nama} Kabupaten Purwakarta yang menyajikan informasi publik, berita, dan layanan instansi.`,
        'Domain utama resmi OPD',
        pic.pic_nama,
        pic.pic_jabatan,
        pic.pic_kontak,
        pic.pic_email,
      ]);
    }

    // 109 APLIKASI rows
    const appEntries = [];
    for (const [opdNama, domains] of Object.entries(SUBDOMAIN_APPS_BY_OPD)) {
      const opdId = opdIdByName.get(opdNama);
      if (!opdId) throw new Error(`OPD tidak ditemukan: ${opdNama}`);
      domains.forEach((dom, idx) => {
        // Sebagian aplikasi punya PIC teknis sendiri, sebagian mewarisi PIC OPD (null -> fallback ke OPD/dummy)
        const subPic = idx % 2 === 0 ? generateDummySubdomainPic(dom, opdNama) : null;
        appEntries.push([
          opdId,
          dom,
          'APLIKASI',
          0,
          'Aktif',
          `Layanan digital dan sistem informasi ${dom.split('.')[0].toUpperCase()} yang dikelola oleh ${opdNama} Kabupaten Purwakarta.`,
          'Subdomain aplikasi resmi',
          subPic?.pic_nama || null,
          subPic?.pic_jabatan || null,
          subPic?.pic_kontak || null,
          subPic?.pic_email || null,
        ]);
      });
    }

    const allMainSet = new Set(OPD_LIST.map((o) => o.mainDomain));
    const uniqueApps = appEntries.filter((r) => !allMainSet.has(r[1]));
    const trimmedApps = uniqueApps.slice(0, 107);

    const bpbdPic = generateDummySubdomainPic('bpbd.purwakartakab.go.id', 'BPBD');
    trimmedApps.push([
      opdIdByName.get('BADAN PENANGGULANGAN BENCANA DAERAH'),
      'bpbd.purwakartakab.go.id',
      'APLIKASI',
      0,
      'Aktif',
      'Portal sistem pelaporan cepat dan koordinasi tanggap darurat kebencanaan Kabupaten Purwakarta.',
      'Portal tanggap darurat terintegrasi',
      bpbdPic.pic_nama,
      bpbdPic.pic_jabatan,
      bpbdPic.pic_kontak,
      bpbdPic.pic_email,
    ]);

    const damkarPic = generateDummySubdomainPic('damkar.purwakartakab.go.id', 'DAMKAR');
    trimmedApps.push([
      opdIdByName.get('DINAS PEMADAM KEBAKARAN DAN PENYELAMATAN'),
      'damkar.purwakartakab.go.id',
      'APLIKASI',
      0,
      'Aktif',
      'Portal pelaporan cepat darurat kebakaran dan penyelamatan masyarakat Kabupaten Purwakarta.',
      'Portal pelaporan darurat terintegrasi',
      damkarPic.pic_nama,
      damkarPic.pic_jabatan,
      damkarPic.pic_kontak,
      damkarPic.pic_email,
    ]);

    const finalSubdomains = [...subdomainRows, ...trimmedApps];
    await conn.query(
      `INSERT INTO subdomains
        (opd_id, domain_name, keterangan, is_main_domain, status, deskripsi, catatan, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES ?`,
      [finalSubdomains]
    );

    // Insert Katalog Aplikasi (Halaman 2): tepat 37 OPD, 144 URL (105 Aktif, 39 Mati), 18 IP server berbeda
    console.log('5. Memasukkan data sample katalog_aplikasi & PIC (Halaman 2)...');
    const katalogRows = [];
    const usedUrls = new Set();

    for (const row of KATALOG_FEATURED_ROWS) {
      const opdId = opdIdByName.get(row.nama) || null;
      const pic = generateDummySubdomainPic(row.url, row.nama);
      katalogRows.push([
        opdId,
        row.nama,
        row.url,
        row.layanan,
        row.status,
        row.server_ip,
        row.lokasi,
        `Sistem ${row.layanan.toLowerCase()} pada ${row.url} yang dikelola ${row.nama} (${row.lokasi}).`,
        'Data katalog terverifikasi',
        pic.pic_nama,
        pic.pic_jabatan,
        pic.pic_kontak,
        pic.pic_email,
      ]);
      usedUrls.add(row.url);
    }

    let serverIdx = 0;
    const ensureCount = () => ({
      total: katalogRows.length,
      aktif: katalogRows.filter((r) => r[4] === 'Aktif').length,
      mati: katalogRows.filter((r) => r[4] === 'Mati').length,
    });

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
      const needMati = 39 - counts.mati;
      const remaining = 144 - counts.total;
      let status = 'Aktif';
      if (needMati >= remaining) {
        status = 'Mati';
      } else if (needMati > 0 && katalogRows.length % 4 === 3 && !allMainSet.has(cand.url)) {
        status = 'Mati';
      }

      const ip =
        status === 'Mati' && counts.mati % 6 === 0
          ? '-'
          : SERVER_IPS[serverIdx++ % SERVER_IPS.length];
      const lokasi =
        ip === '163.53.193.214' || ip.startsWith('163.53.') || ip.startsWith('202.')
          ? 'Luar Diskominfo'
          : 'Diskominfo';

      const pic = katalogRows.length % 2 === 0 ? generateDummySubdomainPic(cand.url, cand.nama) : null;
      katalogRows.push([
        opdIdByName.get(cand.nama) || null,
        cand.nama,
        cand.url,
        cand.layanan,
        status,
        ip,
        lokasi,
        `Aplikasi ${cand.layanan.toLowerCase()} milik ${cand.nama} yang berjalan pada infrastruktur ${lokasi}.`,
        status === 'Mati' ? 'Perlu pengecekan akses server / DNS' : 'Berjalan normal',
        pic?.pic_nama || null,
        pic?.pic_jabatan || null,
        pic?.pic_kontak || null,
        pic?.pic_email || null,
      ]);
      usedUrls.add(cand.url);
    }

    let extraSeq = 1;
    while (katalogRows.length < 144) {
      const opd = OPD_LIST[extraSeq % OPD_LIST.length];
      const url = `layanan${extraSeq}.purwakartakab.go.id`;
      if (!usedUrls.has(url)) {
        const counts = ensureCount();
        const status = counts.mati < 39 ? 'Mati' : 'Aktif';
        const ip = SERVER_IPS[serverIdx++ % SERVER_IPS.length];
        const lokasi = ip.startsWith('103.133.') ? 'Diskominfo' : 'Luar Diskominfo';
        const pic = generateDummySubdomainPic(url, opd.nama);
        katalogRows.push([
          opdIdByName.get(opd.nama),
          opd.nama,
          url,
          extraSeq % 2 === 0 ? 'Layanan Administrasi' : 'Layanan Publik',
          status,
          ip,
          lokasi,
          `Aplikasi pendukung milik ${opd.nama}.`,
          'Data katalog',
          pic.pic_nama,
          pic.pic_jabatan,
          pic.pic_kontak,
          pic.pic_email,
        ]);
        usedUrls.add(url);
      }
      extraSeq++;
    }

    await conn.query(
      `INSERT INTO katalog_aplikasi
        (opd_id, nama_aplikasi, url, layanan, status, server_ip, lokasi_server, deskripsi, catatan, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES ?`,
      [katalogRows]
    );

    // Insert Desa.id (Halaman 3): 17 Kecamatan + sample desa domains + PIC
    console.log('6. Memasukkan data sample desa_domains & PIC (Halaman 3)...');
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
        const pic = generateDummyDesaPic(namaDesa, group.kecamatan);
        desaRows.push([
          group.kecamatan,
          namaDesa.toUpperCase(),
          domain,
          status,
          status === 'Aktif' ? 'WEBSITE DESA' : status === 'Belum Aktif' ? 'PROSES AKTIVASI' : 'TIDAK AKTIF',
          status === 'Aktif'
            ? 'Website desa aktif dan terhubung dengan SID'
            : status === 'Belum Aktif'
            ? 'Menunggu verifikasi berkas domain desa.id'
            : 'Domain tidak aktif / perlu perpanjangan hosting',
          pic.pic_nama,
          pic.pic_jabatan,
          pic.pic_kontak,
          pic.pic_email,
        ]);
        dIdx++;
      }
    }

    await conn.query(
      `INSERT INTO desa_domains
        (kecamatan, nama_desa, domain_desa, status, keterangan, catatan, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES ?`,
      [desaRows]
    );

    // 7. Insert Default Admin User
    console.log('7. Membuat akun administrator default terenkripsi (scrypt)...');
    const adminUsername = (process.env.ADMIN_INIT_USERNAME || 'admin_diskominfo').trim();
    const adminPassword = process.env.ADMIN_INIT_PASSWORD || 'Pwk@Diskominfo2026!';
    const passwordHash = await hashPassword(adminPassword);
    await conn.execute(
      `INSERT INTO admin_users (username, nama_lengkap, password_hash, role)
       VALUES (?, ?, ?, 'superadmin')`,
      [adminUsername, 'Administrator Diskominfo Purwakarta', passwordHash]
    );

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
    console.log(`Admin default siap: username="${adminUsername}"`);
  } finally {
    await conn.end();
  }
}

seed().catch((err) => {
  console.error('Gagal menjalankan seed:', err);
  process.exit(1);
});
