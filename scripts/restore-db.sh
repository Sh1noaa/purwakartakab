#!/usr/bin/env bash
set -euo pipefail

# Restore arsip backup .sql.gz ke container Docker pwk-mysql (tervalidasi gzip -t sebelum jalan)
# Pemakaian: bash scripts/restore-db.sh /path/to/dashboard_purwakarta_YYYY-MM-DD_HHMMSS.sql.gz

BACKUP_FILE="${1:-}"
CONTAINER_NAME="${MYSQL_CONTAINER:-pwk-mysql}"

if [[ -z "${BACKUP_FILE}" || ! -f "${BACKUP_FILE}" ]]; then
  echo "Pemakaian: bash scripts/restore-db.sh <file_backup.sql.gz>" >&2
  exit 1
fi

echo "[1/3] Memverifikasi integritas arsip ${BACKUP_FILE}..."
gzip -t "${BACKUP_FILE}"

echo "[2/3] Merestore ke container ${CONTAINER_NAME}..."
zcat "${BACKUP_FILE}" | docker exec -i "${CONTAINER_NAME}" sh -c 'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'

echo "[3/3] Selesai. Cek health API: curl http://127.0.0.1:5000/api/health"
