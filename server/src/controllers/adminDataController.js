import pool from '../config/db.js';
import { getClientIp, writeAuditLog, escapeLike } from '../middleware/adminSecurity.js';

const OPD_CATEGORIES = new Set([
  'SEKRETARIAT',
  'INSPEKTORAT',
  'DINAS',
  'BADAN',
  'SATPOL_PP',
  'KECAMATAN',
  'RSUD',
  'LAINNYA',
]);

const SUBDOMAIN_TYPES = new Set(['WEBSITE', 'APLIKASI']);
const STATUS_2 = new Set(['Aktif', 'Mati']);
const STATUS_DESA = new Set(['Aktif', 'Belum Aktif', 'Mati']);
const LAYANAN_TYPES = new Set(['Layanan Publik', 'Layanan Administrasi']);

function cleanStr(val, maxLen = 255) {
  if (val === undefined || val === null) return null;
  const s = String(val)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim();
  if (!s) return null;
  return s.slice(0, maxLen);
}

function cleanEmail(val) {
  const s = cleanStr(val, 150);
  if (!s) return { ok: true, value: null };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) {
    return { ok: false, message: 'Format email PIC tidak valid.' };
  }
  return { ok: true, value: s.toLowerCase() };
}

function cleanPhone(val) {
  const s = cleanStr(val, 60);
  if (!s) return { ok: true, value: null };
  if (!/^[0-9+\-\s()]{5,30}$/.test(s)) {
    return { ok: false, message: 'Format nomor kontak PIC tidak valid.' };
  }
  return { ok: true, value: s };
}

function cleanServerIp(val) {
  const s = cleanStr(val, 64);
  if (!s || s === '-') return { ok: true, value: '-' };
  const ipv4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
  if (!ipv4.test(s)) {
    return { ok: false, message: 'Format alamat IP server harus IPv4 yang valid (atau "-" jika belum ada).' };
  }
  return { ok: true, value: s };
}

function validatePicFields(body) {
  const email = cleanEmail(body?.picEmail);
  if (!email.ok) return { ok: false, message: email.message };
  const phone = cleanPhone(body?.picKontak);
  if (!phone.ok) return { ok: false, message: phone.message };
  return {
    ok: true,
    picNama: cleanStr(body?.picNama, 120),
    picJabatan: cleanStr(body?.picJabatan, 120),
    picKontak: phone.value,
    picEmail: email.value,
  };
}

