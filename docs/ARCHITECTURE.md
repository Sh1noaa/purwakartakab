# Arsitektur Aplikasi

```text
Browser (Publik & Admin)
        │
        ▼ HTTP/HTTPS (:5000)
Express API + Static React Build (Node.js 20)
  ├── /api/master, /subdomains, /katalog, /desa  (Publik, Rate-Limited)
  ├── /api/kelola-pwk/*                          (Admin, HttpOnly Session + CSRF)
  └── client/dist/*                              (React 18 + Vite 6 + Recharts)
        │
        ▼ mysql2/promise Pool (:3306)
MySQL 8.4 (dashboard_purwakarta)
```

## Modul Utama
- `client/src/pages/` — Halaman publik (`MasterDataPage`, `SubdomainPage`, `KatalogAplikasiPage`, `DesaPage`) dan panel internal (`AdminPortalPage`).
- `server/src/controllers/` — Logic query publik, CRUD admin, autentikasi, dan backup SQL/GZIP.
- `server/src/middleware/adminSecurity.js` — Proteksi sesi, CSRF, rate limiter persisten, dan audit log.
- `database/schema.sql` — Skema awal 8 tabel inti UTF-8 (`utf8mb4_unicode_ci`).
