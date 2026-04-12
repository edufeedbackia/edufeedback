from fastapi import APIRouter, HTTPException, status
from typing import List
from ..models.schemas import AsignaturaCreate, AsignaturaCreateComplete, AsignaturaResponse, ProfesorAsignaturaCreate, AlumnoAsignaturaCreate
from ..config.database import get_db
from ..services.email_service import enviar_invitacion_asignatura
from ..services import google_drive_service, pinecone_indexer
import re
import uuid

router = APIRouter(prefix="/asignaturas", tags=["asignaturas"])

@router.post("/", response_model=AsignaturaResponse, status_code=status.HTTP_201_CREATED)
def crear_asignatura(asignatura: AsignaturaCreate):
    """Crear una nueva asignatura."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO asignatura (nombre, codigo, descripcion, seccion, carrera, porcentaje_aprobacion) VALUES (%s, %s, %s, %s, %s, %s) RETURNING id",
                (asignatura.nombre, asignatura.codigo, asignatura.descripcion, asignatura.seccion, asignatura.carrera, asignatura.porcentaje_aprobacion)
            )
            asignatura_id = cursor.fetchone()['id']
            cursor.execute("SELECT * FROM asignatura WHERE id = %s", (asignatura_id,))
            row = cursor.fetchone()
            return dict(row)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al crear asignatura: {str(e)}")

@router.post("/crear-completa", status_code=status.HTTP_201_CREATED)
def crear_asignatura_completa(asignatura: AsignaturaCreateComplete, profesor_email: str):
    """
    Crear una asignatura completa con profesor asignado e invitación a alumnos.

    - Crea la asignatura
    - Asigna el profesor automáticamente
    - Valida correos de alumnos
    - Invita solo a correos válidos que existan en la BD
    - Envía notificaciones por email
    """
    with get_db() as conn:
        cursor = conn.cursor()

        try:
            # 1. Obtener ID del profesor por su email (normalizado a minúsculas)
            cursor.execute("SELECT id, nombre FROM profesor WHERE correo = %s", (profesor_email.lower(),))
            profesor = cursor.fetchone()

            if not profesor:
                raise HTTPException(status_code=404, detail="Profesor no encontrado")

            profesor_id = profesor['id']
            profesor_nombre = profesor['nombre']

            # 2. Crear la asignatura
            cursor.execute(
                "INSERT INTO asignatura (nombre, codigo, descripcion, seccion, carrera, porcentaje_aprobacion) VALUES (%s, %s, %s, %s, %s, %s) RETURNING id",
                (asignatura.nombre, asignatura.codigo, asignatura.descripcion, asignatura.seccion, asignatura.carrera, asignatura.porcentaje_aprobacion)
            )
            asignatura_id = cursor.fetchone()['id']

            # 3. Asignar el profesor a la asignatura
            cursor.execute(
                "INSERT INTO profesor_asignatura (profesor_id, asignatura_id) VALUES (%s, %s)",
                (profesor_id, asignatura_id)
            )

            # 4. Procesar correos de alumnos (matricular existentes o crear invitaciones)
            alumnos_matriculados = []
            invitaciones_creadas = []
            correos_invalidos = []

            if asignatura.correos_alumnos:
                # Limpiar y separar correos
                correos_raw = [c.strip() for c in asignatura.correos_alumnos.split(',') if c.strip()]

                # Validar formato de email
                email_regex = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'

                for correo in correos_raw:
                    # Normalizar a minúsculas
                    correo = correo.lower()

                    if not re.match(email_regex, correo):
                        correos_invalidos.append(f"{correo} (formato inválido)")
                        continue

                    # Verificar si el alumno existe en la BD
                    cursor.execute("SELECT id, nombre FROM alumno WHERE correo = %s", (correo,))
                    alumno = cursor.fetchone()

                    if alumno:
                        # Alumno existe: matricular directamente
                        try:
                            cursor.execute(
                                "INSERT INTO alumno_asignatura (alumno_id, asignatura_id) VALUES (%s, %s)",
                                (alumno['id'], asignatura_id)
                            )
                            alumnos_matriculados.append({
                                "correo": correo,
                                "nombre": alumno['nombre']
                            })
                        except Exception:
                            # Ya matriculado
                            correos_invalidos.append(f"{correo} (ya matriculado)")
                    else:
                        # Alumno no existe: crear invitación pendiente
                        try:
                            # Generar token único
                            token = str(uuid.uuid4())

                            cursor.execute(
                                """INSERT INTO invitaciones_pendientes
                                   (correo, asignatura_id, token, invitado_por)
                                   VALUES (%s, %s, %s, %s) RETURNING id""",
                                (correo, asignatura_id, token, profesor_email)
                            )

                            invitacion_id = cursor.fetchone()['id']
                            invitaciones_creadas.append({
                                "correo": correo,
                                "token": token
                            })
                        except Exception as e:
                            correos_invalidos.append(f"{correo} (error: {str(e)})")

            # 5. Commit antes de enviar emails
            conn.commit()

            # 6. Enviar invitaciones por correo (fuera de la transacción)
            for invitacion in invitaciones_creadas:
                try:
                    enviar_invitacion_asignatura(
                        correo=invitacion['correo'],
                        token=invitacion['token'],
                        asignatura_nombre=asignatura.nombre,
                        profesor_nombre=profesor_nombre
                    )
                except Exception as e:
                    print(f"⚠ No se pudo enviar email a {invitacion['correo']}: {str(e)}")

            # 8. Obtener la asignatura creada
            cursor.execute("SELECT * FROM asignatura WHERE id = %s", (asignatura_id,))
            asignatura_creada = dict(cursor.fetchone())

            return {
                "success": True,
                "asignatura": asignatura_creada,
                "alumnos_matriculados": len(alumnos_matriculados),
                "invitaciones_creadas": len(invitaciones_creadas),
                "correos_invalidos": correos_invalidos,
                "detalles_matriculados": alumnos_matriculados,
                "detalles_invitaciones": invitaciones_creadas,
                "mensaje": f"Asignatura creada. {len(alumnos_matriculados)} alumnos matriculados, {len(invitaciones_creadas)} invitaciones creadas."
            }

        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al crear asignatura: {str(e)}")

@router.get("/", response_model=List[AsignaturaResponse])
def listar_asignaturas():
    """Obtener todas las asignaturas."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM asignatura")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/{asignatura_id}", response_model=AsignaturaResponse)
