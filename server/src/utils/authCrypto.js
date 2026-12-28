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

/**
 * Menghasilkan token CSRF acak 24 byte (48 hex chars).
 */
export function generateCsrfToken() {
  return crypto.randomBytes(24).toString('hex');
}

/**
 * Perbandingan string constant-time aman terhadap timing attack.
 */
export function safeEqualStrings(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// =========================================================
// RFC 6238 TOTP (2FA Authenticator App — Zero Dependency)
// =========================================================
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(str) {
  const clean = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret() {
  return base32Encode(crypto.randomBytes(20));
}

export function buildTotpUri(secret, username, issuer = 'Diskominfo Purwakarta') {
  const label = encodeURIComponent(`${issuer}:${username}`);
  const iss = encodeURIComponent(issuer);
  return `otpauth://totp/${label}?secret=${encodeURIComponent(secret)}&issuer=${iss}&algorithm=SHA1&digits=6&period=30`;
}

function computeTotpAt(secret, counter) {
  const key = base32Decode(secret);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter), 0);
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1000000).padStart(6, '0');
}

/**
 * Verifikasi kode OTP 6 digit dengan toleransi +-1 jendela waktu (30 detik).
 */
export function verifyTotpCode(secret, token) {
  const cleanToken = String(token || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanToken) || !secret) return false;
  const step = Math.floor(Date.now() / 30000);
  for (const delta of [-1, 0, 1]) {
    const expected = computeTotpAt(secret, step + delta);
    if (safeEqualStrings(cleanToken, expected)) {
      return true;
    }
  }
  return false;
}

// =========================================================
// AES-256-GCM At-Rest Encryption untuk Secret Sensitif (TOTP 2FA)
// =========================================================
const ENC_PREFIX = 'enc:v1:';
let cachedKeySource = null;
let cachedEncKey = null;

function getEncryptionKey() {
  const envKey = String(process.env.TOTP_ENCRYPTION_KEY || '').trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd && envKey.length < 16) {
    throw new Error('TOTP_ENCRYPTION_KEY (minimal 16 karakter) wajib diset di .env pada mode produksi.');
  }

  const keyMaterial =
    envKey ||
    `dev-fallback:${process.env.DB_NAME || 'dashboard_purwakarta'}:${process.env.DB_USER || 'root'}:${process.env.DB_HOST || 'localhost'}`;

  if (cachedKeySource !== keyMaterial || !cachedEncKey) {
    cachedEncKey = crypto.scryptSync(keyMaterial, 'pwk-totp-aes256gcm-salt-v1', 32);
    cachedKeySource = keyMaterial;
  }
  return cachedEncKey;
}

/**
 * Mengenkripsi secret (mis. TOTP secret) sebelum disimpan ke MySQL menggunakan AES-256-GCM.
 */
export function encryptSecret(plaintext) {
  if (!plaintext) return null;
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Mendekripsi secret terenkripsi AES-256-GCM (tetap kompatibel mundur untuk data Base32 lama).
 */
export function decryptSecret(stored) {
  if (!stored || typeof stored !== 'string') return null;
  if (!stored.startsWith(ENC_PREFIX)) {
    return stored;
  }
  const parts = stored.slice(ENC_PREFIX.length).split(':');
  if (parts.length !== 3) return null;

  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const ciphertext = Buffer.from(parts[2], 'hex');
    if (iv.length !== 12 || authTag.length !== 16 || ciphertext.length === 0) return null;

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return plain.toString('utf8');
  } catch {
    return null;
  }
}

/**
 * Menghasilkan password awal acak kriptografis yang memenuhi standar kekuatan (hanya untuk mode development).
 */
export function generateRandomStrongPassword() {
  const randomPart = crypto.randomBytes(12).toString('base64url');
  return `Pwk!${randomPart}9aZ`;
}
