"""
Script de migración de datos de SQLite a PostgreSQL.

IMPORTANTE: Ejecutar solo si tienes datos en SQLite que quieras migrar.
Si estás empezando desde cero, simplemente ejecuta schema.sql en tu base PostgreSQL.

Uso:
1. Asegúrate de tener la base de datos PostgreSQL creada
2. Configura DATABASE_URL en .env con tu conexión PostgreSQL
3. Ejecuta: python migrate_data.py
"""

import sqlite3
import psycopg2
import psycopg2.extras
import os
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

# Rutas
SQLITE_DB = os.path.join(os.path.dirname(__file__), "database.db")
POSTGRES_URL = os.getenv("DATABASE_URL")

if not POSTGRES_URL:
    raise ValueError("DATABASE_URL no está configurada en .env")

def migrate():
    """Migra todos los datos de SQLite a PostgreSQL."""

    print("🔄 Iniciando migración de SQLite a PostgreSQL...")

    # Conectar a ambas bases de datos
    sqlite_conn = sqlite3.connect(SQLITE_DB)
    sqlite_conn.row_factory = sqlite3.Row
    postgres_conn = psycopg2.connect(POSTGRES_URL)
    postgres_conn.cursor_factory = psycopg2.extras.RealDictCursor

    try:
        sqlite_cur = sqlite_conn.cursor()
        postgres_cur = postgres_conn.cursor()

        # Orden de migración (respetando foreign keys)
        tables = [
            'usuario',
            'profesor',
            'alumno',
            'asignatura',
            'profesor_asignatura',
            'alumno_asignatura',
            'evaluacion',
            'alumno_evaluacion'
        ]

        for table in tables:
            print(f"\n📦 Migrando tabla: {table}")

            # Obtener datos de SQLite
            sqlite_cur.execute(f"SELECT * FROM {table}")
            rows = sqlite_cur.fetchall()

            if not rows:
                print(f"  ⏭️  Tabla {table} vacía, saltando...")
                continue

            # Obtener nombres de columnas
            columns = list(rows[0].keys())
            placeholders = ', '.join(['%s'] * len(columns))
            columns_str = ', '.join(columns)

            # Insertar en PostgreSQL
            count = 0
            for row in rows:
                values = tuple(row[col] for col in columns)
                try:
                    postgres_cur.execute(
                        f"INSERT INTO {table} ({columns_str}) VALUES ({placeholders})",
                        values
                    )
                    count += 1
                except psycopg2.IntegrityError as e:
                    print(f"  ⚠️  Error al insertar fila en {table}: {e}")
                    postgres_conn.rollback()
                    continue

            postgres_conn.commit()
            print(f"  ✅ Migrados {count} registros")

        # Actualizar secuencias (para que los IDs autoincrementales sigan correctamente)
        print("\n🔧 Actualizando secuencias de PostgreSQL...")
        for table in ['usuario', 'profesor', 'alumno', 'asignatura', 'evaluacion']:
            try:
                postgres_cur.execute(f"""
                    SELECT setval(pg_get_serial_sequence('{table}', 'id'),
                    COALESCE(MAX(id), 1)) FROM {table}
                """)
                print(f"  ✅ Secuencia de {table} actualizada")
            except Exception as e:
                print(f"  ⚠️  Error al actualizar secuencia de {table}: {e}")

        postgres_conn.commit()

        print("\n✅ ¡Migración completada exitosamente!")

    except Exception as e:
        print(f"\n❌ Error durante la migración: {e}")
        postgres_conn.rollback()
        raise

    finally:
        sqlite_conn.close()
        postgres_conn.close()

if __name__ == "__main__":
    # Verificar que existe la base SQLite
    if not os.path.exists(SQLITE_DB):
        print(f"❌ No se encontró la base de datos SQLite en: {SQLITE_DB}")
        print("Si estás empezando desde cero, no necesitas este script.")
        print("Simplemente ejecuta schema.sql en tu base PostgreSQL.")
        exit(1)

    # Confirmar migración
    print("⚠️  ADVERTENCIA: Este script migrará los datos de SQLite a PostgreSQL.")
    print(f"SQLite: {SQLITE_DB}")
    print(f"PostgreSQL: {POSTGRES_URL}")
    print("\nAsegúrate de que:")
    print("1. La base PostgreSQL existe y está vacía")
    print("2. Ya ejecutaste schema.sql para crear las tablas")
    print("3. DATABASE_URL en .env apunta a PostgreSQL")

    response = input("\n¿Continuar con la migración? (si/no): ")

    if response.lower() in ['si', 's', 'yes', 'y']:
        migrate()
    else:
        print("❌ Migración cancelada.")
