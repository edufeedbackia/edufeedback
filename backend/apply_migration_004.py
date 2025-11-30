#!/usr/bin/env python3
"""
Script para aplicar la migración 004: Sistema de Visualizaciones de Reportes
"""

import psycopg2
import os
from dotenv import load_dotenv

load_dotenv()

def apply_migration():
    """Aplica la migración 004"""

    # Conectar a la base de datos
    database_url = os.getenv("DATABASE_URL")
    conn = psycopg2.connect(database_url)
    cursor = conn.cursor()

    try:
        print("📋 Aplicando migración 004: Sistema de Visualizaciones de Reportes...")

        # Leer el archivo de migración
        with open('migrations/004_add_reporte_visualizaciones.sql', 'r') as f:
            sql = f.read()

        # Ejecutar la migración
        cursor.execute(sql)
        conn.commit()

        print("✅ Migración 004 aplicada exitosamente!")

        # Verificar que la tabla se creó
        cursor.execute("""
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            AND table_name = 'reporte_visualizaciones'
        """)

        if cursor.fetchone():
            print("✅ Tabla 'reporte_visualizaciones' creada correctamente")
        else:
            print("⚠️  Advertencia: No se pudo verificar la tabla")

    except Exception as e:
        conn.rollback()
        print(f"❌ Error al aplicar migración: {e}")
        raise
    finally:
        cursor.close()
        conn.close()

if __name__ == "__main__":
    apply_migration()
