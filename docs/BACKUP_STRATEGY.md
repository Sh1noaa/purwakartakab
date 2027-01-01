# Strategi Backup & Pemulihan Database

## 1. Backup Otomatis Terjadwal (Cron)
- Skrip: `scripts/backup-db.sh`
- Jadwal default: setiap 3 hari pukul 02:00 (`0 2 */3 * *`)
- Retensi default: 30 hari (`RETENTION_DAYS=30`)
- Validasi anti 0 KB: dump ke `.sql` sementara, cek isi `CREATE TABLE`, kompresi `gzip -9`, lalu uji integritas `gzip -t` sebelum dipindahkan.

## 2. Backup On-Demand via Panel Admin
- Akses `/gerbang-kelola-pwk` → tab **Backup DB**.
- Tersedia unduhan live `.sql.gz` dan `.sql` polos (transport JSON base64 terverifikasi untuk mencegah pemotongan oleh ekstensi download/proxy).

## 3. Pemulihan (Restore)
```bash
bash scripts/restore-db.sh /path/to/dashboard_purwakarta_YYYY-MM-DD_HHMMSS.sql.gz
```
Setelah restore, verifikasi lewat `curl http://127.0.0.1:5000/api/health`.