function cleanDomain(val) {
  const s = String(val || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  if (!s || s.length > 255 || !/^[a-zA-Z0-9.-]+(\/[^\s"'<>]*)?$/.test(s)) {
    return null;
  }
  return s.toLowerCase();
}

function parsePositiveId(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// =========================================================
// 1. MASTER OPD (DINAS / INSTANSI)
// =========================================================
export async function adminListOpd(req, res, next) {
  try {
    const search = cleanStr(req.query.search, 120);
    const params = [];
    let whereSql = '';
    if (search) {
      whereSql = 'WHERE o.nama_opd LIKE ? OR o.singkatan LIKE ? OR o.pic_nama LIKE ?';
      const like = `%${escapeLike(search)}%`;
      params.push(like, like, like);
    }

    const [rows] = await pool.query(
      `SELECT
        o.id,
        o.nama_opd AS namaOpd,
        o.singkatan,
        o.kategori,
        o.alamat_kantor AS alamatKantor,
        o.pic_nama AS picNama,
        o.pic_jabatan AS picJabatan,
        o.pic_kontak AS picKontak,
        o.pic_email AS picEmail,
        COUNT(s.id) AS totalSubdomain,
        o.updated_at AS updatedAt
       FROM opd o
       LEFT JOIN subdomains s ON s.opd_id = o.id
       ${whereSql}
       GROUP BY o.id
       ORDER BY o.nama_opd ASC`,
      params
    );

    res.json({ ok: true, rows });
  } catch (err) {
    next(err);
  }
}

export async function adminCreateOpd(req, res, next) {
  try {
    const namaOpd = cleanStr(req.body?.namaOpd, 200);
    const singkatan = cleanStr(req.body?.singkatan, 60);
    const kategori = OPD_CATEGORIES.has(req.body?.kategori) ? req.body.kategori : 'DINAS';
    const alamatKantor = cleanStr(req.body?.alamatKantor, 255);
    const pic = validatePicFields(req.body);
    if (!pic.ok) return res.status(400).json({ ok: false, message: pic.message });
    const { picNama, picJabatan, picKontak, picEmail } = pic;

    if (!namaOpd) {
      return res.status(400).json({ ok: false, message: 'Nama Dinas/OPD wajib diisi.' });
    }

    const [result] = await pool.execute(
      `INSERT INTO opd (nama_opd, singkatan, kategori, alamat_kantor, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [namaOpd.toUpperCase(), singkatan ? singkatan.toUpperCase() : null, kategori, alamatKantor, picNama, picJabatan, picKontak, picEmail]
    );

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'CREATE_OPD',
      entity: 'opd',
      entityId: result.insertId,
      detail: `Menambah OPD: ${namaOpd.toUpperCase()}`,
      ip: getClientIp(req),
    });

    res.status(201).json({ ok: true, id: result.insertId, message: 'Dinas/OPD berhasil ditambahkan.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Nama Dinas/OPD sudah terdaftar.' });
    }
    next(err);
  }
}

export async function adminUpdateOpd(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID OPD tidak valid.' });

    const namaOpd = cleanStr(req.body?.namaOpd, 200);
    const singkatan = cleanStr(req.body?.singkatan, 60);
    const kategori = OPD_CATEGORIES.has(req.body?.kategori) ? req.body.kategori : 'DINAS';
    const alamatKantor = cleanStr(req.body?.alamatKantor, 255);
    const pic = validatePicFields(req.body);
    if (!pic.ok) return res.status(400).json({ ok: false, message: pic.message });
    const { picNama, picJabatan, picKontak, picEmail } = pic;

    if (!namaOpd) {
      return res.status(400).json({ ok: false, message: 'Nama Dinas/OPD wajib diisi.' });
    }

    const [[existing]] = await pool.query('SELECT nama_opd FROM opd WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ ok: false, message: 'OPD tidak ditemukan.' });

    const upperName = namaOpd.toUpperCase();
    await pool.execute(
      `UPDATE opd
       SET nama_opd = ?, singkatan = ?, kategori = ?, alamat_kantor = ?,
           pic_nama = ?, pic_jabatan = ?, pic_kontak = ?, pic_email = ?
       WHERE id = ?`,
      [upperName, singkatan ? singkatan.toUpperCase() : null, kategori, alamatKantor, picNama, picJabatan, picKontak, picEmail, id]
    );

    // Sinkronkan nama_aplikasi di katalog_aplikasi yang terhubung ke opd_id ini jika nama OPD berubah
    if (existing.nama_opd !== upperName) {
      await pool.execute('UPDATE katalog_aplikasi SET nama_aplikasi = ? WHERE opd_id = ?', [upperName, id]);
    }

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'UPDATE_OPD',
      entity: 'opd',
      entityId: id,
      detail: `Memperbarui OPD: ${upperName}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Data Dinas/OPD berhasil diperbarui.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Nama Dinas/OPD sudah digunakan instansi lain.' });
    }
    next(err);
  }
}

export async function adminDeleteOpd(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID OPD tidak valid.' });

    const [[existing]] = await pool.query('SELECT nama_opd FROM opd WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ ok: false, message: 'OPD tidak ditemukan.' });

    await pool.execute('DELETE FROM opd WHERE id = ?', [id]);

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'DELETE_OPD',
      entity: 'opd',
      entityId: id,
      detail: `Menghapus OPD: ${existing.nama_opd}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Dinas/OPD beserta subdomain terkait berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}

// =========================================================
// 2. DATA SUBDOMAIN (HALAMAN 1)
// =========================================================
export async function adminListSubdomains(req, res, next) {
  try {
    const search = cleanStr(req.query.search, 120);
    const opdId = parsePositiveId(req.query.opdId);
    const conditions = [];
    const params = [];

    if (opdId) {
      conditions.push('s.opd_id = ?');
      params.push(opdId);
    }
    if (search) {
      conditions.push('(s.domain_name LIKE ? OR o.nama_opd LIKE ? OR s.pic_nama LIKE ? OR o.pic_nama LIKE ?)');
      const like = `%${escapeLike(search)}%`;
      params.push(like, like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT
        s.id,
        s.opd_id AS opdId,
        o.nama_opd AS namaOpd,
        o.singkatan,
        s.domain_name AS domainName,
        s.keterangan,
        s.is_main_domain AS isMainDomain,
        s.status,
        s.deskripsi,
        s.catatan,
        s.pic_nama AS picNama,
        s.pic_jabatan AS picJabatan,
        s.pic_kontak AS picKontak,
        s.pic_email AS picEmail,
        o.pic_nama AS opdPicNama,
        s.updated_at AS updatedAt
       FROM subdomains s
       INNER JOIN opd o ON o.id = s.opd_id
       ${whereSql}
       ORDER BY s.id DESC`,
      params
    );

    res.json({ ok: true, rows });
  } catch (err) {
    next(err);
  }
}

export async function adminCreateSubdomain(req, res, next) {
  try {
    const opdId = parsePositiveId(req.body?.opdId);
    const domainName = cleanDomain(req.body?.domainName);
    const keterangan = SUBDOMAIN_TYPES.has(req.body?.keterangan) ? req.body.keterangan : 'APLIKASI';
    const isMainDomain = keterangan === 'WEBSITE' ? 1 : 0;
    const status = STATUS_2.has(req.body?.status) ? req.body.status : 'Aktif';
    const deskripsi = cleanStr(req.body?.deskripsi, 1000);
    const catatan = cleanStr(req.body?.catatan, 255);
    const pic = validatePicFields(req.body);
    if (!pic.ok) return res.status(400).json({ ok: false, message: pic.message });
    const { picNama, picJabatan, picKontak, picEmail } = pic;

    if (!opdId) return res.status(400).json({ ok: false, message: 'Dinas/OPD wajib dipilih.' });
    if (!domainName) return res.status(400).json({ ok: false, message: 'Format alamat domain/subdomain tidak valid.' });
    const [[opdExists]] = await pool.query('SELECT id FROM opd WHERE id = ? LIMIT 1', [opdId]);
    if (!opdExists) return res.status(400).json({ ok: false, message: 'Dinas/OPD yang dipilih tidak ditemukan.' });

    const [result] = await pool.execute(
      `INSERT INTO subdomains
        (opd_id, domain_name, keterangan, is_main_domain, status, deskripsi, catatan, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [opdId, domainName, keterangan, isMainDomain, status, deskripsi, catatan, picNama, picJabatan, picKontak, picEmail]
    );

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'CREATE_SUBDOMAIN',
      entity: 'subdomains',
      entityId: result.insertId,
      detail: `Menambah subdomain: ${domainName} (${keterangan})`,
      ip: getClientIp(req),
    });

    res.status(201).json({ ok: true, id: result.insertId, message: 'Subdomain berhasil ditambahkan.' });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateSubdomain(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID subdomain tidak valid.' });

    const opdId = parsePositiveId(req.body?.opdId);
    const domainName = cleanDomain(req.body?.domainName);
    const keterangan = SUBDOMAIN_TYPES.has(req.body?.keterangan) ? req.body.keterangan : 'APLIKASI';
    const isMainDomain = keterangan === 'WEBSITE' ? 1 : 0;
    const status = STATUS_2.has(req.body?.status) ? req.body.status : 'Aktif';
    const deskripsi = cleanStr(req.body?.deskripsi, 1000);
    const catatan = cleanStr(req.body?.catatan, 255);
    const pic = validatePicFields(req.body);
    if (!pic.ok) return res.status(400).json({ ok: false, message: pic.message });
    const { picNama, picJabatan, picKontak, picEmail } = pic;

    if (!opdId) return res.status(400).json({ ok: false, message: 'Dinas/OPD wajib dipilih.' });
    if (!domainName) return res.status(400).json({ ok: false, message: 'Format alamat domain/subdomain tidak valid.' });
    const [[opdExists]] = await pool.query('SELECT id FROM opd WHERE id = ? LIMIT 1', [opdId]);
    if (!opdExists) return res.status(400).json({ ok: false, message: 'Dinas/OPD yang dipilih tidak ditemukan.' });

    const [result] = await pool.execute(
      `UPDATE subdomains
       SET opd_id = ?, domain_name = ?, keterangan = ?, is_main_domain = ?, status = ?,
           deskripsi = ?, catatan = ?, pic_nama = ?, pic_jabatan = ?, pic_kontak = ?, pic_email = ?
       WHERE id = ?`,
      [opdId, domainName, keterangan, isMainDomain, status, deskripsi, catatan, picNama, picJabatan, picKontak, picEmail, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: 'Subdomain tidak ditemukan.' });
    }

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'UPDATE_SUBDOMAIN',
      entity: 'subdomains',
      entityId: id,
      detail: `Memperbarui subdomain: ${domainName}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Data subdomain berhasil diperbarui.' });
  } catch (err) {
    next(err);
  }
}

export async function adminDeleteSubdomain(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID subdomain tidak valid.' });

    const [[existing]] = await pool.query('SELECT domain_name FROM subdomains WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ ok: false, message: 'Subdomain tidak ditemukan.' });

    await pool.execute('DELETE FROM subdomains WHERE id = ?', [id]);

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'DELETE_SUBDOMAIN',
      entity: 'subdomains',
      entityId: id,
      detail: `Menghapus subdomain: ${existing.domain_name}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Subdomain berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}

// =========================================================
// 3. KATALOG APLIKASI (HALAMAN 2)
// =========================================================
export async function adminListKatalog(req, res, next) {
  try {
    const search = cleanStr(req.query.search, 120);
    const params = [];
    let whereSql = '';
    if (search) {
      whereSql = 'WHERE k.nama_aplikasi LIKE ? OR k.url LIKE ? OR k.server_ip LIKE ? OR k.pic_nama LIKE ?';
      const like = `%${escapeLike(search)}%`;
      params.push(like, like, like, like);
    }

    const [rows] = await pool.query(
      `SELECT
        k.id,
        k.opd_id AS opdId,
        k.nama_aplikasi AS namaAplikasi,
        k.url,
        k.layanan,
        k.status,
        k.server_ip AS serverIp,
        k.lokasi_server AS lokasiServer,
        k.deskripsi,
        k.catatan,
        k.pic_nama AS picNama,
        k.pic_jabatan AS picJabatan,
        k.pic_kontak AS picKontak,
        k.pic_email AS picEmail,
        k.updated_at AS updatedAt
       FROM katalog_aplikasi k
       ${whereSql}
       ORDER BY k.id DESC`,
      params
    );

    res.json({ ok: true, rows });
  } catch (err) {
    next(err);
  }
}

export async function adminCreateKatalog(req, res, next) {
  try {
    const opdId = parsePositiveId(req.body?.opdId);
    let namaAplikasi = cleanStr(req.body?.namaAplikasi, 200);
    if (!namaAplikasi && opdId) {
      const [[opd]] = await pool.query('SELECT nama_opd FROM opd WHERE id = ?', [opdId]);
      if (opd) namaAplikasi = opd.nama_opd;
    }

    const url = cleanDomain(req.body?.url);
    const layanan = LAYANAN_TYPES.has(req.body?.layanan) ? req.body.layanan : 'Layanan Publik';
    const status = STATUS_2.has(req.body?.status) ? req.body.status : 'Aktif';
    const ipCheck = cleanServerIp(req.body?.serverIp);
    if (!ipCheck.ok) return res.status(400).json({ ok: false, message: ipCheck.message });
    const serverIp = ipCheck.value;
    const lokasiServer = cleanStr(req.body?.lokasiServer, 100) || 'Diskominfo';
    const deskripsi = cleanStr(req.body?.deskripsi, 1000);
    const catatan = cleanStr(req.body?.catatan, 255);
    const pic = validatePicFields(req.body);
    if (!pic.ok) return res.status(400).json({ ok: false, message: pic.message });
    const { picNama, picJabatan, picKontak, picEmail } = pic;

    if (!namaAplikasi) return res.status(400).json({ ok: false, message: 'Nama instansi pengelola wajib diisi.' });
    if (!url) return res.status(400).json({ ok: false, message: 'Format alamat URL aplikasi tidak valid.' });

    const [result] = await pool.execute(
      `INSERT INTO katalog_aplikasi
        (opd_id, nama_aplikasi, url, layanan, status, server_ip, lokasi_server, deskripsi, catatan, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [opdId, namaAplikasi.toUpperCase(), url, layanan, status, serverIp, lokasiServer, deskripsi, catatan, picNama, picJabatan, picKontak, picEmail]
    );

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'CREATE_KATALOG',
      entity: 'katalog_aplikasi',
      entityId: result.insertId,
      detail: `Menambah aplikasi katalog: ${url}`,
      ip: getClientIp(req),
    });

    res.status(201).json({ ok: true, id: result.insertId, message: 'Katalog aplikasi berhasil ditambahkan.' });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateKatalog(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID katalog tidak valid.' });

    const opdId = parsePositiveId(req.body?.opdId);
    let namaAplikasi = cleanStr(req.body?.namaAplikasi, 200);
    if (!namaAplikasi && opdId) {
      const [[opd]] = await pool.query('SELECT nama_opd FROM opd WHERE id = ?', [opdId]);
      if (opd) namaAplikasi = opd.nama_opd;
    }

    const url = cleanDomain(req.body?.url);
    const layanan = LAYANAN_TYPES.has(req.body?.layanan) ? req.body.layanan : 'Layanan Publik';
    const status = STATUS_2.has(req.body?.status) ? req.body.status : 'Aktif';
    const ipCheck = cleanServerIp(req.body?.serverIp);
    if (!ipCheck.ok) return res.status(400).json({ ok: false, message: ipCheck.message });
    const serverIp = ipCheck.value;
    const lokasiServer = cleanStr(req.body?.lokasiServer, 100) || 'Diskominfo';
    const deskripsi = cleanStr(req.body?.deskripsi, 1000);
    const catatan = cleanStr(req.body?.catatan, 255);
    const pic = validatePicFields(req.body);
    if (!pic.ok) return res.status(400).json({ ok: false, message: pic.message });
    const { picNama, picJabatan, picKontak, picEmail } = pic;

    if (!namaAplikasi) return res.status(400).json({ ok: false, message: 'Nama instansi pengelola wajib diisi.' });
    if (!url) return res.status(400).json({ ok: false, message: 'Format alamat URL aplikasi tidak valid.' });

    const [result] = await pool.execute(
      `UPDATE katalog_aplikasi
       SET opd_id = ?, nama_aplikasi = ?, url = ?, layanan = ?, status = ?,
           server_ip = ?, lokasi_server = ?, deskripsi = ?, catatan = ?,
           pic_nama = ?, pic_jabatan = ?, pic_kontak = ?, pic_email = ?
       WHERE id = ?`,
      [opdId, namaAplikasi.toUpperCase(), url, layanan, status, serverIp, lokasiServer, deskripsi, catatan, picNama, picJabatan, picKontak, picEmail, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: 'Data katalog tidak ditemukan.' });
    }

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'UPDATE_KATALOG',
      entity: 'katalog_aplikasi',
      entityId: id,
      detail: `Memperbarui aplikasi katalog: ${url}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Data katalog aplikasi berhasil diperbarui.' });
  } catch (err) {
    next(err);
  }
}

export async function adminDeleteKatalog(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID katalog tidak valid.' });

    const [[existing]] = await pool.query('SELECT url FROM katalog_aplikasi WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ ok: false, message: 'Data katalog tidak ditemukan.' });

    await pool.execute('DELETE FROM katalog_aplikasi WHERE id = ?', [id]);

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'DELETE_KATALOG',
      entity: 'katalog_aplikasi',
      entityId: id,
      detail: `Menghapus aplikasi katalog: ${existing.url}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Data katalog aplikasi berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}

// =========================================================
// 4. DOMAIN DESA.ID (HALAMAN 3)
// =========================================================
export async function adminListDesa(req, res, next) {
  try {
    const search = cleanStr(req.query.search, 120);
    const params = [];
    let whereSql = '';
    if (search) {
      whereSql = 'WHERE kecamatan LIKE ? OR nama_desa LIKE ? OR domain_desa LIKE ? OR pic_nama LIKE ?';
      const like = `%${escapeLike(search)}%`;
      params.push(like, like, like, like);
    }

    const [rows] = await pool.query(
      `SELECT
        id,
        kecamatan,
        nama_desa AS namaDesa,
        domain_desa AS domainDesa,
        status,
        keterangan,
        catatan,
        pic_nama AS picNama,
        pic_jabatan AS picJabatan,
        pic_kontak AS picKontak,
        pic_email AS picEmail,
        updated_at AS updatedAt
       FROM desa_domains
       ${whereSql}
       ORDER BY id DESC`,
      params
    );

    res.json({ ok: true, rows });
  } catch (err) {
    next(err);
  }
}

export async function adminCreateDesa(req, res, next) {
  try {
    const kecamatan = cleanStr(req.body?.kecamatan, 100);
    const namaDesa = cleanStr(req.body?.namaDesa, 120);
    const domainDesa = cleanDomain(req.body?.domainDesa);
    const status = STATUS_DESA.has(req.body?.status) ? req.body.status : 'Aktif';
    const keterangan = cleanStr(req.body?.keterangan, 100) || 'WEBSITE DESA';
    const catatan = cleanStr(req.body?.catatan, 255);
    const pic = validatePicFields(req.body);
    if (!pic.ok) return res.status(400).json({ ok: false, message: pic.message });
    const { picNama, picJabatan, picKontak, picEmail } = pic;

    if (!kecamatan || !namaDesa) {
      return res.status(400).json({ ok: false, message: 'Kecamatan dan nama desa wajib diisi.' });
    }
    if (!domainDesa) {
      return res.status(400).json({ ok: false, message: 'Format domain desa tidak valid.' });
    }

    const [result] = await pool.execute(
      `INSERT INTO desa_domains
        (kecamatan, nama_desa, domain_desa, status, keterangan, catatan, pic_nama, pic_jabatan, pic_kontak, pic_email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [kecamatan.toUpperCase(), namaDesa.toUpperCase(), domainDesa, status, keterangan.toUpperCase(), catatan, picNama, picJabatan, picKontak, picEmail]
    );

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'CREATE_DESA',
      entity: 'desa_domains',
      entityId: result.insertId,
      detail: `Menambah domain desa: ${domainDesa}`,
      ip: getClientIp(req),
    });

    res.status(201).json({ ok: true, id: result.insertId, message: 'Domain desa berhasil ditambahkan.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Domain desa sudah terdaftar.' });
    }
    next(err);
  }
}

export async function adminUpdateDesa(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID domain desa tidak valid.' });

    const kecamatan = cleanStr(req.body?.kecamatan, 100);
    const namaDesa = cleanStr(req.body?.namaDesa, 120);
    const domainDesa = cleanDomain(req.body?.domainDesa);
    const status = STATUS_DESA.has(req.body?.status) ? req.body.status : 'Aktif';
    const keterangan = cleanStr(req.body?.keterangan, 100) || 'WEBSITE DESA';
    const catatan = cleanStr(req.body?.catatan, 255);
    const pic = validatePicFields(req.body);
    if (!pic.ok) return res.status(400).json({ ok: false, message: pic.message });
    const { picNama, picJabatan, picKontak, picEmail } = pic;

    if (!kecamatan || !namaDesa) {
      return res.status(400).json({ ok: false, message: 'Kecamatan dan nama desa wajib diisi.' });
    }
    if (!domainDesa) {
      return res.status(400).json({ ok: false, message: 'Format domain desa tidak valid.' });
    }

    const [result] = await pool.execute(
      `UPDATE desa_domains
       SET kecamatan = ?, nama_desa = ?, domain_desa = ?, status = ?, keterangan = ?,
           catatan = ?, pic_nama = ?, pic_jabatan = ?, pic_kontak = ?, pic_email = ?
       WHERE id = ?`,
      [kecamatan.toUpperCase(), namaDesa.toUpperCase(), domainDesa, status, keterangan.toUpperCase(), catatan, picNama, picJabatan, picKontak, picEmail, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: 'Domain desa tidak ditemukan.' });
    }

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'UPDATE_DESA',
      entity: 'desa_domains',
      entityId: id,
      detail: `Memperbarui domain desa: ${domainDesa}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Data domain desa berhasil diperbarui.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Domain desa sudah digunakan desa lain.' });
    }
    next(err);
  }
}

export async function adminDeleteDesa(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID domain desa tidak valid.' });

    const [[existing]] = await pool.query('SELECT domain_desa FROM desa_domains WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ ok: false, message: 'Domain desa tidak ditemukan.' });

    await pool.execute('DELETE FROM desa_domains WHERE id = ?', [id]);

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'DELETE_DESA',
      entity: 'desa_domains',
      entityId: id,
      detail: `Menghapus domain desa: ${existing.domain_desa}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Domain desa berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}

// =========================================================
// 5. DATA MASTER INSTANSI & WILAYAH (OPD, Kecamatan, Kelurahan, Desa, Puskesmas)
// =========================================================
const MASTER_JENIS_VALID = new Set(['OPD', 'Kecamatan', 'Kelurahan', 'Desa', 'Puskesmas']);

export async function adminListMaster(req, res, next) {
  try {
    const search = cleanStr(req.query.search, 120);
    const jenis = cleanStr(req.query.jenis, 32);
    const conditions = [];
    const params = [];

    if (jenis && MASTER_JENIS_VALID.has(jenis)) {
      conditions.push('jenis = ?');
      params.push(jenis);
    }
    if (search) {
      conditions.push('(nama_instansi LIKE ? OR singkatan LIKE ? OR jenis LIKE ? OR sub_jenis LIKE ? OR domain LIKE ?)');
      const like = `%${escapeLike(search)}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT
        id,
        urutan,
        nama_instansi AS namaInstansi,
        singkatan,
        jenis,
        sub_jenis AS subJenis,
        domain
       FROM master_instansi
       ${whereSql}
       ORDER BY urutan ASC, id ASC
       LIMIT 500`,
      params
    );
    res.json({ ok: true, rows });
  } catch (err) {
    next(err);
  }
}

export async function adminCreateMaster(req, res, next) {
  try {
    const namaInstansi = cleanStr(req.body?.namaInstansi, 200);
    const singkatan = cleanStr(req.body?.singkatan, 60) || null;
    const rawJenis = cleanStr(req.body?.jenis, 32);
    const jenis = MASTER_JENIS_VALID.has(rawJenis) ? rawJenis : 'OPD';
    const subJenis = cleanStr(req.body?.subJenis, 60) || (jenis === 'OPD' ? 'Dinas' : jenis);
    const domainRaw = cleanStr(req.body?.domain, 180);
    let domain = null;
    if (domainRaw) {
      domain = cleanDomain(domainRaw);
      if (!domain) {
        return res.status(400).json({ ok: false, message: 'Format domain tidak valid (contoh: pkmbojong.purwakartakab.go.id).' });
      }
    }
    const urutanInput = Number.parseInt(req.body?.urutan, 10);

    if (!namaInstansi) {
      return res.status(400).json({ ok: false, message: 'Nama instansi/unit wajib diisi.' });
    }

    let urutan = Number.isFinite(urutanInput) && urutanInput >= 0 ? urutanInput : 0;
    if (urutan === 0) {
      const [[maxRow]] = await pool.query('SELECT COALESCE(MAX(urutan), 0) AS maxU FROM master_instansi');
      urutan = Number(maxRow?.maxU || 0) + 1;
    }

    const [result] = await pool.execute(
      `INSERT INTO master_instansi (urutan, nama_instansi, singkatan, jenis, sub_jenis, domain)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [urutan, namaInstansi, singkatan, jenis, subJenis, domain]
    );

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'CREATE_MASTER',
      entity: 'master_instansi',
      entityId: result.insertId,
      detail: `Menambah data master (${jenis}): ${namaInstansi}`,
      ip: getClientIp(req),
    });

    res.status(201).json({ ok: true, id: result.insertId, message: 'Data master berhasil ditambahkan.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Nama instansi pada jenis tersebut sudah terdaftar.' });
    }
    next(err);
  }
}

