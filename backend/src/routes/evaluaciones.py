from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from ..models.schemas import EvaluacionCreate, EvaluacionResponse, NotaCreate, NotaResponse, EvaluacionHabilitarCreate, EvaluacionSubmitCreate, EvaluacionVisibilidadUpdate
from ..config.database import get_db
from ..services.evaluacion_service import get_chile_time, validar_fecha_hora, corregir_submission, generar_reporte_global
from ..utils.jwt import get_current_user
from datetime import datetime
from zoneinfo import ZoneInfo
import json

router = APIRouter(prefix="/evaluaciones", tags=["evaluaciones"])

CHILE_TZ = ZoneInfo("America/Santiago")


@router.get("/server-time")
def obtener_hora_servidor():
    """Devuelve la hora actual del servidor en zona horaria de Chile."""
    ahora = get_chile_time()
    return {
        "datetime": ahora.isoformat(),
        "timestamp": int(ahora.timestamp() * 1000),
        "timezone": "America/Santiago"
    }


@router.post("/", response_model=EvaluacionResponse, status_code=status.HTTP_201_CREATED)
def crear_evaluacion(evaluacion: EvaluacionCreate, current_user: dict = Depends(get_current_user)):
    """Crear una nueva evaluación."""
    validar_fecha_hora(evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino)

    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO evaluacion (asignatura_id, nombre, fecha, hora, hora_termino) VALUES (%s, %s, %s, %s, %s) RETURNING id",
                (evaluacion.asignatura_id, evaluacion.nombre, evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino)
            )
            evaluacion_id = cursor.fetchone()['id']
            cursor.execute("SELECT * FROM evaluacion WHERE id = %s", (evaluacion_id,))
            return dict(cursor.fetchone())
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al crear evaluación: {str(e)}")


@router.get("/", response_model=List[EvaluacionResponse])
def listar_evaluaciones():
    """Obtener todas las evaluaciones."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM evaluacion ORDER BY fecha DESC, hora DESC")
        return [dict(row) for row in cursor.fetchall()]


@router.get("/{evaluacion_id}", response_model=EvaluacionResponse)
def obtener_evaluacion(evaluacion_id: int):
    """Obtener una evaluación por ID."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM evaluacion WHERE id = %s", (evaluacion_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")
        return dict(row)


@router.get("/{evaluacion_id}/contenido")
def obtener_contenido_evaluacion(evaluacion_id: int):
    """Obtener el contenido completo de una evaluación (preguntas y respuestas correctas)."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT id, nombre, fecha, hora, hora_termino, contenido, respuestas_correctas, asignatura_id FROM evaluacion WHERE id = %s",
            (evaluacion_id,)
        )
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")

        evaluacion_dict = dict(row)
        fecha_str = str(evaluacion_dict['fecha'])
        hora_str = str(evaluacion_dict['hora'])

        fecha_hora_inicio = datetime.strptime(f"{fecha_str} {hora_str}", "%Y-%m-%d %H:%M:%S").replace(tzinfo=CHILE_TZ)
        evaluacion_dict['timestamp_inicio'] = int(fecha_hora_inicio.timestamp() * 1000)

        if evaluacion_dict.get('hora_termino'):
            hora_termino_str = str(evaluacion_dict['hora_termino'])
            fecha_hora_termino = datetime.strptime(f"{fecha_str} {hora_termino_str}", "%Y-%m-%d %H:%M:%S").replace(tzinfo=CHILE_TZ)
            evaluacion_dict['timestamp_termino'] = int(fecha_hora_termino.timestamp() * 1000)

        return evaluacion_dict


@router.put("/{evaluacion_id}/respuestas")
def actualizar_respuestas_correctas(evaluacion_id: int, respuestas: dict, current_user: dict = Depends(get_current_user)):
    """Actualizar las respuestas correctas de una evaluación."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute("SELECT id FROM evaluacion WHERE id = %s", (evaluacion_id,))
            if not cursor.fetchone():
                raise HTTPException(status_code=404, detail="Evaluación no encontrada")

            cursor.execute(
                "UPDATE evaluacion SET respuestas_correctas = %s WHERE id = %s",
                (respuestas.get("respuestas_correctas", ""), evaluacion_id)
            )
            conn.commit()
            return {"message": "Respuestas correctas actualizadas exitosamente", "evaluacion_id": evaluacion_id}
        except HTTPException:
            conn.rollback()
            raise
        except Exception as e:
            conn.rollback()
            raise HTTPException(status_code=400, detail=f"Error al actualizar respuestas: {str(e)}")


@router.put("/{evaluacion_id}", response_model=EvaluacionResponse)
def actualizar_evaluacion(evaluacion_id: int, evaluacion: EvaluacionCreate, current_user: dict = Depends(get_current_user)):
    """Actualizar una evaluación."""
    validar_fecha_hora(evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino, validar_fecha_futura=False)

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE evaluacion SET nombre = %s, fecha = %s, hora = %s, hora_termino = %s, asignatura_id = %s WHERE id = %s",
            (evaluacion.nombre, evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino, evaluacion.asignatura_id, evaluacion_id)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")
        cursor.execute("SELECT * FROM evaluacion WHERE id = %s", (evaluacion_id,))
        return dict(cursor.fetchone())


@router.delete("/{evaluacion_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_evaluacion(evaluacion_id: int, current_user: dict = Depends(get_current_user)):
    """Eliminar una evaluación."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM evaluacion WHERE id = %s", (evaluacion_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")


@router.post("/{evaluacion_id}/notas", status_code=status.HTTP_201_CREATED)
def registrar_nota(evaluacion_id: int, nota: NotaCreate):
    """Registrar la nota de un alumno en una evaluación."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO alumno_evaluacion (alumno_id, evaluacion_id, nota) VALUES (%s, %s, %s)",
                (nota.alumno_id, evaluacion_id, nota.nota)
            )
            return {"message": "Nota registrada exitosamente"}
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al registrar nota: {str(e)}")


@router.put("/{evaluacion_id}/notas/{alumno_id}")
def actualizar_nota(evaluacion_id: int, alumno_id: int, nota: NotaCreate):
    """Actualizar la nota de un alumno en una evaluación."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE alumno_evaluacion SET nota = %s WHERE alumno_id = %s AND evaluacion_id = %s",
            (nota.nota, alumno_id, evaluacion_id)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Nota no encontrada")
        return {"message": "Nota actualizada exitosamente"}


@router.get("/{evaluacion_id}/notas")
def listar_notas_evaluacion(evaluacion_id: int):
    """Obtener todas las notas de una evaluación."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT a.id, a.nombre, a.correo, ae.nota
            FROM alumno_evaluacion ae
            INNER JOIN alumno a ON ae.alumno_id = a.id
            WHERE ae.evaluacion_id = %s
            ORDER BY a.nombre
        """, (evaluacion_id,))
        return [dict(row) for row in cursor.fetchall()]


@router.get("/{evaluacion_id}/alumnos")
def listar_alumnos_evaluacion(evaluacion_id: int):
    """Obtener todos los alumnos de una evaluación con su estado."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT asignatura_id FROM evaluacion WHERE id = %s", (evaluacion_id,))
        evaluacion = cursor.fetchone()
        if not evaluacion:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")

        cursor.execute("""
            SELECT a.id, a.nombre, a.correo, ae.nota,
                CASE WHEN ae.nota IS NOT NULL THEN 1 ELSE 0 END as completada
            FROM alumno a
            INNER JOIN alumno_asignatura aa ON a.id = aa.alumno_id
            LEFT JOIN alumno_evaluacion ae ON a.id = ae.alumno_id AND ae.evaluacion_id = %s
            WHERE aa.asignatura_id = %s
            ORDER BY a.nombre
        """, (evaluacion_id, evaluacion['asignatura_id']))
        return [dict(row) for row in cursor.fetchall()]


