from fastapi import APIRouter, HTTPException, status, Request, Depends, BackgroundTasks
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
from ..models.schemas import LoginRequest, LoginResponse, RegistroConTokenRequest, RegistroConTokenResponse, SolicitarRecuperacionRequest, SolicitarRecuperacionResponse, ResetearPasswordRequest, ResetearPasswordResponse
from ..config.database import get_db
from ..services.email_service import enviar_bienvenida, enviar_recuperacion_password
from ..utils.password import hash_password, verify_password, needs_upgrade
from ..utils.jwt import create_token
from datetime import datetime, timezone
import psycopg2.errors

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/login", response_model=LoginResponse)
@limiter.limit("10/minute")
def login(request: Request, credentials: LoginRequest):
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

        # Buscar usuario por email (normalizado a minúsculas)
        cursor.execute(
            "SELECT id, email, password_hash, rol FROM usuario WHERE email = %s",
            (credentials.email.lower(),)
        )
        user = cursor.fetchone()

        # Verificar si el usuario existe
        if not user:
            return LoginResponse(
                success=False,
                message="Correo no registrado en el sistema"
            )

        # Verificar contraseña (soporta bcrypt y SHA-256 legacy)
        if not verify_password(credentials.password, user['password_hash']):
            return LoginResponse(
                success=False,
                message="Contraseña incorrecta"
            )

        # Migrar hash SHA-256 legacy a bcrypt en el login exitoso
        if needs_upgrade(user['password_hash']):
            cursor.execute(
                "UPDATE usuario SET password_hash = %s WHERE id = %s",
                (hash_password(credentials.password), user['id'])
            )
            conn.commit()

        # Determinar URL de redirección según el rol
        rol = user['rol']
        redirect_urls = {
            'alumno': '/alumno',
            'profesor': '/asignaturas',
            'admin': '/admin'  # Por si acaso tengas un panel de admin
        }

        redirect_url = redirect_urls.get(rol, '/')

        token = create_token(user_id=user['id'], email=user['email'], rol=rol)

        return LoginResponse(
            success=True,
            rol=rol,
            redirect_url=redirect_url,
            message=f"Login exitoso como {rol}",
            token=token
        )

@router.post("/registro-con-token", response_model=RegistroConTokenResponse, status_code=status.HTTP_201_CREATED)
def registro_con_token(registro: RegistroConTokenRequest):
    """
    Registra un nuevo alumno usando un token de invitación.

    1. Valida el token (existe, no usado, no expirado)
    2. Crea usuario en tabla usuario
    3. Crea alumno en tabla alumno
    4. Matricula en la asignatura
    5. Marca la invitación como usada
    """
    with get_db() as conn:
        cursor = conn.cursor()

        try:
            # 1. Validar token
            cursor.execute("""
                SELECT id, correo, asignatura_id, usado, fecha_expiracion
                FROM invitaciones_pendientes
                WHERE token = %s
            """, (registro.token,))

            invitacion = cursor.fetchone()

            if not invitacion:
                raise HTTPException(status_code=404, detail="Token inválido")

            if invitacion['usado']:
                raise HTTPException(status_code=400, detail="Esta invitación ya fue usada")

            # Verificar expiración
            if invitacion['fecha_expiracion'] < datetime.utcnow():
                raise HTTPException(status_code=400, detail="Esta invitación ha expirado")

            correo = invitacion['correo'].lower()
            asignatura_id = invitacion['asignatura_id']
            invitacion_id = invitacion['id']

            # 2. Verificar que el correo no esté ya registrado
            cursor.execute("SELECT id FROM usuario WHERE email = %s", (correo,))
            if cursor.fetchone():
                raise HTTPException(
                    status_code=400,
                    detail="Este correo ya está registrado. Por favor inicia sesión."
                )

            # 3. Crear usuario
            password_hashed = hash_password(registro.password)
            cursor.execute(
                "INSERT INTO usuario (email, password_hash, rol) VALUES (%s, %s, %s) RETURNING id",
                (correo, password_hashed, 'alumno')
            )
            usuario_id = cursor.fetchone()['id']

            # 4. Crear alumno
            cursor.execute(
                "INSERT INTO alumno (nombre, correo, usuario_id) VALUES (%s, %s, %s) RETURNING id",
                (registro.nombre, correo, usuario_id)
            )
            alumno_id = cursor.fetchone()['id']

            # 5. Matricular en la asignatura
            try:
                cursor.execute(
                    "INSERT INTO alumno_asignatura (alumno_id, asignatura_id) VALUES (%s, %s)",
                    (alumno_id, asignatura_id)
                )
            except psycopg2.errors.UniqueViolation:
                # El alumno ya está matriculado (no debería pasar, pero por seguridad)
                conn.rollback()
                raise HTTPException(
                    status_code=400,
                    detail="Ya estás matriculado en esta asignatura. Por favor inicia sesión."
                )
            except psycopg2.errors.ForeignKeyViolation as e:
                conn.rollback()
                raise HTTPException(
                    status_code=400,
                    detail=f"Error de integridad al matricular: La asignatura podría haber sido eliminada. {str(e)}"
                )

            # 6. Marcar invitación como usada
            cursor.execute(
                "UPDATE invitaciones_pendientes SET usado = TRUE, fecha_uso = NOW() WHERE id = %s",
                (invitacion_id,)
            )

            # 7. Obtener nombre de la asignatura para el correo
            cursor.execute("SELECT nombre FROM asignatura WHERE id = %s", (asignatura_id,))
            asignatura = cursor.fetchone()
            asignatura_nombre = asignatura['nombre'] if asignatura else "tu asignatura"

            conn.commit()

            # 8. Enviar correo de bienvenida (no bloquear si falla)
            try:
                enviar_bienvenida(
                    correo=correo,
                    alumno_nombre=registro.nombre,
                    asignatura_nombre=asignatura_nombre
                )
            except Exception as e:
                # Log el error pero no falla el registro
                print(f"No se pudo enviar correo de bienvenida a {correo}: {str(e)}")

            return RegistroConTokenResponse(
                success=True,
                message="Registro exitoso. Ya puedes iniciar sesión.",
                alumno_id=alumno_id,
                asignatura_id=asignatura_id
            )

        except HTTPException:
            conn.rollback()
            raise
        except psycopg2.errors.UniqueViolation as e:
            conn.rollback()
            # Puede ser duplicate email en usuario o alumno
            raise HTTPException(
                status_code=400,
                detail="Este correo ya está registrado. Por favor inicia sesión."
            )
        except Exception as e:
            conn.rollback()
            raise HTTPException(status_code=400, detail=f"Error al registrar: {str(e)}")


