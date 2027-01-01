# Panduan Deployment Debian Stable & Docker Compose

## Prasyarat
- Debian 13 Stable (server minimal / `multi-user.target`)
- Docker Engine + Docker Compose plugin
- Git

## 1. Clone & Siapkan Environment
```bash
git clone https://github.com/Sh1noaa/purwakartakab.git monitoring-domain
cd monitoring-domain
cp .env.docker.example .env
chmod 600 .env
```
Sesuaikan `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `TOTP_ENCRYPTION_KEY`, dan `CLIENT_ORIGIN` di `.env`.

## 2. Jalankan Container
```bash
docker compose up -d --build
docker compose ps
curl http://127.0.0.1:5000/api/health
```

## 3. Update Kode Terbaru
```bash
cd ~/monitoring-domain
git pull origin main
docker compose up -d --build app
```

## 4. Backup & Restore Database
- **Backup lewat Panel Admin:** `/gerbang-kelola-pwk` → tab **Backup DB** → **Unduh `.sql.gz`** atau **Unduh `.sql`**.
- **Restore lewat Script:**
  ```bash
  bash scripts/restore-db.sh /path/to/dashboard_purwakarta_YYYY-MM-DD_HHMMSS.sql.gz
  ```
