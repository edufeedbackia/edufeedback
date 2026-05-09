#!/usr/bin/env python3
"""
Script para aplicar la migración 008 en Railway: Tabla password_reset_tokens
"""

import psycopg2

def aplicar_migracion_railway():
    DATABASE_URL = "postgresql://postgres:cwUBDwycTKggHHQzddaxYLsKWgzrjnVG@mainline.proxy.rlwy.net:41393/railway"

    print("🔄 Conectando a Railway PostgreSQL...")
    print(f"📍 Host: mainline.proxy.rlwy.net:41393")
    print()

    try:
        conn = psycopg2.connect(DATABASE_URL)
        cursor = conn.cursor()

        print("✅ Conexión establecida con Railway")
        print("🔄 Aplicando migración 008: Crear tabla password_reset_tokens...")

        with open('migrations/008_add_password_reset_tokens.sql', 'r') as f:
            sql = f.read()

        cursor.execute(sql)
        conn.commit()

        print("✅ Migración 008 aplicada exitosamente en Railway")

        # Verificar que la tabla fue creada
        cursor.execute("""
            SELECT column_name, data_type
            FROM information_schema.columns
            WHERE table_name = 'password_reset_tokens'
            ORDER BY ordinal_position
        """)
        columns = cursor.fetchall()

        print("\n📋 Estructura de la tabla password_reset_tokens:")
        for col in columns:
            print(f"  - {col[0]}: {col[1]}")

        cursor.close()
        conn.close()
        return True

    except psycopg2.Error as e:
        print(f"❌ Error de base de datos: {e}")
        return False
    except FileNotFoundError:
        print("❌ Error: No se encontró el archivo de migración 008_add_password_reset_tokens.sql")
        return False
    except Exception as e:
        print(f"❌ Error inesperado: {e}")
        return False

if __name__ == "__main__":
    print("=" * 70)
    print("MIGRACIÓN 008 RAILWAY: Crear tabla password_reset_tokens")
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
