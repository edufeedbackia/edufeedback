#!/usr/bin/env python3
"""
Script para crear el usuario administrador en Railway.
"""
import psycopg2
import bcrypt

DATABASE_URL = "postgresql://postgres:cwUBDwycTKggHHQzddaxYLsKWgzrjnVG@mainline.proxy.rlwy.net:41393/railway"

EMAIL = "benjamin.serrano@uv.cl"
PASSWORD = "asdfghjklñ{}"

def crear_admin():
    print("🔄 Conectando a Railway PostgreSQL...")
    try:
        conn = psycopg2.connect(DATABASE_URL)
        cursor = conn.cursor()
        print("✅ Conexión establecida")

        # Verificar si ya existe
        cursor.execute("SELECT id FROM usuario WHERE email = %s", (EMAIL,))
        if cursor.fetchone():
            print(f"⚠️  El usuario {EMAIL} ya existe")
            cursor.close()
            conn.close()
            return

        # Generar hash bcrypt
        password_hash = bcrypt.hashpw(PASSWORD.encode(), bcrypt.gensalt()).decode()

        # Insertar usuario admin
        cursor.execute(
            "INSERT INTO usuario (email, password_hash, rol) VALUES (%s, %s, 'admin') RETURNING id",
            (EMAIL, password_hash)
        )
        usuario_id = cursor.fetchone()[0]
        conn.commit()

        print(f"✅ Usuario admin creado exitosamente")
        print(f"   ID: {usuario_id}")
        print(f"   Email: {EMAIL}")
        print(f"   Rol: admin")

        cursor.close()
        conn.close()

    except Exception as e:
        print(f"❌ Error: {e}")
        exit(1)

if __name__ == "__main__":
    print("=" * 60)
    print("CREAR USUARIO ADMINISTRADOR")
    print("=" * 60)
    crear_admin()
    print("=" * 60)
