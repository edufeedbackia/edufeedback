import psycopg2
import psycopg2.extras
from contextlib import contextmanager
from typing import Generator
from .settings import DATABASE_URL

@contextmanager
def get_db() -> Generator[psycopg2.extensions.connection, None, None]:
    """Context manager para obtener una conexión a la base de datos PostgreSQL."""
    conn = psycopg2.connect(DATABASE_URL)
    conn.cursor_factory = psycopg2.extras.RealDictCursor  # Para acceder a columnas por nombre
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
