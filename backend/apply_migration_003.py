#!/usr/bin/env python3
"""
Script para aplicar la migración 003 (agregar hora_termino a evaluaciones)
"""
import psycopg2
import os
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    print("❌ Error: DATABASE_URL no está configurada en el archivo .env")
    exit(1)

print(f"📊 Conectando a la base de datos...")

try:
    # Conectar a la base de datos
    conn = psycopg2.connect(DATABASE_URL)
    cursor = conn.cursor()

    print("✅ Conexión exitosa")

    # Leer el archivo de migración
    with open('migrations/003_add_hora_termino_evaluacion.sql', 'r') as f:
        migration_sql = f.read()

    print("📝 Aplicando migración 003: Agregar hora_termino a evaluaciones...")

    # Ejecutar la migración
    cursor.execute(migration_sql)
    conn.commit()

    print("✅ Migración aplicada exitosamente")

    # Verificar que la columna se haya agregado
    cursor.execute("""
        SELECT column_name, data_type
        FROM information_schema.columns
        WHERE table_name = 'evaluacion' AND column_name = 'hora_termino'
    """)
    result = cursor.fetchone()

    if result:
        print(f"✅ Verificación: Columna 'hora_termino' agregada correctamente (tipo: {result[1]})")
    else:
        print("⚠️ Advertencia: No se pudo verificar la columna 'hora_termino'")

    cursor.close()
    conn.close()

    print("\n🎉 ¡Migración completada exitosamente!")
    print("\nAhora puedes usar el campo 'hora_termino' en las evaluaciones.")

except psycopg2.Error as e:
    print(f"❌ Error de base de datos: {e}")
    exit(1)
except FileNotFoundError:
    print("❌ Error: No se encontró el archivo de migración migrations/003_add_hora_termino_evaluacion.sql")
    exit(1)
except Exception as e:
    print(f"❌ Error inesperado: {e}")
    exit(1)
