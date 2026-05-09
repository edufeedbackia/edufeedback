"""
Rutas exclusivas para el panel de administración.
Solo accesibles por usuarios con rol 'admin'.
"""
from fastapi import APIRouter, HTTPException, Depends
from ..config.database import get_db
from ..utils.jwt import get_current_user
from ..utils.password import hash_password
from pydantic import BaseModel, EmailStr, Field

router = APIRouter(prefix="/admin", tags=["admin"])


def require_admin(current_user: dict = Depends(get_current_user)):
    if current_user.get("rol") != "admin":
        raise HTTPException(status_code=403, detail="Acceso denegado")
    return current_user


# ─── Schemas ────────────────────────────────────────────────────────────────

class CrearProfesorRequest(BaseModel):
    nombre: str
    correo: EmailStr
    password: str = Field(..., min_length=6)


# ─── Profesores ─────────────────────────────────────────────────────────────

@router.get("/profesores")
def listar_profesores(_=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT p.id, p.nombre, p.correo, p.usuario_id,
                   COUNT(DISTINCT pa.asignatura_id) AS total_asignaturas
            FROM profesor p
            LEFT JOIN profesor_asignatura pa ON p.id = pa.profesor_id
            GROUP BY p.id, p.nombre, p.correo, p.usuario_id
            ORDER BY p.nombre
        """)
        return [dict(row) for row in cursor.fetchall()]


@router.post("/profesores", status_code=201)
def crear_profesor(datos: CrearProfesorRequest, _=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            # Verificar que el correo no esté en uso
            cursor.execute("SELECT id FROM usuario WHERE email = %s", (datos.correo.lower(),))
            if cursor.fetchone():
                raise HTTPException(status_code=400, detail="El correo ya está registrado")

            # Crear usuario
            cursor.execute(
                "INSERT INTO usuario (email, password_hash, rol) VALUES (%s, %s, 'profesor') RETURNING id",
                (datos.correo.lower(), hash_password(datos.password))
            )
            usuario_id = cursor.fetchone()["id"]

            # Crear profesor
            cursor.execute(
                "INSERT INTO profesor (nombre, correo, usuario_id) VALUES (%s, %s, %s) RETURNING id",
                (datos.nombre, datos.correo.lower(), usuario_id)
            )
            profesor_id = cursor.fetchone()["id"]
            conn.commit()

            return {"success": True, "profesor_id": profesor_id, "usuario_id": usuario_id}
        except HTTPException:
            conn.rollback()
            raise
        except Exception as e:
            conn.rollback()
            raise HTTPException(status_code=400, detail=f"Error al crear profesor: {str(e)}")


@router.delete("/profesores/{profesor_id}", status_code=204)
def eliminar_profesor(profesor_id: int, _=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT usuario_id FROM profesor WHERE id = %s", (profesor_id,))
        profesor = cursor.fetchone()
        if not profesor:
            raise HTTPException(status_code=404, detail="Profesor no encontrado")

        cursor.execute("DELETE FROM profesor WHERE id = %s", (profesor_id,))
        if profesor["usuario_id"]:
            cursor.execute("DELETE FROM usuario WHERE id = %s", (profesor["usuario_id"],))
        conn.commit()


# ─── Alumnos ─────────────────────────────────────────────────────────────────

@router.get("/alumnos")
def listar_alumnos(_=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT a.id, a.nombre, a.correo,
                   COUNT(DISTINCT aa.asignatura_id) AS total_asignaturas
            FROM alumno a
            LEFT JOIN alumno_asignatura aa ON a.id = aa.alumno_id
            GROUP BY a.id, a.nombre, a.correo
            ORDER BY a.nombre
        """)
        return [dict(row) for row in cursor.fetchall()]


