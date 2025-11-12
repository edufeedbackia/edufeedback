#!/bin/bash
# Script para aplicar migraciones a Railway
# Uso: ./apply_railway_migration.sh

echo "🚀 Aplicando migraciones a Railway..."
echo ""
echo "⚠️  IMPORTANTE: Asegúrate de configurar la variable DATABASE_URL con la URL de Railway"
echo ""

# Verificar que existe la variable DATABASE_URL
if [ -z "$DATABASE_URL" ]; then
    echo "❌ Error: La variable DATABASE_URL no está configurada"
    echo ""
    echo "Para configurarla:"
    echo "1. Ve a tu proyecto en Railway"
    echo "2. Copia la DATABASE_URL de PostgreSQL"
    echo "3. Ejecuta: export DATABASE_URL='postgresql://...'"
    echo "4. Vuelve a ejecutar este script"
    exit 1
fi

echo "✅ DATABASE_URL configurada"
echo ""

# Aplicar las migraciones
cd "$(dirname "$0")"
python3 migrations/apply_migration.py

echo ""
echo "✨ Proceso completado"
