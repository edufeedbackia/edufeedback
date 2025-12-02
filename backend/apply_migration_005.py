#!/usr/bin/env python3
"""
Script para aplicar la migración 005: Eliminar columna malla
"""

import psycopg2
from dotenv import load_dotenv
import os

# Cargar variables de entorno
load_dotenv()

def aplicar_migracion():
    """Aplica la migración 005 para eliminar la columna malla"""

    # Obtener URL de base de datos
    database_url = os.getenv('DATABASE_URL')

    if not database_url:
        print("❌ ERROR: DATABASE_URL no está configurada en .env")
        return False

    print("🔄 Conectando a la base de datos...")

    try:
        # Conectar a la base de datos
        conn = psycopg2.connect(database_url)
        cursor = conn.cursor()

        print("✅ Conexión establecida")
        print("🔄 Aplicando migración 005: Eliminar columna 'malla'...")

        # Leer el archivo de migración
        with open('migrations/005_remove_malla_column.sql', 'r') as f:
            sql = f.read()

        # Ejecutar la migración
        cursor.execute(sql)
        conn.commit()

        print("✅ Migración 005 aplicada exitosamente")
        print("✅ Columna 'malla' eliminada de la tabla alumno")

        # Verificar que la columna fue eliminada
        cursor.execute("""
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'alumno' AND column_name = 'malla'
        """)

        result = cursor.fetchone()

        if result is None:
            print("✅ Verificación: Columna 'malla' no existe en la tabla alumno")
        else:
            print("⚠️  Advertencia: La columna 'malla' todavía existe")

        cursor.close()
        conn.close()

        return True

    except psycopg2.Error as e:
        print(f"❌ Error de base de datos: {e}")
        return False
    except FileNotFoundError:
        print("❌ Error: No se encontró el archivo de migración 005_remove_malla_column.sql")
        return False
    except Exception as e:
        print(f"❌ Error inesperado: {e}")
        return False

if __name__ == "__main__":
    print("=" * 60)
    print("MIGRACIÓN 005: Eliminar columna 'malla' de tabla alumno")
    print("=" * 60)
    print()

    if aplicar_migracion():
        print()
        print("=" * 60)
        print("✅ MIGRACIÓN COMPLETADA")
        print("=" * 60)
    else:
        print()
        print("=" * 60)
        print("❌ MIGRACIÓN FALLIDA")
        print("=" * 60)
        exit(1)
