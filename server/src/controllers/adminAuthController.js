import pool from '../config/db.js';
import {
  verifyPassword,
  hashPassword,
  generateSessionToken,
  hashSessionToken,
  validatePasswordStrength,
  generateCsrfToken,
  generateTotpSecret,
  buildTotpUri,
  verifyTotpCode,
  encryptSecret,
  decryptSecret,
  safeEqualStrings,
} from '../utils/authCrypto.js';
import {
  ADMIN_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  SESSION_TTL_MS,
  MAX_SESSIONS_PER_ADMIN,
  parseCookies,
  setSessionCookie,
  clearSessionCookie,
  getClientIp,
  resetIpLoginAttempts,
  writeAuditLog,
} from '../middleware/adminSecurity.js';

const MAX_ACCOUNT_FAILS = 5;
const ACCOUNT_LOCK_MINUTES = 15;

export async function loginAdmin(req, res, next) {
  try {
    const ip = getClientIp(req);
    const ua = String(req.headers['user-agent'] || '').slice(0, 255);
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password || username.length > 64 || password.length > 128) {
      return res.status(400).json({ ok: false, message: 'Username dan password wajib diisi.' });
    }

    const [rows] = await pool.query(
      `SELECT id, username, nama_lengkap AS namaLengkap, password_hash AS passwordHash,
              role, failed_attempts AS failedAttempts, locked_until AS lockedUntil,
              totp_secret AS totpSecret, totp_enabled AS totpEnabled
       FROM admin_users
       WHERE username = ?
       LIMIT 1`,
      [username]
    );

    const user = rows[0] || null;

    if (user && user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
      const waitMin = Math.max(1, Math.ceil((new Date(user.lockedUntil) - new Date()) / 60000));
      await writeAuditLog({
        adminId: user.id,
        username: user.username,
        action: 'LOGIN_LOCKED',
        detail: `Akun terkunci selama ${waitMin} menit`,
        ip,
      });
      return res.status(423).json({
        ok: false,
        message: `Akun dikunci sementara demi keamanan. Coba lagi dalam ${waitMin} menit.`,
      });
    }

    const isValid = await verifyPassword(password, user?.passwordHash || null);

    if (!user || !isValid) {
      if (user) {
        const nextFails = Number(user.failedAttempts || 0) + 1;
        if (nextFails >= MAX_ACCOUNT_FAILS) {
          await pool.execute(
            `UPDATE admin_users
             SET failed_attempts = ?, locked_until = DATE_ADD(NOW(), INTERVAL ? MINUTE)
             WHERE id = ?`,
            [nextFails, ACCOUNT_LOCK_MINUTES, user.id]
          );
        } else {
          await pool.execute(
            'UPDATE admin_users SET failed_attempts = ? WHERE id = ?',
            [nextFails, user.id]
          );
        }
      }

      await writeAuditLog({
        adminId: user?.id || null,
        username,
        action: 'LOGIN_FAILED',
        detail: 'Kredensial tidak cocok',
        ip,
      });

      return res.status(401).json({
        ok: false,
        message: 'Username atau password salah.',
      });
    }

    // Jika 2FA (TOTP Authenticator) aktif pada akun ini, wajib verifikasi kode 6 digit
    if (user.totpEnabled && user.totpSecret) {
      const plainTotpSecret = decryptSecret(user.totpSecret);
      const totpCode = String(req.body?.totpCode || '').trim();
      if (!totpCode) {
        return res.status(401).json({
          ok: false,
          requireTotp: true,
          message: 'Masukkan kode verifikasi 6 digit dari aplikasi Authenticator.',
        });
      }
      if (!plainTotpSecret || !verifyTotpCode(plainTotpSecret, totpCode)) {
        const nextFails = Number(user.failedAttempts || 0) + 1;
        if (nextFails >= MAX_ACCOUNT_FAILS) {
          await pool.execute(
            `UPDATE admin_users
             SET failed_attempts = ?, locked_until = DATE_ADD(NOW(), INTERVAL ? MINUTE)
             WHERE id = ?`,
            [nextFails, ACCOUNT_LOCK_MINUTES, user.id]
          );
        } else {
          await pool.execute('UPDATE admin_users SET failed_attempts = ? WHERE id = ?', [nextFails, user.id]);
        }
        await writeAuditLog({
          adminId: user.id,
          username: user.username,
          action: 'LOGIN_2FA_FAILED',
          detail: 'Kode 2FA tidak cocok',
          ip,
        });
        return res.status(401).json({
          ok: false,
          requireTotp: true,
          message: 'Kode verifikasi 2FA tidak valid atau sudah kedaluwarsa.',
        });
      }
    }

    // Reset lockout & buat session baru
    await pool.execute(
      `UPDATE admin_users
       SET failed_attempts = 0, locked_until = NULL, last_login_at = NOW()
       WHERE id = ?`,
      [user.id]
    );

    // Hapus sesi lama yang sudah kadaluwarsa & batasi maks sesi aktif per akun
    await pool.execute('DELETE FROM admin_sessions WHERE expires_at < NOW()');
    const [activeSessions] = await pool.query(
      'SELECT id FROM admin_sessions WHERE admin_id = ? ORDER BY id DESC',
      [user.id]
    );
    if (activeSessions.length >= MAX_SESSIONS_PER_ADMIN) {
      const keepIds = activeSessions.slice(0, MAX_SESSIONS_PER_ADMIN - 1).map((s) => s.id);
      if (keepIds.length > 0) {
        await pool.query(
          `DELETE FROM admin_sessions WHERE admin_id = ? AND id NOT IN (${keepIds.map(() => '?').join(',')})`,
          [user.id, ...keepIds]
        );
      }
    }

    const { rawToken, tokenHash } = generateSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await pool.execute(
      `INSERT INTO admin_sessions (token_hash, admin_id, ip_address, user_agent, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
      [tokenHash, user.id, ip, ua, expiresAt]
    );

    resetIpLoginAttempts(req);
    const csrfToken = setSessionCookie(res, rawToken);

    await writeAuditLog({
      adminId: user.id,
      username: user.username,
      action: 'LOGIN_SUCCESS',
      detail: 'Masuk ke panel kelola',
      ip,
    });

    return res.json({
      ok: true,
      csrfToken,
      admin: {
        id: user.id,
        username: user.username,
        namaLengkap: user.namaLengkap,
        role: user.role,
        totpEnabled: Boolean(user.totpEnabled),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function logoutAdmin(req, res, next) {
  try {
    const ip = getClientIp(req);
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[ADMIN_COOKIE_NAME];

    if (rawToken) {
      const tokenHash = hashSessionToken(rawToken);
      const [rows] = await pool.query(
        `SELECT s.admin_id AS adminId, u.username
         FROM admin_sessions s
         INNER JOIN admin_users u ON u.id = s.admin_id
         WHERE s.token_hash = ? LIMIT 1`,
        [tokenHash]
      );
      await pool.execute('DELETE FROM admin_sessions WHERE token_hash = ?', [tokenHash]);
      if (rows[0]) {
        await writeAuditLog({
          adminId: rows[0].adminId,
          username: rows[0].username,
          action: 'LOGOUT',
          detail: 'Keluar dari panel kelola',
          ip,
        });
      }
    }

    clearSessionCookie(res);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function getAdminMe(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  return res.json({
    ok: true,
    csrfToken: cookies[CSRF_COOKIE_NAME] || null,
    admin: {
      id: req.admin.id,
      username: req.admin.username,
      namaLengkap: req.admin.namaLengkap,
      role: req.admin.role,
      totpEnabled: Boolean(req.admin.totpEnabled),
    },
  });
}

export async function getAdminSession(req, res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const rawToken = cookies[ADMIN_COOKIE_NAME];
    if (!rawToken || rawToken.length < 32 || rawToken.length > 128) {
      return res.json({ ok: true, authenticated: false, admin: null });
    }

    const tokenHash = hashSessionToken(rawToken);
    const [rows] = await pool.query(
      `SELECT u.id, u.username, u.nama_lengkap AS namaLengkap, u.role, u.totp_enabled AS totpEnabled
       FROM admin_sessions s
       INNER JOIN admin_users u ON u.id = s.admin_id
       WHERE s.token_hash = ? AND s.expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    );

    if (rows.length === 0) {
      clearSessionCookie(res);
      return res.json({ ok: true, authenticated: false, admin: null });
    }

    // Pastikan cookie CSRF tersedia untuk sesi lama
    let csrfToken = cookies[CSRF_COOKIE_NAME];
    if (!csrfToken) {
      csrfToken = setSessionCookie(res, rawToken, generateCsrfToken());
    }

    return res.json({
      ok: true,
      authenticated: true,
      csrfToken,
      admin: {
        id: rows[0].id,
        username: rows[0].username,
        namaLengkap: rows[0].namaLengkap,
        role: rows[0].role,
        totpEnabled: Boolean(rows[0].totpEnabled),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function changeAdminPassword(req, res, next) {
  try {
    const ip = getClientIp(req);
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ ok: false, message: 'Password saat ini dan password baru wajib diisi.' });
    }

    if (newPassword === currentPassword) {
      return res.status(400).json({ ok: false, message: 'Password baru tidak boleh sama dengan password saat ini.' });
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return res.status(400).json({ ok: false, message: strengthError });
    }

    const [rows] = await pool.query(
      'SELECT password_hash AS passwordHash FROM admin_users WHERE id = ? LIMIT 1',
      [req.admin.id]
    );
    if (!rows[0]) {
      return res.status(404).json({ ok: false, message: 'Akun tidak ditemukan.' });
    }

    const okCurrent = await verifyPassword(currentPassword, rows[0].passwordHash);
    if (!okCurrent) {
      return res.status(400).json({ ok: false, message: 'Password saat ini tidak sesuai.' });
    }

    const nextHash = await hashPassword(newPassword);
    await pool.execute('UPDATE admin_users SET password_hash = ? WHERE id = ?', [nextHash, req.admin.id]);

    // Cabut seluruh sesi lama & rotasi token sesi saat ini demi keamanan
    await pool.execute('DELETE FROM admin_sessions WHERE admin_id = ?', [req.admin.id]);
    const { rawToken, tokenHash } = generateSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const ua = String(req.headers['user-agent'] || '').slice(0, 255);
    await pool.execute(
      `INSERT INTO admin_sessions (token_hash, admin_id, ip_address, user_agent, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
      [tokenHash, req.admin.id, ip, ua, expiresAt]
    );
    const csrfToken = setSessionCookie(res, rawToken);

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'CHANGE_PASSWORD',
      entity: 'admin_users',
      entityId: req.admin.id,
      detail: 'Password diperbarui, seluruh sesi lama dicabut & sesi dirotasi',
      ip,
    });

    return res.json({ ok: true, csrfToken, message: 'Password berhasil diperbarui dan sesi diperbaharui.' });
  } catch (err) {
    return next(err);
  }
}

export async function logoutAllSessions(req, res, next) {
  try {
    const ip = getClientIp(req);
    await pool.execute('DELETE FROM admin_sessions WHERE admin_id = ?', [req.admin.id]);
    clearSessionCookie(res);
    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'LOGOUT_ALL',
      detail: 'Seluruh sesi aktif di semua perangkat dicabut',
      ip,
    });
    return res.json({ ok: true, message: 'Semua sesi aktif berhasil dicabut.' });
  } catch (err) {
    return next(err);
  }
}

export async function setupAdminTotp(req, res, next) {
  try {
    const secret = generateTotpSecret();
    const encryptedSecret = encryptSecret(secret);
    await pool.execute(
      'UPDATE admin_users SET totp_secret = ?, totp_enabled = 0 WHERE id = ?',
      [encryptedSecret, req.admin.id]
    );
    const otpauthUrl = buildTotpUri(secret, req.admin.username);
    return res.json({ ok: true, secret, otpauthUrl });
  } catch (err) {
    return next(err);
  }
}

export async function enableAdminTotp(req, res, next) {
  try {
    const ip = getClientIp(req);
    const code = String(req.body?.code || '').trim();
    const [[row]] = await pool.query(
      'SELECT totp_secret AS totpSecret FROM admin_users WHERE id = ? LIMIT 1',
      [req.admin.id]
    );
    const plainSecret = decryptSecret(row?.totpSecret);
    if (!plainSecret) {
      return res.status(400).json({ ok: false, message: 'Buat kunci 2FA terlebih dahulu.' });
    }
    if (!verifyTotpCode(plainSecret, code)) {
      return res.status(400).json({ ok: false, message: 'Kode verifikasi 6 digit tidak cocok. Coba lagi.' });
    }
    await pool.execute('UPDATE admin_users SET totp_enabled = 1 WHERE id = ?', [req.admin.id]);
    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'ENABLE_2FA',
      entity: 'admin_users',
      entityId: req.admin.id,
      detail: 'Autentikasi dua faktor (TOTP 2FA) diaktifkan',
      ip,
    });
    return res.json({ ok: true, message: 'Verifikasi 2FA (Authenticator) berhasil diaktifkan.' });
  } catch (err) {
    return next(err);
  }
}

export async function disableAdminTotp(req, res, next) {
  try {
    const ip = getClientIp(req);
    const password = String(req.body?.password || '');
    const [[row]] = await pool.query(
      'SELECT password_hash AS passwordHash FROM admin_users WHERE id = ? LIMIT 1',
      [req.admin.id]
    );
    const okPw = await verifyPassword(password, row?.passwordHash || null);
    if (!okPw) {
      return res.status(400).json({ ok: false, message: 'Password saat ini tidak sesuai.' });
    }
    await pool.execute('UPDATE admin_users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?', [req.admin.id]);
    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'DISABLE_2FA',
      entity: 'admin_users',
      entityId: req.admin.id,
      detail: 'Autentikasi dua faktor (TOTP 2FA) dinonaktifkan',
      ip,
    });
    return res.json({ ok: true, message: 'Verifikasi 2FA telah dinonaktifkan.' });
  } catch (err) {
    return next(err);
  }
}

export async function getAuditLogs(req, res, next) {
  try {
    const limit = Math.min(100, Math.max(10, Number(req.query.limit || 40) || 40));
    const [rows] = await pool.query(
      `SELECT id, username, action, entity, entity_id AS entityId, detail, ip_address AS ipAddress, created_at AS createdAt
       FROM admin_audit_logs
       ORDER BY id DESC
       LIMIT ?`,
      [limit]
    );
    res.json({ ok: true, rows });
  } catch (err) {
    next(err);
  }
}

const VALID_ADMIN_USERNAME_RE = /^[a-zA-Z0-9._@-]{4,64}$/;

// POST /api/kelola-pwk/auth/register (Hanya aktif jika ADMIN_INVITE_CODE dikonfigurasi di server)
export async function registerAdmin(req, res, next) {
  try {
    const ip = getClientIp(req);
    const configuredInvite = String(process.env.ADMIN_INVITE_CODE || '').trim();
    if (!configuredInvite) {
      return res.status(403).json({
        ok: false,
        message:
          'Pendaftaran mandiri belum dibuka. Hubungi Superadmin Diskominfo untuk membuatkan akun melalui tab Keamanan.',
      });
    }

    const inviteCode = String(req.body?.inviteCode || '').trim();
    const namaLengkap = String(req.body?.namaLengkap || '').trim();
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!safeEqualStrings(inviteCode, configuredInvite)) {
      await writeAuditLog({
        username: username || null,
        action: 'REGISTER_FAILED',
        entity: 'admin_users',
        detail: 'Kode otorisasi pendaftaran tidak cocok',
        ip,
      });
      return res.status(403).json({ ok: false, message: 'Kode otorisasi Diskominfo tidak valid.' });
    }

    if (!namaLengkap || namaLengkap.length < 3 || namaLengkap.length > 100) {
      return res.status(400).json({ ok: false, message: 'Nama lengkap minimal 3 karakter.' });
    }
    if (!VALID_ADMIN_USERNAME_RE.test(username)) {
      return res.status(400).json({
        ok: false,
        message: 'Email / username 4–64 karakter (huruf, angka, ., _, @, -).',
      });
    }
    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      return res.status(400).json({ ok: false, message: strengthError });
    }

    const [exists] = await pool.query('SELECT id FROM admin_users WHERE username = ? LIMIT 1', [username]);
    if (exists.length > 0) {
      return res.status(409).json({ ok: false, message: 'Email / username sudah terdaftar.' });
    }

    const passwordHash = await hashPassword(password);
    const [result] = await pool.execute(
      `INSERT INTO admin_users (username, nama_lengkap, password_hash, role)
       VALUES (?, ?, ?, 'admin')`,
      [username, namaLengkap, passwordHash]
    );

    await writeAuditLog({
      adminId: result.insertId,
      username,
      action: 'REGISTER_ADMIN',
      entity: 'admin_users',
      entityId: result.insertId,
      detail: `Registrasi akun admin baru (${namaLengkap})`,
      ip,
    });

    return res.status(201).json({
      ok: true,
      message: 'Akun admin berhasil didaftarkan. Silakan masuk dengan kredensial baru Anda.',
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/kelola-pwk/admins (Khusus Superadmin)
export async function listAdminUsers(req, res, next) {
  try {
    if (req.admin.role !== 'superadmin') {
      return res.status(403).json({ ok: false, message: 'Hanya Superadmin yang dapat melihat daftar akun admin.' });
    }
    const [rows] = await pool.query(
      `SELECT id, username, nama_lengkap AS namaLengkap, role,
              totp_enabled AS totpEnabled, last_login_at AS lastLoginAt, created_at AS createdAt
       FROM admin_users
       ORDER BY id ASC`
    );
    return res.json({ ok: true, rows });
  } catch (err) {
    return next(err);
  }
}

// POST /api/kelola-pwk/admins (Khusus Superadmin membuatkan akun rekan tim)
export async function createAdminUser(req, res, next) {
  try {
    if (req.admin.role !== 'superadmin') {
      return res.status(403).json({ ok: false, message: 'Hanya Superadmin yang dapat menambahkan akun admin.' });
    }

    const ip = getClientIp(req);
    const namaLengkap = String(req.body?.namaLengkap || '').trim();
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!namaLengkap || namaLengkap.length < 3 || namaLengkap.length > 100) {
      return res.status(400).json({ ok: false, message: 'Nama lengkap minimal 3 karakter.' });
    }
    if (!VALID_ADMIN_USERNAME_RE.test(username)) {
      return res.status(400).json({
        ok: false,
        message: 'Email / username 4–64 karakter (huruf, angka, ., _, @, -).',
      });
    }
    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      return res.status(400).json({ ok: false, message: strengthError });
    }

    const [exists] = await pool.query('SELECT id FROM admin_users WHERE username = ? LIMIT 1', [username]);
    if (exists.length > 0) {
      return res.status(409).json({ ok: false, message: 'Email / username sudah terdaftar.' });
    }

    const passwordHash = await hashPassword(password);
    const [result] = await pool.execute(
      `INSERT INTO admin_users (username, nama_lengkap, password_hash, role)
       VALUES (?, ?, ?, 'admin')`,
      [username, namaLengkap, passwordHash]
    );

    await writeAuditLog({
      adminId: req.admin.id,
      username: req.admin.username,
      action: 'CREATE_ADMIN_USER',
      entity: 'admin_users',
      entityId: result.insertId,
      detail: `Menambahkan akun admin: ${username} (${namaLengkap})`,
      ip,
    });

    return res.status(201).json({
      ok: true,
      message: `Akun admin "${username}" berhasil ditambahkan.`,
    });
  } catch (err) {
    return next(err);
  }
}