def obtener_asignatura(asignatura_id: int):
    """Obtener una asignatura por ID."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM asignatura WHERE id = %s", (asignatura_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Asignatura no encontrada")
        return dict(row)

@router.put("/{asignatura_id}", response_model=AsignaturaResponse)
def actualizar_asignatura(asignatura_id: int, asignatura: AsignaturaCreate):
    """Actualizar una asignatura."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE asignatura SET nombre = %s, codigo = %s, descripcion = %s, seccion = %s, carrera = %s, porcentaje_aprobacion = %s WHERE id = %s",
            (asignatura.nombre, asignatura.codigo, asignatura.descripcion, asignatura.seccion, asignatura.carrera, asignatura.porcentaje_aprobacion, asignatura_id)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Asignatura no encontrada")
        cursor.execute("SELECT * FROM asignatura WHERE id = %s", (asignatura_id,))
        row = cursor.fetchone()
        return dict(row)

@router.delete("/{asignatura_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_asignatura(asignatura_id: int):
    """Eliminar una asignatura junto con su carpeta en Drive y namespace en Pinecone."""
    with get_db() as conn:
        cursor = conn.cursor()

        # Verificar que existe
        cursor.execute("SELECT id FROM asignatura WHERE id = %s", (asignatura_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Asignatura no encontrada")

        # Obtener folder_id de Drive desde los archivos de la asignatura
        cursor.execute(
            "SELECT drive_folder_id FROM archivo_contenido WHERE asignatura_id = %s LIMIT 1",
            (asignatura_id,)
        )
        row = cursor.fetchone()
        drive_folder_id = row['drive_folder_id'] if row else None

        # Eliminar namespace de Pinecone
        try:
            namespace = f"asignatura_{asignatura_id}"
            pinecone_indexer.delete_namespace(namespace)
            print(f"✓ Namespace '{namespace}' eliminado de Pinecone")
        except Exception as e:
            print(f"⚠ No se pudo eliminar namespace de Pinecone: {str(e)}")

        # Eliminar carpeta de Drive
        if drive_folder_id:
            try:
                google_drive_service.eliminar_archivo(drive_folder_id)
                print(f"✓ Carpeta de Drive eliminada (ID: {drive_folder_id})")
            except Exception as e:
                print(f"⚠ No se pudo eliminar carpeta de Drive: {str(e)}")

        # Eliminar de la BD
        cursor.execute("DELETE FROM asignatura WHERE id = %s", (asignatura_id,))

@router.post("/{asignatura_id}/profesores", status_code=status.HTTP_201_CREATED)
def asignar_profesor(asignatura_id: int, relacion: ProfesorAsignaturaCreate):
    """Asignar un profesor a una asignatura."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO profesor_asignatura (profesor_id, asignatura_id) VALUES (%s, %s)",
                (relacion.profesor_id, asignatura_id)
            )
            return {"message": "Profesor asignado exitosamente"}
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al asignar profesor: {str(e)}")

@router.delete("/{asignatura_id}/profesores/{profesor_id}", status_code=status.HTTP_204_NO_CONTENT)
def desasignar_profesor(asignatura_id: int, profesor_id: int):
    """Desasignar un profesor de una asignatura."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM profesor_asignatura WHERE profesor_id = %s AND asignatura_id = %s",
            (profesor_id, asignatura_id)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Relación no encontrada")

@router.post("/{asignatura_id}/alumnos", status_code=status.HTTP_201_CREATED)
def matricular_alumno(asignatura_id: int, relacion: AlumnoAsignaturaCreate):
    """Matricular un alumno en una asignatura."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO alumno_asignatura (alumno_id, asignatura_id, anio, periodo) VALUES (%s, %s, %s, %s)",
                (relacion.alumno_id, asignatura_id, relacion.anio, relacion.periodo)
            )
            return {"message": "Alumno matriculado exitosamente"}
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al matricular alumno: {str(e)}")

@router.delete("/{asignatura_id}/alumnos/{alumno_id}", status_code=status.HTTP_204_NO_CONTENT)
def desmatricular_alumno(asignatura_id: int, alumno_id: int):
    """Desmatricular un alumno de una asignatura."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM alumno_asignatura WHERE alumno_id = %s AND asignatura_id = %s",
            (alumno_id, asignatura_id)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Relación no encontrada")

@router.get("/{asignatura_id}/alumnos")
def listar_alumnos_asignatura(asignatura_id: int):
    """Obtener todos los alumnos de una asignatura."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT a.*, aa.anio, aa.periodo
            FROM alumno a
            INNER JOIN alumno_asignatura aa ON a.id = aa.alumno_id
            WHERE aa.asignatura_id = %s
        """, (asignatura_id,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/{asignatura_id}/profesores")
def listar_profesores_asignatura(asignatura_id: int):
    """Obtener todos los profesores de una asignatura."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT p.*
            FROM profesor p
            INNER JOIN profesor_asignatura pa ON p.id = pa.profesor_id
            WHERE pa.asignatura_id = %s
        """, (asignatura_id,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/{asignatura_id}/evaluaciones")
def listar_evaluaciones_asignatura(asignatura_id: int):
    """Obtener todas las evaluaciones de una asignatura (incluye campo visible)."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT id, nombre, fecha, hora, asignatura_id, visible
            FROM evaluacion
            WHERE asignatura_id = %s
            ORDER BY fecha ASC, hora ASC
        """, (asignatura_id,))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
