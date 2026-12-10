import crypto from 'node:crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;

function scryptAsync(password, salt, keylen, options) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

/**
 * Menghasilkan hash password menggunakan scrypt + salt acak 16 byte.
 * Format: scrypt$N$r$p$saltHex$hashHex
 */
export async function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16);
  const derived = await scryptAsync(String(plainPassword), salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${derived.toString('hex')}`;
}

/**
 * Verifikasi password secara constant-time (tahan timing attack).
 */
export async function verifyPassword(plainPassword, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') {
    // Dummy scrypt untuk mencegah timing side-channel saat user tidak ditemukan
    await scryptAsync(String(plainPassword || ''), 'dummy-salt-pwk-00', KEY_LEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
    });
    return false;
  }

  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return false;
  }

  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = Buffer.from(parts[4], 'hex');
  const expected = Buffer.from(parts[5], 'hex');

  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || salt.length < 8 || expected.length !== KEY_LEN) {
    return false;
  }

  const derived = await scryptAsync(String(plainPassword || ''), salt, expected.length, { N, r, p });
  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Menghasilkan token sesi acak 32 byte (64 hex chars) dan hash SHA-256 untuk disimpan di DB.
 */
export function generateSessionToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashSessionToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken || '')).digest('hex');
}

/**
 * Validasi kekuatan password (minimal 10 karakter, huruf besar, huruf kecil, angka, simbol).
 */
export function validatePasswordStrength(password) {
  const pw = String(password || '');
  if (pw.length < 10) return 'Password minimal 10 karakter.';
  if (pw.length > 128) return 'Password terlalu panjang (maksimal 128 karakter).';
  if (!/[A-Z]/.test(pw)) return 'Password harus mengandung minimal 1 huruf besar.';
  if (!/[a-z]/.test(pw)) return 'Password harus mengandung minimal 1 huruf kecil.';
  if (!/[0-9]/.test(pw)) return 'Password harus mengandung minimal 1 angka.';
  if (!/[^A-Za-z0-9]/.test(pw)) return 'Password harus mengandung minimal 1 karakter simbol (mis. @, #, !, $).';
  return null;
}
