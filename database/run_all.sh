#!/usr/bin/env bash
# =====================================================================
# run_all.sh — Veritabanını sıfırdan kurar: şema + fonksiyonlar +
# procedure'lar + trigger'lar + roller + ilk veriler.
#
# Kullanım:   cd database && ./run_all.sh
# Ayarlar (ortam değişkeni ile değiştirilebilir):
#   PGHOST=localhost PGPORT=5432 PGUSER=postgres DB_NAME=ajanda
#   Şifre için: PGPASSWORD=... ./run_all.sh   (veya ~/.pgpass)
# =====================================================================
set -euo pipefail

PSQL="${PSQL:-/Library/PostgreSQL/17/bin/psql}"
export PGHOST="${PGHOST:-localhost}"
export PGPORT="${PGPORT:-5432}"
export PGUSER="${PGUSER:-postgres}"
export PGOPTIONS="${PGOPTIONS:--c client_min_messages=warning}"
DB_NAME="${DB_NAME:-ajanda}"

cd "$(dirname "$0")"

# Veritabanı yoksa oluştur
if ! "$PSQL" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1; then
  echo "→ '$DB_NAME' veritabanı oluşturuluyor"
  "$PSQL" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE $DB_NAME ENCODING 'UTF8' TEMPLATE template0"
fi

# Dosyaları sırayla çalıştır; ilk hatada dur.
# 08_dml_examples.sql kurulumun parçası değil (rapor sorguları); elle çalıştırılır.
FILES=(
  00_reset.sql
  01_ddl_tables.sql
  02_ddl_indexes.sql
  03_functions.sql
  04_procedures.sql
  05_triggers.sql
  06_roles_grants.sql
  07_dml_seed.sql
)
for f in "${FILES[@]}"; do
  echo "→ $f"
  "$PSQL" -d "$DB_NAME" -v ON_ERROR_STOP=1 -q -o /dev/null -f "$f"
done

echo "✓ Kurulum tamam: $DB_NAME"
