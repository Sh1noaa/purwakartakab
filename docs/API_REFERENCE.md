# Ringkasan Endpoint API

## Endpoint Publik
- `GET /api/health` — Cek status server & koneksi MySQL.
- `GET /api/master/summary` — Ringkasan jumlah OPD, Kecamatan, Kelurahan, Desa, Puskesmas.
- `GET /api/master/list` — Daftar Data Master (`jenis`, `subJenis`, `search`, `page`, `limit`).
- `GET /api/subdomains/filters` — Daftar opsi filter OPD.
- `GET /api/subdomains/summary` — Ringkasan statistik subdomain & website utama.
- `GET /api/subdomains/list` — Daftar subdomain (`opdId`, `type`, `search`, `page`, `limit`).
- `GET /api/katalog/filters` — Daftar opsi filter instansi katalog.
- `GET /api/katalog/summary` — Ringkasan statistik katalog aplikasi.
- `GET /api/katalog/list` — Daftar katalog aplikasi (`nama`, `layanan`, `search`, `page`, `limit`).
- `GET /api/desa/filters` — Daftar opsi filter kecamatan.
- `GET /api/desa/summary` — Ringkasan statistik domain Desa.id.
- `GET /api/desa/list` — Daftar domain Desa.id (`kecamatan`, `search`, `page`, `limit`).

## Endpoint Admin (`/api/kelola-pwk`, Wajib Sesi & CSRF)
- Auth: `POST /auth/login`, `POST /auth/logout`, `POST /auth/logout-all`, `GET /auth/session`, `GET /auth/me`, `POST /auth/change-password`, `POST /auth/2fa/{setup,enable,disable}`.
- Manajemen Akun (Superadmin): `GET /admins`, `POST /admins`.
- Backup & Audit: `GET /backup/list`, `POST /backup/download`, `GET /audit-logs`.
- CRUD Data: `/master`, `/opd`, `/subdomains`, `/katalog`, `/desa`.
