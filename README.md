# Portal Direktori Data Master & Layanan Digital — Diskominfo Kabupaten Purwakarta

Portal web terpadu untuk menampilkan **Data Master Perangkat Daerah & Wilayah**, **Data Subdomain (`*.purwakartakab.go.id`)**, **Katalog Aplikasi Layanan Digital**, dan **Direktori Website Desa (`*.desa.id`)** Pemerintah Kabupaten Purwakarta, dilengkapi **Portal Pengelolaan Admin** terproteksi.

---

## Fitur Utama

1. **Data Master Purwakarta (`/`)** — Pintu utama berisi klasifikasi resmi OPD, Kecamatan, Kelurahan, Desa, dan Puskesmas, lengkap dengan pencarian cepat (*instant results*), folder kategori, dan filter sub-kategori.
2. **Data Subdomain (`/subdomain`)** — Daftar teknis seluruh alamat domain & subdomain `*.purwakartakab.go.id` per OPD, grafik distribusi dinas, profil instansi inline, dan kontak PIC terverifikasi.
3. **Katalog Aplikasi (`/katalog`)** — Katalog sistem & aplikasi digital dikelompokkan berdasarkan manfaatnya (**Layanan Publik** untuk warga vs **Administrasi Pemerintahan**).
4. **Website Desa.id (`/desa`)** — Direktori website resmi desa (`*.desa.id`) di 17 kecamatan Kabupaten Purwakarta beserta grafik sebaran wilayah.
5. **Portal Kelola Administrator (`/gerbang-kelola-pwk`)** — CRUD lengkap (OPD, Subdomain, Katalog, Desa.id, Data Master), manajemen keamanan akun, 2FA (TOTP Authenticator), dan Audit Log aktivitas.

---

## Teknologi

- **Frontend:** React 18, Vite 6, Recharts, CSS Modular (Responsive Mobile-First)
- **Backend:** Node.js (ESM), Express 4, `mysql2` (Parameterized Queries)
- **Database:** MySQL 8+ (kompatibel Laragon lokal maupun Cloud MySQL)
- **Pengujian:** Node.js Native Test Runner (`node:test` — zero extra dependency)

---

## Arsitektur Keamanan

- **Autentikasi & Password:** Hashing `scrypt` + salt 16-byte + verifikasi *constant-time* (`crypto.timingSafeEqual`) + dummy hash anti *timing attack*; nol password hardcoded di source code.
- **Sesi & Cookie:** Token acak 32-byte disimpan sebagai hash `SHA-256` di tabel `admin_sessions`, cookie `HttpOnly` + `SameSite=Strict` + `Secure` (produksi), batas 5 sesi aktif/akun, lockout akun 15 menit setelah 5 gagal login.
- **2FA TOTP (RFC 6238):** Secret TOTP dienkripsi *at-rest* dengan **AES-256-GCM** (`TOTP_ENCRYPTION_KEY`) sebelum disimpan ke MySQL.
- **Proteksi CSRF Berlapis:** Verifikasi `Sec-Fetch-Site`, `X-Requested-With: XMLHttpRequest`, `Content-Type: application/json`, whitelist `Origin/Referer`, dan Double-Submit Cryptographic `X-CSRF-Token`.
- **Rate Limiting Persisten (MySQL):** Pembatasan brute-force login (`/auth/login`), API admin, dan API publik dicatat ke MySQL (`api_rate_limits` & `admin_audit_logs`) sehingga tahan server restart dan multi-instance.
- **HTTP Security Headers & Hardening:** CSP Level 3 (`script-src 'self'`, `style-src-elem 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `COOP`, `CORP`, `HSTS` (produksi), blokir probing path sensitif (`/.env`, `/wp-admin`, `*.sql`, dll.), dan `admin_audit_logs`.

---

## Instalasi & Menjalankan Secara Lokal

### 1. Prasyarat
- Node.js `>= 18`
- MySQL 8+ (Laragon / XAMPP / Cloud MySQL)

### 2. Konfigurasi Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env
```
Edit `server/.env` sesuai konfigurasi MySQL Anda (isi `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `ADMIN_INIT_PASSWORD`, dan `TOTP_ENCRYPTION_KEY`).

Inisialisasi schema & data awal (opsional bila database masih kosong):
```bash
npm run seed
```

Jalankan server backend:
```bash
npm run dev
```

### 3. Konfigurasi Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
Aplikasi berjalan di `http://localhost:5173` (proxy API otomatis ke `http://localhost:5000`).

---

## Pengujian & Build Produksi

```bash
# Jalankan seluruh automated security & HTTP integration tests
cd server
npm test

# Build bundle produksi React ke client/dist
cd ../client
npm run build

# Jalankan mode produksi single-server (Express menyajikan API + client/dist)
cd ../server
NODE_ENV=production npm start
```

---

## Checklist Deployment Produksi (Server Diskominfo / Reverse Proxy Nginx)

1. Set environment variable produksi pada `server/.env`:
   - `NODE_ENV=production`
   - `TRUST_PROXY=1` (jika berada di belakang Nginx / reverse proxy)
   - `CLIENT_ORIGIN=https://portal.purwakartakab.go.id` (sesuai domain resmi)
   - `ADMIN_INIT_PASSWORD=<password-kuat-minimal-10-karakter>`
   - `TOTP_ENCRYPTION_KEY=<kunci-acak-minimal-32-karakter>`
2. Aktifkan **HTTPS (TLS 1.2/1.3)** pada Nginx dan teruskan header proxy:
   ```nginx
   server {
       listen 443 ssl http2;
       server_name portal.purwakartakab.go.id;

       client_max_body_size 1m;

       location / {
           proxy_pass http://127.0.0.1:5000;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```
3. Setelah login pertama di `/gerbang-kelola-pwk`, segera aktifkan **2FA Authenticator** pada tab Keamanan Akun dan lengkapi kontak PIC resmi desa/instansi.
