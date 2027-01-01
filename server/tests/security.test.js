import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
  generateSessionToken,
  hashSessionToken,
  generateCsrfToken,
  safeEqualStrings,
  generateTotpSecret,
  buildTotpUri,
  verifyTotpCode,
  encryptSecret,
  decryptSecret,
  generateRandomStrongPassword,
} from '../src/utils/authCrypto.js';
import { escapeLike, parseCookies, isOriginAllowed, setSessionCookie } from '../src/middleware/adminSecurity.js';
import { findFuzzySuggestions } from '../src/utils/fuzzySuggest.js';
import { buildSqlBackupPayload, isValidGzipBuffer } from '../src/controllers/adminBackupController.js';

test('hashPassword & verifyPassword: valid, invalid, and missing hash timing-safe', async () => {
  const pw = 'Diskominfo#Purwakarta2026!';
  const hash = await hashPassword(pw);

  assert.ok(hash.startsWith('scrypt$16384$8$1$'));
  assert.equal(await verifyPassword(pw, hash), true);
  assert.equal(await verifyPassword('WrongPass123!', hash), false);
  assert.equal(await verifyPassword(pw, null), false);
  assert.equal(await verifyPassword(pw, 'invalid-format'), false);
});

test('validatePasswordStrength enforces strong policy', () => {
  assert.ok(validatePasswordStrength('short1!A'));
  assert.ok(validatePasswordStrength('nouppercase1!'));
  assert.ok(validatePasswordStrength('NOLOWERCASE1!'));
  assert.ok(validatePasswordStrength('NoDigitsHere!!'));
  assert.ok(validatePasswordStrength('NoSymbolHere123'));
  assert.equal(validatePasswordStrength('KuatSekali#2026'), null);
  assert.equal(validatePasswordStrength(generateRandomStrongPassword()), null);
});

test('encryptSecret & decryptSecret (AES-256-GCM) round-trip, tamper detection, legacy compat', () => {
  const prevKey = process.env.TOTP_ENCRYPTION_KEY;
  process.env.TOTP_ENCRYPTION_KEY = 'test-super-secret-encryption-key-32bytes';

  try {
    const rawSecret = generateTotpSecret();
    const enc = encryptSecret(rawSecret);

    assert.ok(enc.startsWith('enc:v1:'));
    assert.notEqual(enc, rawSecret);
    assert.equal(decryptSecret(enc), rawSecret);

    // Tampered ciphertext must fail authentication tag check
    const tampered = `${enc.slice(0, -2)}${enc.endsWith('aa') ? 'bb' : 'aa'}`;
    assert.equal(decryptSecret(tampered), null);

    // Legacy plaintext Base32 remains readable
    assert.equal(decryptSecret('JBSWY3DPEHPK3PXP'), 'JBSWY3DPEHPK3PXP');
  } finally {
    if (prevKey === undefined) delete process.env.TOTP_ENCRYPTION_KEY;
    else process.env.TOTP_ENCRYPTION_KEY = prevKey;
  }
});

test('TOTP RFC 6238 URI & verification rejects malformed/wrong codes and accepts live code', () => {
  const secret = generateTotpSecret();
  const uri = buildTotpUri(secret, 'admin_test');
  assert.ok(uri.startsWith('otpauth://totp/'));
  assert.ok(uri.includes(`secret=${secret}`));
  assert.equal(verifyTotpCode(secret, 'abc123'), false);
  assert.equal(verifyTotpCode(secret, '00000'), false);

  // Compute current valid 6-digit RFC 6238 code independently to verify
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of secret) {
    value = (value << 5) | alphabet.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)), 0);
  const hmac = crypto.createHmac('sha1', Buffer.from(bytes)).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = String(
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
      1000000
  ).padStart(6, '0');

  assert.equal(verifyTotpCode(secret, code), true);
});

test('Session tokens, CSRF tokens, constant-time equality, escapeLike, cookies, CORS origin', () => {
  const { rawToken, tokenHash } = generateSessionToken();
  assert.equal(rawToken.length, 64);
  assert.equal(tokenHash, hashSessionToken(rawToken));
  assert.equal(generateCsrfToken().length, 48);

  assert.equal(safeEqualStrings('abc', 'abc'), true);
  assert.equal(safeEqualStrings('abc', 'abd'), false);
  assert.equal(safeEqualStrings('', ''), false);

  assert.equal(escapeLike('100%_test\\path'), '100\\%\\_test\\\\path');

  const cookies = parseCookies('pwk_admin_sid=tok123; pwk_csrf_token=csrf456');
  assert.equal(cookies.pwk_admin_sid, 'tok123');
  assert.equal(cookies.pwk_csrf_token, 'csrf456');

  const prevEnv = process.env.NODE_ENV;
  const prevOrigin = process.env.CLIENT_ORIGIN;
  process.env.CLIENT_ORIGIN = 'https://portal.purwakartakab.go.id';
  process.env.NODE_ENV = 'production';
  try {
    assert.equal(isOriginAllowed('https://portal.purwakartakab.go.id'), true);
    assert.equal(isOriginAllowed('https://evil.example.com'), false);
    assert.equal(isOriginAllowed('http://localhost:5173'), false);
  } finally {
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
    if (prevOrigin === undefined) delete process.env.CLIENT_ORIGIN;
    else process.env.CLIENT_ORIGIN = prevOrigin;
  }
});

