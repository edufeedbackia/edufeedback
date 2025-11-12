"""
Script para aplicar migraciones SQL a la base de datos.
Uso: python migrations/apply_migration.py
"""
import os
import sys
import psycopg2
from pathlib import Path

# Agregar el directorio padre al path para importar config
sys.path.append(str(Path(__file__).parent.parent))

from src.config.settings import DATABASE_URL

def aplicar_migracion(archivo_sql: str):
    """Aplica una migración SQL a la base de datos."""
    print(f"📦 Aplicando migración: {archivo_sql}")

    try:
        # Leer el archivo SQL
        with open(archivo_sql, 'r', encoding='utf-8') as f:
            sql = f.read()

        # Conectar a la base de datos
        conn = psycopg2.connect(DATABASE_URL)
        cursor = conn.cursor()

        # Ejecutar el SQL
        cursor.execute(sql)
        conn.commit()

        print(f"✅ Migración aplicada exitosamente: {archivo_sql}")

        cursor.close()
        conn.close()

    except Exception as e:
        print(f"❌ Error al aplicar migración: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    # Obtener el directorio de migraciones
    migrations_dir = Path(__file__).parent

    # Buscar archivos SQL en orden
    archivos_sql = sorted(migrations_dir.glob("*.sql"))

    if not archivos_sql:
        print("⚠️ No se encontraron migraciones para aplicar")
        sys.exit(0)

    print(f"🔍 Se encontraron {len(archivos_sql)} migración(es)")

    for archivo in archivos_sql:
        aplicar_migracion(str(archivo))

    print("\n✨ Todas las migraciones se aplicaron correctamente")