export async function adminUpdateMaster(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID data master tidak valid.' });

    const namaInstansi = cleanStr(req.body?.namaInstansi, 200);
    const singkatan = cleanStr(req.body?.singkatan, 60) || null;
    const rawJenis = cleanStr(req.body?.jenis, 32);
    const jenis = MASTER_JENIS_VALID.has(rawJenis) ? rawJenis : 'OPD';
    const subJenis = cleanStr(req.body?.subJenis, 60) || (jenis === 'OPD' ? 'Dinas' : jenis);
    const domainRaw = cleanStr(req.body?.domain, 180);
    let domain = null;
    if (domainRaw) {
      domain = cleanDomain(domainRaw);
      if (!domain) {
        return res.status(400).json({ ok: false, message: 'Format domain tidak valid (contoh: pkmbojong.purwakartakab.go.id).' });
      }
    }
    const urutanInput = Number.parseInt(req.body?.urutan, 10);
    const urutan = Number.isFinite(urutanInput) && urutanInput >= 0 ? urutanInput : 0;

    if (!namaInstansi) {
      return res.status(400).json({ ok: false, message: 'Nama instansi/unit wajib diisi.' });
    }

    const [result] = await pool.execute(
      `UPDATE master_instansi
       SET urutan = ?, nama_instansi = ?, singkatan = ?, jenis = ?, sub_jenis = ?, domain = ?
       WHERE id = ?`,
      [urutan, namaInstansi, singkatan, jenis, subJenis, domain, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: 'Data master tidak ditemukan.' });
    }

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'UPDATE_MASTER',
      entity: 'master_instansi',
      entityId: id,
      detail: `Memperbarui data master (${jenis}): ${namaInstansi}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Data master berhasil diperbarui.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ ok: false, message: 'Nama instansi pada jenis tersebut sudah terdaftar.' });
    }
    next(err);
  }
}

export async function adminDeleteMaster(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ ok: false, message: 'ID data master tidak valid.' });

    const [[existing]] = await pool.query(
      'SELECT nama_instansi AS nama, jenis FROM master_instansi WHERE id = ?',
      [id]
    );
    if (!existing) return res.status(404).json({ ok: false, message: 'Data master tidak ditemukan.' });

    await pool.execute('DELETE FROM master_instansi WHERE id = ?', [id]);

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'DELETE_MASTER',
      entity: 'master_instansi',
      entityId: id,
      detail: `Menghapus data master (${existing.jenis}): ${existing.nama}`,
      ip: getClientIp(req),
    });

    res.json({ ok: true, message: 'Data master berhasil dihapus.' });
  } catch (err) {
    next(err);
  }
}
