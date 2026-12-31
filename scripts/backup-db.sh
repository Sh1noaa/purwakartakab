#!/usr/bin/env bash
set -euo pipefail

# Backup otomatis MySQL per 3 hari pukul 02:00 (cron: 0 2 */3 * *)
# Aman tanpa ekspos password di ps aux

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
ENV_FILE="${ENV_FILE:-${PROJECT_ROOT}/server/.env}"
BACKUP_DIR="${BACKUP_DIR:-${HOME}/backups/mysql}"
RETENTION_DAYS="${RETENTION_DAYS:-30}"

read_env() {
  local key="$1"
  local default_val="${2:-}"
  if [[ ! -f "${ENV_FILE}" ]]; then
    printf '%s' "${default_val}"
    return
  fi
  local line
  line="$(grep -E "^[[:space:]]*${key}=" "${ENV_FILE}" | tail -n 1 || true)"
  if [[ -z "${line}" ]]; then
    printf '%s' "${default_val}"
    return
  fi
  local val="${line#*=}"
  val="${val%$'\r'}"
  val="${val#"${val%%[![:space:]]*}"}"
  val="${val%"${val##*[![:space:]]}"}"
  if [[ ( "${val}" == \"*\" && "${val}" == *\" ) || ( "${val}" == \'*\' && "${val}" == *\' ) ]]; then
    val="${val:1:${#val}-2}"
  fi
  printf '%s' "${val}"
}

DB_HOST="$(read_env DB_HOST 127.0.0.1)"
DB_PORT="$(read_env DB_PORT 3306)"
DB_USER="$(read_env DB_USER root)"
DB_PASSWORD="$(read_env DB_PASSWORD "")"
DB_NAME="$(read_env DB_NAME dashboard_purwakarta)"

TIMESTAMP="$(date '+%Y-%m-%d_%H%M%S')"
mkdir -p "${BACKUP_DIR}"
chmod 700 "${BACKUP_DIR}"

OUT_FILE="${BACKUP_DIR}/${DB_NAME}_${TIMESTAMP}.sql.gz"
TMP_FILE="${OUT_FILE}.tmp"
LOG_FILE="${BACKUP_DIR}/backup.log"

MY_CNF="$(mktemp)"
cleanup() {
  rm -f "${MY_CNF}" "${TMP_FILE}"
}
trap cleanup EXIT

chmod 600 "${MY_CNF}"
{
  echo "[client]"
  echo "host=${DB_HOST}"
  echo "port=${DB_PORT}"
  echo "user=${DB_USER}"
  echo "password=${DB_PASSWORD}"
} > "${MY_CNF}"

log_msg() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "${LOG_FILE}"
}

log_msg "START backup ${DB_NAME} (${DB_HOST}:${DB_PORT})"

mysqldump \
  --defaults-extra-file="${MY_CNF}" \
  --single-transaction \
  --routines \
  --triggers \
  --events \
  --no-tablespaces \
  "${DB_NAME}" | gzip -9 > "${TMP_FILE}"

gzip -t "${TMP_FILE}"
chmod 600 "${TMP_FILE}"
mv "${TMP_FILE}" "${OUT_FILE}"

SIZE_BYTES="$(stat -c%s "${OUT_FILE}" 2>/dev/null || wc -c < "${OUT_FILE}")"
SIZE_HUMAN="$(du -h "${OUT_FILE}" | cut -f1)"
log_msg "OK saved ${OUT_FILE} (${SIZE_HUMAN}, ${SIZE_BYTES} bytes)"

# Hapus backup lama melebihi masa simpan
DELETED_COUNT="$(find "${BACKUP_DIR}" -maxdepth 1 -type f -name "${DB_NAME}_*.sql.gz" -mtime +"${RETENTION_DAYS}" -print -delete | wc -l | tr -d ' ')"
if [[ "${DELETED_COUNT}" -gt 0 ]]; then
  log_msg "ROTATE removed ${DELETED_COUNT} file(s) older than ${RETENTION_DAYS} days"
fi
