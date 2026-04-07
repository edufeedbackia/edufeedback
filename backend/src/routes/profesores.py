from fastapi import APIRouter, HTTPException, status
from typing import List
from ..models.schemas import ProfesorCreate, ProfesorResponse
from ..config.database import get_db

router = APIRouter(prefix="/profesores", tags=["profesores"])

@router.post("/", response_model=ProfesorResponse, status_code=status.HTTP_201_CREATED)
def crear_profesor(profesor: ProfesorCreate):
    """Crear un nuevo profesor."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO profesor (usuario_id, nombre, correo) VALUES (%s, %s, %s) RETURNING id",
                (profesor.usuario_id, profesor.nombre, profesor.correo.lower())
            )
            profesor_id = cursor.fetchone()['id']
            cursor.execute("SELECT * FROM profesor WHERE id = %s", (profesor_id,))
            row = cursor.fetchone()
            return dict(row)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al crear profesor: {str(e)}")

@router.get("/", response_model=List[ProfesorResponse])
def listar_profesores():
    """Obtener todos los profesores."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM profesor")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/{profesor_id}", response_model=ProfesorResponse)
def obtener_profesor(profesor_id: int):
    """Obtener un profesor por ID."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM profesor WHERE id = %s", (profesor_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Profesor no encontrado")
        return dict(row)

@router.put("/{profesor_id}", response_model=ProfesorResponse)
def actualizar_profesor(profesor_id: int, profesor: ProfesorCreate):
    """Actualizar un profesor."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE profesor SET nombre = %s, correo = %s, usuario_id = %s WHERE id = %s",
            (profesor.nombre, profesor.correo.lower(), profesor.usuario_id, profesor_id)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Profesor no encontrado")
        cursor.execute("SELECT * FROM profesor WHERE id = %s", (profesor_id,))
        row = cursor.fetchone()
        return dict(row)

@router.delete("/{profesor_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_profesor(profesor_id: int):
    """Eliminar un profesor."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM profesor WHERE id = %s", (profesor_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Profesor no encontrado")

@router.get("/por-correo/{email}", response_model=ProfesorResponse)
def obtener_profesor_por_correo(email: str):
    """Obtener un profesor por su email."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM profesor WHERE correo = %s", (email.lower(),))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Profesor no encontrado")
        return dict(row)

@router.get("/{profesor_id}/asignaturas")
def obtener_asignaturas_profesor(profesor_id: int):
    """Obtener las asignaturas de un profesor."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT a.* FROM asignatura a
            INNER JOIN profesor_asignatura pa ON a.id = pa.asignatura_id
            WHERE pa.profesor_id = %s
        """, (profesor_id,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/email/{email}/asignaturas")
def obtener_asignaturas_por_email(email: str):
    """Obtener las asignaturas de un profesor por su email."""
    with get_db() as conn:
        cursor = conn.cursor()
        # Primero buscar el profesor por email (normalizado a minúsculas)
        cursor.execute("SELECT id FROM profesor WHERE correo = %s", (email.lower(),))
        profesor = cursor.fetchone()

        if not profesor:
            raise HTTPException(status_code=404, detail="Profesor no encontrado")

        profesor_id = profesor['id']

        # Luego obtener sus asignaturas
        cursor.execute("""
            SELECT a.id, a.nombre, a.seccion, a.carrera
            FROM asignatura a
            INNER JOIN profesor_asignatura pa ON a.id = pa.asignatura_id
            WHERE pa.profesor_id = %s
        """, (profesor_id,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