@router.post("/solicitar-recuperacion", response_model=SolicitarRecuperacionResponse)
@limiter.limit("5/minute")
def solicitar_recuperacion(request: Request, datos: SolicitarRecuperacionRequest, background_tasks: BackgroundTasks):
    """
    Solicita recuperación de contraseña. Envía un email con token si el correo existe.
    Por seguridad, siempre responde con éxito (no revela si el correo existe o no).
    """
    import uuid
    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("SELECT id FROM usuario WHERE email = %s", (datos.email.lower(),))
        usuario = cursor.fetchone()

        if usuario:
            token = str(uuid.uuid4())
            cursor.execute(
                """INSERT INTO password_reset_tokens (email, token)
                   VALUES (%s, %s)""",
                (datos.email.lower(), token)
            )
            conn.commit()

            background_tasks.add_task(
                enviar_recuperacion_password,
                correo=datos.email.lower(),
                token=token
            )

    return SolicitarRecuperacionResponse(
        success=True,
        message="Si el correo está registrado, recibirás un enlace para restablecer tu contraseña."
    )


@router.post("/resetear-password", response_model=ResetearPasswordResponse)
def resetear_password(datos: ResetearPasswordRequest):
    """
    Restablece la contraseña usando un token válido.
    """
    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("""
            SELECT id, email, usado, fecha_expiracion
            FROM password_reset_tokens
            WHERE token = %s
        """, (datos.token,))
        reset = cursor.fetchone()

        if not reset:
            raise HTTPException(status_code=400, detail="Token inválido o expirado")

        if reset['usado']:
            raise HTTPException(status_code=400, detail="Este enlace ya fue utilizado")

        from datetime import datetime
        if reset['fecha_expiracion'] < datetime.utcnow():
            raise HTTPException(status_code=400, detail="Este enlace ha expirado. Solicita uno nuevo.")

        nuevo_hash = hash_password(datos.nueva_password)
        cursor.execute(
            "UPDATE usuario SET password_hash = %s WHERE email = %s",
            (nuevo_hash, reset['email'])
        )
        cursor.execute(
            "UPDATE password_reset_tokens SET usado = TRUE WHERE id = %s",
            (reset['id'],)
        )
        conn.commit()

    return ResetearPasswordResponse(
        success=True,
        message="Contraseña actualizada exitosamente. Ya puedes iniciar sesión."
    )
