from fastapi import APIRouter, HTTPException, status
from typing import List
from ..models.schemas import UsuarioCreate, UsuarioResponse
from ..config.database import get_db
import hashlib

router = APIRouter(prefix="/usuarios", tags=["usuarios"])

def hash_password(password: str) -> str:
    """Hash de contraseña usando SHA-256."""
    return hashlib.sha256(password.encode()).hexdigest()

@router.post("/", response_model=UsuarioResponse, status_code=status.HTTP_201_CREATED)
def crear_usuario(usuario: UsuarioCreate):
    """Crear un nuevo usuario."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO usuario (email, password_hash, rol) VALUES (%s, %s, %s) RETURNING id",
                (usuario.email.lower(), hash_password(usuario.password), usuario.rol)
            )
            usuario_id = cursor.fetchone()['id']
            cursor.execute("SELECT * FROM usuario WHERE id = %s", (usuario_id,))
            row = cursor.fetchone()
            return dict(row)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al crear usuario: {str(e)}")

@router.get("/", response_model=List[UsuarioResponse])
def listar_usuarios():
    """Obtener todos los usuarios."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, email, rol, creado_en FROM usuario")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/{usuario_id}", response_model=UsuarioResponse)
def obtener_usuario(usuario_id: int):
    """Obtener un usuario por ID."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT id, email, rol, creado_en FROM usuario WHERE id = %s", (usuario_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        return dict(row)

@router.delete("/{usuario_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_usuario(usuario_id: int):
    """Eliminar un usuario."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM usuario WHERE id = %s", (usuario_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
