from fastapi import APIRouter, HTTPException, status
from typing import List
from ..models.schemas import AlumnoCreate, AlumnoResponse
from ..config.database import get_db

router = APIRouter(prefix="/alumnos", tags=["alumnos"])

@router.post("/", response_model=AlumnoResponse, status_code=status.HTTP_201_CREATED)
def crear_alumno(alumno: AlumnoCreate):
    """Crear un nuevo alumno."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO alumno (usuario_id, nombre, correo, malla) VALUES (%s, %s, %s, %s) RETURNING id",
                (alumno.usuario_id, alumno.nombre, alumno.correo, alumno.malla)
            )
            alumno_id = cursor.fetchone()['id']
            cursor.execute("SELECT * FROM alumno WHERE id = %s", (alumno_id,))
            row = cursor.fetchone()
            return dict(row)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al crear alumno: {str(e)}")

@router.get("/", response_model=List[AlumnoResponse])
def listar_alumnos():
    """Obtener todos los alumnos."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM alumno")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/correo/{correo}")
def obtener_alumno_por_correo(correo: str):
    """Obtener un alumno por correo."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM alumno WHERE correo = %s", (correo,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Alumno no encontrado")
        return dict(row)

@router.get("/{alumno_id}", response_model=AlumnoResponse)
def obtener_alumno(alumno_id: int):
    """Obtener un alumno por ID."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM alumno WHERE id = %s", (alumno_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Alumno no encontrado")
        return dict(row)

@router.put("/{alumno_id}", response_model=AlumnoResponse)
def actualizar_alumno(alumno_id: int, alumno: AlumnoCreate):
    """Actualizar un alumno."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE alumno SET nombre = %s, correo = %s, malla = %s, usuario_id = %s WHERE id = %s",
            (alumno.nombre, alumno.correo, alumno.malla, alumno.usuario_id, alumno_id)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Alumno no encontrado")
        cursor.execute("SELECT * FROM alumno WHERE id = %s", (alumno_id,))
        row = cursor.fetchone()
        return dict(row)

@router.delete("/{alumno_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_alumno(alumno_id: int):
    """Eliminar un alumno."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM alumno WHERE id = %s", (alumno_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Alumno no encontrado")

@router.get("/{alumno_id}/asignaturas")
def obtener_asignaturas_alumno(alumno_id: int):
    """Obtener las asignaturas de un alumno."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT a.*, aa.anio, aa.periodo
            FROM asignatura a
            INNER JOIN alumno_asignatura aa ON a.id = aa.asignatura_id
            WHERE aa.alumno_id = %s
        """, (alumno_id,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/{alumno_id}/notas")
def obtener_notas_alumno(alumno_id: int):
    """Obtener todas las notas de un alumno."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT e.nombre as evaluacion, a.nombre as asignatura,
                   ae.nota, e.fecha, e.hora
            FROM alumno_evaluacion ae
            INNER JOIN evaluacion e ON ae.evaluacion_id = e.id
            INNER JOIN asignatura a ON e.asignatura_id = a.id
            WHERE ae.alumno_id = %s
            ORDER BY e.fecha DESC, e.hora DESC
        """, (alumno_id,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/{alumno_id}/evaluaciones/pendientes")
def obtener_evaluaciones_pendientes(alumno_id: int):
    """Obtener las evaluaciones pendientes (no rendidas) del alumno."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT
                e.id as evaluacion_id,
                e.nombre as evaluacion_nombre,
                e.fecha,
                e.hora,
                a.id as asignatura_id,
                a.nombre as asignatura_nombre
            FROM evaluacion e
            INNER JOIN asignatura a ON e.asignatura_id = a.id
            INNER JOIN alumno_asignatura aa ON a.id = aa.asignatura_id
            LEFT JOIN alumno_evaluacion ae ON e.id = ae.evaluacion_id AND ae.alumno_id = %s
            WHERE aa.alumno_id = %s
            AND ae.nota IS NULL
            ORDER BY e.fecha ASC, e.hora ASC
        """, (alumno_id, alumno_id))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/{alumno_id}/asignaturas/{asignatura_id}/evaluaciones")
def obtener_evaluaciones_asignatura_alumno(alumno_id: int, asignatura_id: int):
    """Obtener todas las evaluaciones de una asignatura específica del alumno, con su estado."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT
                e.id as evaluacion_id,
                e.nombre as evaluacion_nombre,
                e.fecha,
                e.hora,
                ae.nota,
                CASE
                    WHEN ae.nota IS NOT NULL THEN 1
                    ELSE 0
                END as completada
            FROM evaluacion e
            LEFT JOIN alumno_evaluacion ae ON e.id = ae.evaluacion_id AND ae.alumno_id = %s
            WHERE e.asignatura_id = %s
            ORDER BY e.fecha DESC, e.hora DESC
        """, (alumno_id, asignatura_id))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
