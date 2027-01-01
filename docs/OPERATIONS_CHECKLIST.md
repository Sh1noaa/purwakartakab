# Checklist Operasional Server — Dashboard Purwakarta

## 1. Pengecekan Harian
- Cek status API dan koneksi MySQL via `curl http://127.0.0.1:5000/api/health`.
- Pastikan kedua container (`pwk-dashboard-app`, `pwk-mysql`) berstatus `Up (healthy)` dengan `docker compose ps`.
- Pantau error aplikasi lewat `docker compose logs --tail=50 app`.
- Pantau peringatan MySQL lewat `docker compose logs --tail=50 db`.
- Cek sisa ruang penyimpanan server Debian dengan `df -h`.
- Cek penggunaan RAM dan swap dengan `free -h`.
- Pantau CPU dan RAM per container dengan `docker stats --no-stream`.
- Pastikan halaman publik (`/`) merespons HTTP 200 tanpa error konsol.
- Pastikan rute admin (`/gerbang-kelola-pwk`) dapat diakses dan header `noindex` aktif.
- Verifikasi IP LAN server Debian dengan `hostname -I` setelah pergantian jaringan.

## 2. Backup & Pemulihan
- Pastikan arsip `.sql.gz` terbaru berukuran normal (~24–30 KB, bukan 0 KB).
- Uji integritas arsip backup berkala menggunakan `gzip -t <file>.sql.gz`.
- Simpan salinan arsip migrasi/backup di media eksternal di luar disk server.
- Uji tombol **Unduh `.sql.gz`** dan **Unduh `.sql`** di tab Backup DB panel admin.
- Dokumentasikan hasil uji restore via `scripts/restore-db.sh` secara berkala.
- Pastikan rotasi arsip lama (`RETENTION_DAYS=30`) berjalan agar disk tidak penuh.
- Pastikan file `.env` dan backup DB berizin `chmod 600` (hanya pemilik).
- Verifikasi jumlah baris inti (`master_instansi`, `subdomains`, `katalog_aplikasi`, `desa_domains`, `admin_users`) pasca-restore.

## 3. Keamanan & Akses
- Jalankan `sudo apt update && sudo apt upgrade -y` secara berkala di Debian Stable.
- Pastikan layanan SSH aktif (`systemctl status ssh`) dan gunakan password kuat atau SSH key.
- Tinjau tab **Keamanan → Audit Log** untuk mendeteksi `LOGIN_FAILED` atau `LOGIN_LOCKED`.
- Aktifkan 2FA (Authenticator) pada akun `superadmin` untuk proteksi tambahan.
- Ganti password admin secara berkala menggunakan minimal 10 karakter kombinasi kuat.
- Saat naik ke domain HTTPS Diskominfo, set `TRUST_PROXY=1` di `.env` dan pasang Nginx + Certbot.
- Cookie sesi otomatis menambahkan flag `Secure` ketika traffic datang melalui HTTPS.
- Pastikan `CLIENT_ORIGIN` hanya berisi domain/IP resmi yang diizinkan mengakses API.
- Jangan pernah commit `.env`, `server/.env`, token PAT, atau dump `.sql.gz` ke Git publik.
- Jika perangkat admin hilang, gunakan tombol **Keluar Semua** di tab Keamanan untuk mencabut seluruh sesi.

## 4. Update & Deployment
- Tarik kode terbaru di Debian dengan `cd ~/monitoring-domain && git pull origin main`.
- Rebuild hanya container aplikasi tanpa mengganggu DB: `docker compose up -d --build app`.
- Bersihkan cache build Docker lama secara berkala dengan `docker builder prune -f`.
- Jalankan `npm test` di folder `server/` sebelum push perubahan backend.
- Jalankan `npm run build` di folder `client/` sebelum push perubahan frontend.
- Push perubahan ke branch `pkl-dashboard` lalu merge ke `main` di GitLab Diskominfo.
- Pastikan Debian tetap di target `multi-user.target` agar RAM hemat tanpa GUI.

## 5. Troubleshooting Cepat
- Jika `/api/health` mengembalikan `unavailable`, cek status `pwk-mysql` dan kecocokan `DB_PASSWORD` di `.env`.
- Jika login mental kembali ke form di HTTP LAN, pastikan container sudah memakai commit terbaru (`7c7b345+`).
- Jika akun terkunci karena salah password 5x, tunggu 15 menit atau reset `failed_attempts` di `admin_users`.
- Jika API menolak origin (`403`), tambahkan URL browser ke variabel `CLIENT_ORIGIN` lalu restart `app`.
- Jika port `5000` bentrok, ubah `APP_PORT` di `.env` lalu jalankan `docker compose up -d`.
- Setelah rebuild frontend, tekan `Ctrl + Shift + R` di browser agar bundle terbaru termuat.
- Untuk restart bersih tanpa menghapus data DB: `docker compose restart`.
- Hindari `docker compose down -v` karena flag `-v` menghapus volume `mysql_data`.
- Simpan log perubahan penting di `docs/CHANGELOG.md` setiap rilis baru.
