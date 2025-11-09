from fastapi import APIRouter, HTTPException, status
from ..models.schemas import LoginRequest, LoginResponse
from ..config.database import get_db
import hashlib

router = APIRouter(prefix="/auth", tags=["auth"])

def hash_password(password: str) -> str:
    """Hash de contraseña usando SHA-256."""
    return hashlib.sha256(password.encode()).hexdigest()

@router.post("/login", response_model=LoginResponse)
def login(credentials: LoginRequest):
    """
    Endpoint de login que verifica las credenciales y devuelve el rol del usuario.

    La lógica determina:
    - Si el correo existe en la base de datos
    - Si la contraseña es correcta
    - El rol del usuario (profesor, alumno, admin)
    - La URL de redirección correspondiente
    """
    with get_db() as conn:
        cursor = conn.cursor()

        # Buscar usuario por email
        cursor.execute(
            "SELECT id, email, password_hash, rol FROM usuario WHERE email = %s",
            (credentials.email,)
        )
        user = cursor.fetchone()

        # Verificar si el usuario existe
        if not user:
            return LoginResponse(
                success=False,
                message="Correo no registrado en el sistema"
            )

        # Verificar contraseña
        password_hashed = hash_password(credentials.password)
        if password_hashed != user['password_hash']:
            return LoginResponse(
                success=False,
                message="Contraseña incorrecta"
            )

        # Determinar URL de redirección según el rol
        rol = user['rol']
        redirect_urls = {
            'alumno': '/alumno',
            'profesor': '/asignaturas',
            'admin': '/admin'  # Por si acaso tengas un panel de admin
        }

        redirect_url = redirect_urls.get(rol, '/')

        return LoginResponse(
            success=True,
            rol=rol,
            redirect_url=redirect_url,
            message=f"Login exitoso como {rol}"
        )
