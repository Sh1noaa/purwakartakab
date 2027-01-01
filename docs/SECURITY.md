# Arsitektur Keamanan

## 1. Autentikasi & Sesi Admin
- Password di-hash menggunakan `crypto.scrypt` (`N=16384, r=8, p=1`) dengan salt acak 16-byte dan verifikasi constant-time (`crypto.timingSafeEqual`).
- Sesi disimpan sebagai SHA-256 hash di tabel `admin_sessions` (TTL 8 jam, maks 5 sesi aktif per akun).
- Cookie sesi memakai `HttpOnly`, `SameSite=Strict`, dan `Secure` otomatis aktif pada koneksi HTTPS (`req.secure` / `X-Forwarded-Proto: https`).

## 2. Proteksi CSRF & Rate Limiting
- Mutasi admin (`POST`, `PUT`, `DELETE`) mewajibkan header `X-Requested-With: XMLHttpRequest`, `Content-Type: application/json`, pengecekan `Origin`/`Sec-Fetch-Site`, serta double-submit token `X-CSRF-Token`.
- Rate limiting persisten berbasis MySQL (`api_rate_limits`) melindungi endpoint publik (180 req/menit), panel admin (80 req/menit), dan percobaan login gagal (maks 8x / 15 menit + account lockout 5x gagal).

## 3. 2FA & Audit Log
- Secret TOTP (RFC 6238) dienkripsi AES-256-GCM menggunakan `TOTP_ENCRYPTION_KEY`.
- Seluruh aksi login, perubahan data, dan pengunduhan backup dicatat ke tabel `admin_audit_logs`.