@router.delete("/alumnos/{alumno_id}", status_code=204)
def eliminar_alumno(alumno_id: int, _=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT usuario_id FROM alumno WHERE id = %s", (alumno_id,))
        alumno = cursor.fetchone()
        if not alumno:
            raise HTTPException(status_code=404, detail="Alumno no encontrado")

        cursor.execute("DELETE FROM alumno WHERE id = %s", (alumno_id,))
        if alumno["usuario_id"]:
            cursor.execute("DELETE FROM usuario WHERE id = %s", (alumno["usuario_id"],))
        conn.commit()


# ─── Asignaturas ─────────────────────────────────────────────────────────────

@router.get("/asignaturas")
def listar_asignaturas(_=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT a.id, a.nombre, a.codigo, a.seccion, a.carrera,
                   p.nombre AS profesor_nombre, p.correo AS profesor_correo,
                   COUNT(DISTINCT aa.alumno_id) AS total_alumnos,
                   COUNT(DISTINCT e.id) AS total_evaluaciones
            FROM asignatura a
            LEFT JOIN profesor_asignatura pa ON a.id = pa.asignatura_id
            LEFT JOIN profesor p ON pa.profesor_id = p.id
            LEFT JOIN alumno_asignatura aa ON a.id = aa.asignatura_id
            LEFT JOIN evaluacion e ON a.id = e.asignatura_id
            GROUP BY a.id, a.nombre, a.codigo, a.seccion, a.carrera, p.nombre, p.correo
            ORDER BY a.nombre
        """)
        return [dict(row) for row in cursor.fetchall()]


@router.delete("/asignaturas/{asignatura_id}", status_code=204)
def eliminar_asignatura(asignatura_id: int, _=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM asignatura WHERE id = %s", (asignatura_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Asignatura no encontrada")
        conn.commit()


# ─── Invitaciones ────────────────────────────────────────────────────────────

@router.get("/invitaciones")
def listar_invitaciones(_=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT ip.id, ip.correo, ip.usado, ip.fecha_invitacion, ip.fecha_expiracion,
                   ip.invitado_por, a.nombre AS asignatura_nombre, a.id AS asignatura_id
            FROM invitaciones_pendientes ip
            INNER JOIN asignatura a ON ip.asignatura_id = a.id
            WHERE ip.usado = FALSE
            ORDER BY ip.fecha_invitacion DESC
        """)
        return [dict(row) for row in cursor.fetchall()]


@router.delete("/invitaciones/{invitacion_id}", status_code=204)
def cancelar_invitacion(invitacion_id: int, _=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM invitaciones_pendientes WHERE id = %s AND usado = FALSE", (invitacion_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Invitación no encontrada o ya usada")
        conn.commit()


# ─── Evaluaciones ────────────────────────────────────────────────────────────

@router.get("/evaluaciones")
def listar_evaluaciones(_=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT e.id, e.nombre, e.fecha, e.hora, e.hora_termino, e.visible,
                   a.nombre AS asignatura_nombre, a.id AS asignatura_id,
                   p.nombre AS profesor_nombre,
                   COUNT(DISTINCT ae.alumno_id) AS total_respuestas
            FROM evaluacion e
            INNER JOIN asignatura a ON e.asignatura_id = a.id
            LEFT JOIN profesor_asignatura pa ON a.id = pa.asignatura_id
            LEFT JOIN profesor p ON pa.profesor_id = p.id
            LEFT JOIN alumno_evaluacion ae ON e.id = ae.evaluacion_id
            GROUP BY e.id, e.nombre, e.fecha, e.hora, e.hora_termino, e.visible,
                     a.nombre, a.id, p.nombre
            ORDER BY e.fecha DESC, e.hora DESC
        """)
        return [dict(row) for row in cursor.fetchall()]


@router.delete("/evaluaciones/{evaluacion_id}", status_code=204)
def eliminar_evaluacion(evaluacion_id: int, _=Depends(require_admin)):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM evaluacion WHERE id = %s", (evaluacion_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")
        conn.commit()
