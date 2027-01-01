# Changelog — Dashboard Purwakarta

## Core Platform
- Frontend dibangun dengan React 18, Vite 6, dan Recharts.
- Backend REST API memakai Express 4 dengan connection pool mysql2/promise.
- Skema database 8 tabel inti memakai charset utf8mb4_unicode_ci.
- Inisialisasi tabel dan kolom tambahan berjalan idempoten saat server start.

## Direktori Publik
- Halaman Data Master mencakup OPD, Kecamatan, Kelurahan, Desa, dan Puskesmas.
- Spotlight Data Master menggunakan transisi halus dan popover direktori terkait.
- Halaman Data Subdomain menampilkan ringkasan KPI, grafik batang, dan filter multi-OPD.
- Halaman Katalog Aplikasi mengelompokkan Layanan Publik dan Layanan Administrasi.
- Halaman Website Desa.id memetakan 133 domain desa di 17 kecamatan.
- Pencarian publik mendukung saran koreksi typo Bahasa Indonesia (fuzzy match).
- Pemetaan logo resmi OPD, Diskominfo, Puskesmas, dan lambang Kab. Purwakarta.
- Sistem animasi halus menggunakan kurva cubic-bezier(0.16, 1, 0.3, 1) dengan reduced-motion.
- Navigasi mobile disederhanakan menjadi menu hamburger tanpa bottom bar bertumpuk.

## Portal Kelola Internal
- Rute panel admin tersembunyi (/gerbang-kelola-pwk) dilindungi meta noindex/nofollow.
- Halaman login admin memakai tata letak editorial dengan ilustrasi vektor biru Diskominfo.
- Workspace admin menggunakan sidebar biru melengkung dan kartu folder Akses Cepat.
- Navigasi admin mobile dan opsi baris memakai dropdown tanpa geser horizontal.
- CRUD penuh tersedia untuk Data Master, OPD, Subdomain, Katalog Aplikasi, dan Desa.id.
- Superadmin dapat melihat dan menambahkan akun admin rekan tim di tab Keamanan.

## Keamanan & Audit
- Password admin di-hash dengan scrypt + salt 16-byte dan validasi kekuatan minimal 10 karakter.
- Cookie sesi HttpOnly + SameSite=Strict dengan flag Secure adaptif pada koneksi HTTPS.
- Proteksi CSRF berlapis memverifikasi X-Requested-With, Origin, dan X-CSRF-Token.
- Rate limiter persisten MySQL membatasi abuse API dan percobaan login gagal.
- Dukungan verifikasi 2 langkah (TOTP RFC 6238) terenkripsi AES-256-GCM.
- Header keamanan CSP Level 3, X-Frame-Options DENY, dan pemblokiran path sensitif.

## Backup, CI/CD & Deployment
- Skrip backup otomatis per 3 hari memverifikasi CREATE TABLE dan gzip -t sebelum simpan.
- Unduhan live .sql.gz dan .sql via JSON base64 mencegah pemotongan 0 byte oleh ekstensi browser.
- Multi-stage Dockerfile (node:20-alpine non-root) dan Docker Compose MySQL 8.4.
- Pipeline GitLab CI menjalankan server test, build Vite, dan deploy otomatis.
- Server lokal dimigrasi ke Debian 13 Stable (multi-user.target) dengan Docker Compose.