@router.post("/habilitar", status_code=status.HTTP_201_CREATED)
def habilitar_evaluacion(evaluacion: EvaluacionHabilitarCreate, current_user: dict = Depends(get_current_user)):
    """Crear una nueva evaluación oculta por defecto."""
    validar_fecha_hora(evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino)

    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO evaluacion (asignatura_id, nombre, fecha, hora, hora_termino, contenido, respuestas_correctas, visible) VALUES (%s, %s, %s, %s, %s, %s, %s, FALSE) RETURNING id",
                (evaluacion.asignatura_id, evaluacion.nombre, evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino, evaluacion.contenido, evaluacion.respuestas_correctas)
            )
            evaluacion_id = cursor.fetchone()['id']
            conn.commit()

            cursor.execute("SELECT * FROM evaluacion WHERE id = %s", (evaluacion_id,))
            return {
                "message": "Evaluación creada exitosamente (oculta para estudiantes).",
                "evaluacion_id": evaluacion_id,
                "alumnos_asignados": 0,
                "evaluacion": dict(cursor.fetchone())
            }
        except Exception as e:
            conn.rollback()
            raise HTTPException(status_code=400, detail=f"Error al crear evaluación: {str(e)}")


@router.patch("/{evaluacion_id}/visibilidad", status_code=status.HTTP_200_OK)
def cambiar_visibilidad_evaluacion(evaluacion_id: int, update: EvaluacionVisibilidadUpdate, current_user: dict = Depends(get_current_user)):
    """Cambiar la visibilidad de una evaluación."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute("SELECT visible, asignatura_id FROM evaluacion WHERE id = %s", (evaluacion_id,))
            row = cursor.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Evaluación no encontrada")

            visible_actual = row['visible']
            asignatura_id = row['asignatura_id']

            cursor.execute("UPDATE evaluacion SET visible = %s WHERE id = %s", (update.visible, evaluacion_id))
            conn.commit()

            alumnos_asignados = 0
            if not visible_actual and update.visible:
                cursor.execute(
                    "SELECT COUNT(*) as total FROM alumno_asignatura WHERE asignatura_id = %s",
                    (asignatura_id,)
                )
                alumnos_asignados = cursor.fetchone()['total']

            cursor.execute("SELECT * FROM evaluacion WHERE id = %s", (evaluacion_id,))
            return {
                "message": f"Evaluación {'visible' if update.visible else 'oculta'} exitosamente",
                "evaluacion_id": evaluacion_id,
                "visible": update.visible,
                "alumnos_asignados": alumnos_asignados if not visible_actual and update.visible else None,
                "evaluacion": dict(cursor.fetchone())
            }
        except HTTPException:
            conn.rollback()
            raise
        except Exception as e:
            conn.rollback()
            raise HTTPException(status_code=400, detail=f"Error al cambiar visibilidad: {str(e)}")


@router.get("/{evaluacion_id}/reporte/{alumno_id}")
def obtener_reporte_evaluacion(evaluacion_id: int, alumno_id: int):
    """Obtener el reporte de una evaluación para un alumno."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute("""
                SELECT ae.nota, ae.retroalimentacion, ae.respuestas,
                       e.nombre as evaluacion_nombre, e.fecha, e.hora,
                       a.nombre as alumno_nombre
                FROM alumno_evaluacion ae
                INNER JOIN evaluacion e ON ae.evaluacion_id = e.id
                INNER JOIN alumno a ON ae.alumno_id = a.id
                WHERE ae.evaluacion_id = %s AND ae.alumno_id = %s
            """, (evaluacion_id, alumno_id))

            row = cursor.fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="Reporte no encontrado")

            try:
                reporte = json.loads(row['retroalimentacion']) if row['retroalimentacion'] else {}
            except Exception:
                reporte = {"retroalimentacion_general": row['retroalimentacion'] or "No disponible"}

            return {
                "evaluacion_id": evaluacion_id,
                "alumno_id": alumno_id,
                "evaluacion_nombre": row['evaluacion_nombre'],
                "alumno_nombre": row['alumno_nombre'],
                "fecha": row['fecha'],
                "hora": row['hora'],
                "nota": row['nota'],
                "respuestas_alumno": row['respuestas'],
                "reporte": reporte
            }
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al obtener reporte: {str(e)}")


@router.post("/submit", status_code=status.HTTP_200_OK)
def enviar_respuestas_evaluacion(submission: EvaluacionSubmitCreate):
    """Enviar respuestas de una evaluación y corregir con OpenAI."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute("SELECT id FROM evaluacion WHERE id = %s", (submission.evaluacion_id,))
            if not cursor.fetchone():
                raise HTTPException(status_code=404, detail="Evaluación no encontrada")

            cursor.execute(
                "SELECT alumno_id FROM alumno_evaluacion WHERE alumno_id = %s AND evaluacion_id = %s",
                (submission.alumno_id, submission.evaluacion_id)
            )
            if not cursor.fetchone():
                raise HTTPException(status_code=404, detail="El alumno no está asignado a esta evaluación")

            cursor.execute(
                "SELECT contenido, respuestas_correctas, asignatura_id FROM evaluacion WHERE id = %s",
                (submission.evaluacion_id,)
            )
            evaluacion_data = cursor.fetchone()

            if not evaluacion_data or not evaluacion_data['respuestas_correctas']:
                raise HTTPException(status_code=400, detail="La evaluación no tiene pauta de respuestas correctas configurada")

            cursor.execute(
                "SELECT porcentaje_aprobacion FROM asignatura WHERE id = %s",
                (evaluacion_data['asignatura_id'],)
            )
            asignatura_data = cursor.fetchone()
            porcentaje_aprobacion = float(asignatura_data['porcentaje_aprobacion']) if asignatura_data else 55.0

            nota, reporte_json = corregir_submission(
                contenido_evaluacion=evaluacion_data['contenido'] or "",
                respuestas_correctas=evaluacion_data['respuestas_correctas'],
                respuestas_alumno=submission.respuestas,
                porcentaje_aprobacion=porcentaje_aprobacion
            )

            cursor.execute("""
                UPDATE alumno_evaluacion
                SET nota = %s, completada = 1, respuestas = %s, retroalimentacion = %s
                WHERE alumno_id = %s AND evaluacion_id = %s
            """, (nota, submission.respuestas, reporte_json, submission.alumno_id, submission.evaluacion_id))

            if cursor.rowcount == 0:
                raise HTTPException(status_code=400, detail="No se pudo actualizar la evaluación")

            conn.commit()
            return {
                "message": "Evaluación enviada exitosamente",
                "nota": nota,
                "evaluacion_id": submission.evaluacion_id,
                "alumno_id": submission.alumno_id
            }
        except HTTPException:
            conn.rollback()
            raise
        except Exception as e:
            conn.rollback()
            raise HTTPException(status_code=400, detail=f"Error al enviar evaluación: {str(e)}")


@router.get("/{evaluacion_id}/reporte-global", status_code=status.HTTP_200_OK)
def obtener_reporte_global_evaluacion(evaluacion_id: int, current_user: dict = Depends(get_current_user)):
    """Generar reporte global consolidado del curso para una evaluación."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            return generar_reporte_global(cursor, evaluacion_id)
        except HTTPException:
            raise
        except Exception as e:
            import traceback
            print(f"Error detallado en reporte global: {traceback.format_exc()}")
            raise HTTPException(status_code=400, detail=f"Error al generar reporte global: {str(e)}")
