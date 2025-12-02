#!/usr/bin/env python3
"""
Script para aplicar la migración 004 en Railway (producción)
Migración: Sistema de Visualizaciones de Reportes
"""

import psycopg2
import os
from dotenv import load_dotenv

load_dotenv()

def apply_migration():
    """Aplica la migración 004 en Railway"""

    # Obtener la URL de la base de datos de Railway
    database_url = os.getenv("DATABASE_URL")

    if not database_url:
        print("❌ ERROR: No se encontró DATABASE_URL en las variables de entorno")
        print("💡 Asegúrate de tener configurada la variable DATABASE_URL de Railway")
        return

    print(f"🔗 Conectando a Railway...")
    print(f"   Base de datos: {database_url.split('@')[1].split('/')[0] if '@' in database_url else 'oculta'}")

    try:
        conn = psycopg2.connect(database_url)
        cursor = conn.cursor()

        print("\n📋 Aplicando migración 004: Sistema de Visualizaciones de Reportes...")

        # Leer el archivo de migración
        with open('migrations/004_add_reporte_visualizaciones.sql', 'r') as f:
            sql = f.read()

        # Ejecutar la migración
        cursor.execute(sql)
        conn.commit()

        print("✅ Migración 004 aplicada exitosamente en Railway!")

        # Verificar que la tabla se creó
        cursor.execute("""
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            AND table_name = 'reporte_visualizaciones'
        """)

        if cursor.fetchone():
            print("✅ Tabla 'reporte_visualizaciones' creada correctamente")

            # Verificar los índices
            cursor.execute("""
                SELECT indexname
                FROM pg_indexes
                WHERE tablename = 'reporte_visualizaciones'
                ORDER BY indexname
            """)

            indices = cursor.fetchall()
            print(f"✅ Índices creados: {len(indices)}")
            for idx in indices:
                print(f"   - {idx[0]}")
        else:
            print("⚠️  Advertencia: No se pudo verificar la tabla")

        print("\n🎉 Migración completada exitosamente en Railway!")
        print("💡 La base de datos de producción está actualizada")

    except psycopg2.errors.DuplicateTable as e:
        conn.rollback()
        print("⚠️  La tabla 'reporte_visualizaciones' ya existe en Railway")
        print("✅ No es necesario aplicar la migración nuevamente")
    except Exception as e:
        conn.rollback()
        print(f"❌ Error al aplicar migración: {e}")
        print(f"   Tipo de error: {type(e).__name__}")
        raise
    finally:
        cursor.close()
        conn.close()
        print("\n🔌 Conexión cerrada")

if __name__ == "__main__":
    print("=" * 60)
    print("  APLICACIÓN DE MIGRACIÓN 004 EN RAILWAY (PRODUCCIÓN)")
    print("=" * 60)
    print()
    apply_migration()
