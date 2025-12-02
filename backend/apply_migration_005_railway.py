#!/usr/bin/env python3
"""
Script para aplicar la migración 005 en Railway: Eliminar columna malla
"""

import psycopg2

def aplicar_migracion_railway():
    """Aplica la migración 005 en Railway para eliminar la columna malla"""

    # URL de conexión pública de Railway
    DATABASE_URL = "postgresql://postgres:cwUBDwycTKggHHQzddaxYLsKWgzrjnVG@mainline.proxy.rlwy.net:41393/railway"

    print("🔄 Conectando a Railway PostgreSQL...")
    print(f"📍 Host: mainline.proxy.rlwy.net:41393")
    print()

    try:
        # Conectar a la base de datos
        conn = psycopg2.connect(DATABASE_URL)
        cursor = conn.cursor()

        print("✅ Conexión establecida con Railway")
        print("🔄 Aplicando migración 005: Eliminar columna 'malla'...")

        # Leer el archivo de migración
        with open('migrations/005_remove_malla_column.sql', 'r') as f:
            sql = f.read()

        # Ejecutar la migración
        cursor.execute(sql)
        conn.commit()

        print("✅ Migración 005 aplicada exitosamente en Railway")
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

        # Mostrar estructura actual de la tabla alumno
        print("\n📋 Estructura actual de la tabla alumno:")
        cursor.execute("""
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_name = 'alumno'
            ORDER BY ordinal_position
        """)

        columns = cursor.fetchall()
        for col in columns:
            nullable = "NULL" if col[2] == "YES" else "NOT NULL"
            print(f"  - {col[0]}: {col[1]} ({nullable})")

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
    print("=" * 70)
    print("MIGRACIÓN 005 RAILWAY: Eliminar columna 'malla' de tabla alumno")
    print("=" * 70)
    print()

    if aplicar_migracion_railway():
        print()
        print("=" * 70)
        print("✅ MIGRACIÓN EN RAILWAY COMPLETADA")
        print("=" * 70)
    else:
        print()
        print("=" * 70)
        print("❌ MIGRACIÓN EN RAILWAY FALLIDA")
        print("=" * 70)
        exit(1)