test('findFuzzySuggestions catches Indonesian typos (pendikan -> Dinas Pendidikan) and rejects gibberish', () => {
  const candidates = [
    { label: 'Dinas Pendidikan', query: 'Dinas Pendidikan', sub: 'OPD', keywords: ['DISDIK', 'Dinas'] },
    { label: 'Dinas Kesehatan', query: 'Dinas Kesehatan', sub: 'OPD', keywords: ['DINKES', 'Dinas'] },
    { label: 'Badan Pendapatan Daerah', query: 'Badan Pendapatan Daerah', sub: 'OPD', keywords: ['BAPENDA', 'Badan'] },
    { label: 'Kecamatan Jatiluhur', query: 'Kecamatan Jatiluhur', sub: 'Kecamatan', keywords: ['Jatiluhur'] },
    { label: 'Puskesmas Bojong', query: 'Puskesmas Bojong', sub: 'Puskesmas', keywords: ['Bojong'] },
  ];

  const s1 = findFuzzySuggestions('pendikan', candidates);
  assert.ok(s1.length > 0 && s1[0].label === 'Dinas Pendidikan', `Expected Dinas Pendidikan, got ${JSON.stringify(s1)}`);

  const s2 = findFuzzySuggestions('kesehatn', candidates);
  assert.ok(s2.length > 0 && s2[0].label === 'Dinas Kesehatan');

  const s3 = findFuzzySuggestions('jatilhur', candidates);
  assert.ok(s3.length > 0 && s3[0].label === 'Kecamatan Jatiluhur');

  const s4 = findFuzzySuggestions('bapnda', candidates);
  assert.ok(s4.length > 0 && s4[0].label === 'Badan Pendapatan Daerah');

  const sGibberish = findFuzzySuggestions('zzzzqqqxxx', candidates);
  assert.equal(sGibberish.length, 0);
});

test('Backup SQL/GZIP builder produces valid non-zero archives and rejects empty/corrupt gzip', async () => {
  assert.equal(isValidGzipBuffer(Buffer.alloc(0)), false);
  assert.equal(isValidGzipBuffer(zlib.gzipSync(Buffer.from(''))), false);
  assert.equal(isValidGzipBuffer(Buffer.from('not-gzip-at-all')), false);

  const mockPool = {
    async query(sql) {
      if (sql.startsWith('SHOW FULL TABLES')) {
        return [[
          { Tables_in_db: 'opd_master', Table_type: 'BASE TABLE' },
          { Tables_in_db: 'admin_sessions', Table_type: 'BASE TABLE' },
        ]];
      }
      if (sql.startsWith('SHOW CREATE TABLE')) {
        return [[{
          Table: 'opd_master',
          'Create Table': 'CREATE TABLE `opd_master` (`id` int NOT NULL, `nama` varchar(120) NOT NULL)',
        }]];
      }
      if (sql.startsWith('SELECT * FROM')) {
        return [[
          { id: 1, nama: "Dinas Komunikasi & 'Informatika'" },
          { id: 2, nama: 'Badan Keuangan Daerah' },
        ]];
      }
      return [[]];
    },
  };

  const gz = await buildSqlBackupPayload(mockPool, 'dashboard_purwakarta', { compress: true });
  assert.ok(gz.filename.endsWith('.sql.gz'));
  assert.equal(gz.tableCount, 1);
  assert.equal(isValidGzipBuffer(gz.buffer), true);
  const unpacked = zlib.gunzipSync(gz.buffer).toString('utf8');
  assert.ok(unpacked.includes('CREATE TABLE `opd_master`'));
  assert.ok(unpacked.includes('INSERT INTO `opd_master`'));
  assert.ok(!unpacked.includes('admin_sessions'));

  const plain = await buildSqlBackupPayload(mockPool, 'dashboard_purwakarta', { compress: false });
  assert.ok(plain.filename.endsWith('.sql'));
  assert.ok(plain.buffer.toString('utf8').includes('CREATE TABLE `opd_master`'));
});

test('setSessionCookie sets Secure only on HTTPS requests in production', () => {
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const makeRes = (req) => {
      const headers = {};
      return {
        req,
        headers,
        setHeader(k, v) {
          headers[k] = v;
        },
      };
    };

    const httpRes = makeRes({ secure: false, headers: {} });
    setSessionCookie(httpRes, 'a'.repeat(64), 'b'.repeat(48));
    assert.ok(!httpRes.headers['Set-Cookie'].some((c) => c.includes('Secure')));

    const httpsRes = makeRes({ secure: false, headers: { 'x-forwarded-proto': 'https' } });
    setSessionCookie(httpsRes, 'a'.repeat(64), 'b'.repeat(48));
    assert.ok(httpsRes.headers['Set-Cookie'].every((c) => c.includes('Secure')));
  } finally {
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
  }
});
