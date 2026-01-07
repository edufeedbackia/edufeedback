from fastapi import APIRouter, HTTPException, status
from typing import List
from ..models.schemas import EvaluacionCreate, EvaluacionResponse, NotaCreate, NotaResponse, EvaluacionHabilitarCreate, EvaluacionSubmitCreate, EvaluacionVisibilidadUpdate
from ..config.database import get_db
from ..services.openai_service import corregir_evaluacion, generar_reporte_global_curso
from datetime import datetime, date, time
from zoneinfo import ZoneInfo
import json

router = APIRouter(prefix="/evaluaciones", tags=["evaluaciones"])

# Zona horaria de Chile con manejo automático de horario de verano (DST)
CHILE_TZ = ZoneInfo("America/Santiago")

def get_chile_time():
    """Obtiene la hora actual en zona horaria de Chile con manejo correcto de DST."""
    return datetime.now(CHILE_TZ)

@router.get("/server-time")
def obtener_hora_servidor():
    """Devuelve la hora actual del servidor en zona horaria de Chile."""
    ahora = get_chile_time()
    return {
        "datetime": ahora.isoformat(),
        "timestamp": int(ahora.timestamp() * 1000),  # Timestamp en milisegundos
        "timezone": "America/Santiago"
    }

def validar_fecha_hora_evaluacion(fecha_str: str, hora_inicio_str: str, hora_termino_str: str, validar_fecha_futura: bool = True):
    """
    Valida que:
    1. La fecha sea mayor o igual a la fecha actual (en hora de Chile) - solo si validar_fecha_futura=True
    2. La fecha y hora de inicio sean mayores al momento actual (en hora de Chile) - solo si validar_fecha_futura=True
    3. La hora de término sea mayor a la hora de inicio - siempre se valida

    Args:
        fecha_str: Fecha en formato YYYY-MM-DD
        hora_inicio_str: Hora de inicio en formato HH:MM:SS
        hora_termino_str: Hora de término en formato HH:MM:SS
        validar_fecha_futura: Si es True, valida que la fecha/hora sean futuras. Si es False, solo valida formato.
    """
    try:
        # Parsear fecha y horas
        fecha_eval = datetime.strptime(fecha_str, "%Y-%m-%d").date()
        hora_inicio = datetime.strptime(hora_inicio_str, "%H:%M:%S").time()
        hora_termino = datetime.strptime(hora_termino_str, "%H:%M:%S").time()

        # Solo validar fecha futura si se solicita
        if validar_fecha_futura:
            # Obtener momento actual en hora de Chile
            ahora_chile = get_chile_time()
            fecha_actual = ahora_chile.date()

            # Validar que la fecha no sea anterior a hoy
            if fecha_eval < fecha_actual:
                raise HTTPException(
                    status_code=400,
                    detail="La fecha de la evaluación debe ser igual o posterior a la fecha actual"
                )

            # Combinar fecha y hora para comparar el momento exacto
            # Crear datetime en zona horaria de Chile
            momento_inicio = datetime.combine(fecha_eval, hora_inicio)
            momento_inicio = momento_inicio.replace(tzinfo=CHILE_TZ)

            # Validar que el momento de inicio sea futuro (sin margen adicional)
            if momento_inicio <= ahora_chile:
                raise HTTPException(
                    status_code=400,
                    detail=f"La fecha y hora de inicio deben ser posteriores al momento actual (Hora de Chile: {ahora_chile.strftime('%Y-%m-%d %H:%M:%S')})"
                )

        # Validar que la hora de término sea posterior a la hora de inicio
        if hora_termino <= hora_inicio:
            raise HTTPException(
                status_code=400,
                detail="La hora de término debe ser posterior a la hora de inicio"
            )

        return True

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=f"Formato de fecha u hora inválido: {str(e)}"
        )

@router.post("/", response_model=EvaluacionResponse, status_code=status.HTTP_201_CREATED)
def crear_evaluacion(evaluacion: EvaluacionCreate):
    """Crear una nueva evaluación."""
    # Validar fecha y horas
    validar_fecha_hora_evaluacion(evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino)

    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO evaluacion (asignatura_id, nombre, fecha, hora, hora_termino) VALUES (%s, %s, %s, %s, %s) RETURNING id",
                (evaluacion.asignatura_id, evaluacion.nombre, evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino)
            )
            evaluacion_id = cursor.fetchone()['id']
            cursor.execute("SELECT * FROM evaluacion WHERE id = %s", (evaluacion_id,))
            row = cursor.fetchone()
            return dict(row)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al crear evaluación: {str(e)}")

@router.get("/", response_model=List[EvaluacionResponse])
def listar_evaluaciones():
    """Obtener todas las evaluaciones."""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM evaluacion ORDER BY fecha DESC, hora DESC")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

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
        cursor.execute("SELECT id, nombre, fecha, hora, hora_termino, contenido, respuestas_correctas, asignatura_id FROM evaluacion WHERE id = %s", (evaluacion_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")

        # Convertir a dict y agregar timestamps para el frontend
        evaluacion_dict = dict(row)

        # Crear datetime en zona horaria de Chile para timestamp preciso
        fecha_str = str(evaluacion_dict['fecha'])
        hora_str = str(evaluacion_dict['hora'])

        # Combinar fecha y hora en zona horaria de Chile
        fecha_hora_inicio = datetime.strptime(f"{fecha_str} {hora_str}", "%Y-%m-%d %H:%M:%S")
        fecha_hora_inicio = fecha_hora_inicio.replace(tzinfo=CHILE_TZ)

        # Agregar timestamp de inicio (en milisegundos para JavaScript)
        evaluacion_dict['timestamp_inicio'] = int(fecha_hora_inicio.timestamp() * 1000)

        # Si hay hora de término, calcular su timestamp también
        if evaluacion_dict.get('hora_termino'):
            hora_termino_str = str(evaluacion_dict['hora_termino'])
            fecha_hora_termino = datetime.strptime(f"{fecha_str} {hora_termino_str}", "%Y-%m-%d %H:%M:%S")
            fecha_hora_termino = fecha_hora_termino.replace(tzinfo=CHILE_TZ)
            evaluacion_dict['timestamp_termino'] = int(fecha_hora_termino.timestamp() * 1000)

        return evaluacion_dict

@router.put("/{evaluacion_id}/respuestas")
def actualizar_respuestas_correctas(evaluacion_id: int, respuestas: dict):
    """Actualizar las respuestas correctas de una evaluación."""
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            # Verificar que la evaluación existe
            cursor.execute("SELECT id FROM evaluacion WHERE id = %s", (evaluacion_id,))
            if not cursor.fetchone():
                raise HTTPException(status_code=404, detail="Evaluación no encontrada")

            # Actualizar las respuestas correctas
            cursor.execute(
                "UPDATE evaluacion SET respuestas_correctas = %s WHERE id = %s",
                (respuestas.get("respuestas_correctas", ""), evaluacion_id)
            )

            if cursor.rowcount == 0:
                raise HTTPException(status_code=400, detail="No se pudo actualizar las respuestas")

            conn.commit()

            return {
                "message": "Respuestas correctas actualizadas exitosamente",
                "evaluacion_id": evaluacion_id
            }
        except HTTPException:
            conn.rollback()
            raise
        except Exception as e:
            conn.rollback()
            raise HTTPException(status_code=400, detail=f"Error al actualizar respuestas: {str(e)}")

@router.put("/{evaluacion_id}", response_model=EvaluacionResponse)
def actualizar_evaluacion(evaluacion_id: int, evaluacion: EvaluacionCreate):
    """Actualizar una evaluación (permite modificar fecha y hora incluso si ya pasó)."""
    # Validar solo formato y que hora_termino > hora_inicio, sin validar que sea futura
    validar_fecha_hora_evaluacion(evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino, validar_fecha_futura=False)

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE evaluacion SET nombre = %s, fecha = %s, hora = %s, hora_termino = %s, asignatura_id = %s WHERE id = %s",
            (evaluacion.nombre, evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino, evaluacion.asignatura_id, evaluacion_id)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")
        cursor.execute("SELECT * FROM evaluacion WHERE id = %s", (evaluacion_id,))
        row = cursor.fetchone()
        return dict(row)

@router.delete("/{evaluacion_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_evaluacion(evaluacion_id: int):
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
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.get("/{evaluacion_id}/alumnos")
def listar_alumnos_evaluacion(evaluacion_id: int):
    """Obtener todos los alumnos de una evaluación con su estado (completada o no)."""
    with get_db() as conn:
        cursor = conn.cursor()

        # Primero obtenemos la asignatura de la evaluación
        cursor.execute("SELECT asignatura_id FROM evaluacion WHERE id = %s", (evaluacion_id,))
        evaluacion = cursor.fetchone()
        if not evaluacion:
            raise HTTPException(status_code=404, detail="Evaluación no encontrada")

        asignatura_id = evaluacion['asignatura_id']

        # Obtenemos todos los alumnos de la asignatura con su estado en la evaluación
        cursor.execute("""
            SELECT
                a.id,
                a.nombre,
                a.correo,
                ae.nota,
                CASE
                    WHEN ae.nota IS NOT NULL THEN 1
                    ELSE 0
                END as completada
            FROM alumno a
            INNER JOIN alumno_asignatura aa ON a.id = aa.alumno_id
            LEFT JOIN alumno_evaluacion ae ON a.id = ae.alumno_id AND ae.evaluacion_id = %s
            WHERE aa.asignatura_id = %s
            ORDER BY a.nombre
        """, (evaluacion_id, asignatura_id))
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@router.post("/habilitar", status_code=status.HTTP_201_CREATED)
def habilitar_evaluacion(evaluacion: EvaluacionHabilitarCreate):
    """
    Crear una nueva evaluación (OCULTA por defecto):
    1. Crea la evaluación con su contenido y respuestas correctas
    2. La evaluación se crea con visible=FALSE (oculta para estudiantes)
    3. NO se asigna automáticamente a ningún alumno
    4. El profesor debe cambiar visible=TRUE manualmente para asignarla
    """
    # Validar fecha y horas
    validar_fecha_hora_evaluacion(evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino)

    with get_db() as conn:
        cursor = conn.cursor()
        try:
            # 1. Crear la evaluación OCULTA (visible=FALSE)
            cursor.execute(
                "INSERT INTO evaluacion (asignatura_id, nombre, fecha, hora, hora_termino, contenido, respuestas_correctas, visible) VALUES (%s, %s, %s, %s, %s, %s, %s, FALSE) RETURNING id",
                (evaluacion.asignatura_id, evaluacion.nombre, evaluacion.fecha, evaluacion.hora, evaluacion.hora_termino, evaluacion.contenido, evaluacion.respuestas_correctas)
            )
            evaluacion_id = cursor.fetchone()['id']

            # 2. NO asignar a ningún alumno (se eliminó la asignación automática)
            # La asignación ocurrirá cuando se cambie visible=TRUE mediante el trigger de BD

            conn.commit()

            # 3. Devolver la evaluación creada
            cursor.execute("SELECT * FROM evaluacion WHERE id = %s", (evaluacion_id,))
            row = cursor.fetchone()

            return {
                "message": "Evaluación creada exitosamente (oculta para estudiantes). Usa el toggle de visibilidad para asignarla a los alumnos.",
                "evaluacion_id": evaluacion_id,
                "alumnos_asignados": 0,
                "evaluacion": dict(row)
            }
        except Exception as e:
            conn.rollback()
            raise HTTPException(status_code=400, detail=f"Error al crear evaluación: {str(e)}")

@router.patch("/{evaluacion_id}/visibilidad", status_code=status.HTTP_200_OK)
def cambiar_visibilidad_evaluacion(evaluacion_id: int, update: EvaluacionVisibilidadUpdate):
    """
    Cambiar la visibilidad de una evaluación.

    - Si se cambia de oculta (False) a visible (True):
      El trigger de BD asignará automáticamente la evaluación a TODOS los alumnos de la asignatura
    - Si se cambia de visible (True) a oculta (False):
      Los alumnos que ya tengan la evaluación asignada NO la perderán (solo se oculta de la UI)
    """
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            # Obtener el estado actual
            cursor.execute("SELECT visible, asignatura_id FROM evaluacion WHERE id = %s", (evaluacion_id,))
            row = cursor.fetchone()

            if not row:
                raise HTTPException(status_code=404, detail="Evaluación no encontrada")

            visible_actual = row['visible']
            asignatura_id = row['asignatura_id']

            # Actualizar visibilidad
            cursor.execute(
                "UPDATE evaluacion SET visible = %s WHERE id = %s",
                (update.visible, evaluacion_id)
            )

            conn.commit()

            # Contar alumnos si se hizo visible
            alumnos_asignados = 0
            if not visible_actual and update.visible:
                # Contar cuántos alumnos se asignaron
                cursor.execute(
                    "SELECT COUNT(*) as total FROM alumno_asignatura WHERE asignatura_id = %s",
                    (asignatura_id,)
                )
                alumnos_asignados = cursor.fetchone()['total']

            # Obtener evaluación actualizada
            cursor.execute("SELECT * FROM evaluacion WHERE id = %s", (evaluacion_id,))
            evaluacion = dict(cursor.fetchone())

            return {
                "message": f"Evaluación {'visible' if update.visible else 'oculta'} exitosamente",
                "evaluacion_id": evaluacion_id,
                "visible": update.visible,
                "alumnos_asignados": alumnos_asignados if not visible_actual and update.visible else None,
                "evaluacion": evaluacion
            }

        except HTTPException:
            conn.rollback()
            raise
        except Exception as e:
            conn.rollback()
            raise HTTPException(status_code=400, detail=f"Error al cambiar visibilidad: {str(e)}")

@router.get("/{evaluacion_id}/reporte/{alumno_id}")
def obtener_reporte_evaluacion(evaluacion_id: int, alumno_id: int):
    """
    Obtener el reporte completo de retroalimentación de una evaluación para un alumno.
    """
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            # Obtener el reporte de la evaluación
            cursor.execute("""
                SELECT
                    ae.nota,
                    ae.retroalimentacion,
                    ae.respuestas,
                    e.nombre as evaluacion_nombre,
                    e.fecha,
                    e.hora,
                    a.nombre as alumno_nombre
                FROM alumno_evaluacion ae
                INNER JOIN evaluacion e ON ae.evaluacion_id = e.id
                INNER JOIN alumno a ON ae.alumno_id = a.id
                WHERE ae.evaluacion_id = %s AND ae.alumno_id = %s
            """, (evaluacion_id, alumno_id))

            row = cursor.fetchone()

            if not row:
                raise HTTPException(status_code=404, detail="Reporte no encontrado")

            # Parsear el JSON de retroalimentación
            try:
                reporte = json.loads(row['retroalimentacion']) if row['retroalimentacion'] else {}
            except:
                reporte = {
                    "retroalimentacion_general": row['retroalimentacion'] or "No disponible"
                }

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
    """
    Enviar respuestas de una evaluación:
    1. Guarda las respuestas del alumno
    2. Calcula la nota (temporalmente asigna una nota aleatoria entre 4.0 y 7.0)
    3. Marca la evaluación como completada
    """
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            # Verificar que la evaluación existe
            cursor.execute("SELECT id FROM evaluacion WHERE id = %s", (submission.evaluacion_id,))
            if not cursor.fetchone():
                raise HTTPException(status_code=404, detail="Evaluación no encontrada")

            # Verificar que el alumno está asignado a esta evaluación
            cursor.execute(
                "SELECT alumno_id FROM alumno_evaluacion WHERE alumno_id = %s AND evaluacion_id = %s",
                (submission.alumno_id, submission.evaluacion_id)
            )
            if not cursor.fetchone():
                raise HTTPException(status_code=404, detail="El alumno no está asignado a esta evaluación")

            # Obtener el contenido, respuestas correctas y asignatura de la evaluación
            cursor.execute(
                "SELECT contenido, respuestas_correctas, asignatura_id FROM evaluacion WHERE id = %s",
                (submission.evaluacion_id,)
            )
            evaluacion_data = cursor.fetchone()

            if not evaluacion_data or not evaluacion_data['respuestas_correctas']:
                raise HTTPException(
                    status_code=400,
                    detail="La evaluación no tiene pauta de respuestas correctas configurada"
                )

            contenido_evaluacion = evaluacion_data['contenido'] or ""
            respuestas_correctas = evaluacion_data['respuestas_correctas']
            asignatura_id = evaluacion_data['asignatura_id']

            # Obtener el porcentaje de aprobación de la asignatura
            cursor.execute(
                "SELECT porcentaje_aprobacion FROM asignatura WHERE id = %s",
                (asignatura_id,)
            )
            asignatura_data = cursor.fetchone()
            porcentaje_aprobacion = float(asignatura_data['porcentaje_aprobacion']) if asignatura_data else 55.0

            # Corregir evaluación con OpenAI
            try:
                resultado_correccion = corregir_evaluacion(
                    contenido_evaluacion=contenido_evaluacion,
                    respuestas_correctas=respuestas_correctas,
                    respuestas_alumno=submission.respuestas,
                    porcentaje_aprobacion=porcentaje_aprobacion
                )

                nota_calculada = resultado_correccion["nota"]
                # Guardar todo el reporte como JSON
                reporte_completo = json.dumps(resultado_correccion, ensure_ascii=False)

            except Exception as e:
                # Si falla OpenAI, asignar nota 1.0 y marcar para corrección manual
                print(f"Error en corrección con OpenAI: {str(e)}")
                nota_calculada = 1.0
                retroalimentacion_simple = (
                    "⚠️ ERROR EN CORRECCIÓN AUTOMÁTICA\n\n"
                    "La corrección automática no estuvo disponible temporalmente. "
                    "Esta evaluación ha sido marcada para corrección manual por el profesor.\n\n"
                    "Se asignó nota 1.0 temporalmente. El profesor revisará y actualizará tu nota.\n\n"
                    f"Detalles técnicos del error: {str(e)}"
                )

                # Crear reporte de fallback con información del error
                reporte_completo = json.dumps({
                    "nota": nota_calculada,
                    "puntaje_porcentaje": 0,
                    "total_preguntas": None,
                    "preguntas_respondidas": None,
                    "preguntas_correctas": None,
                    "fortalezas": [],
                    "areas_mejora": ["Requiere corrección manual del profesor"],
                    "patrones_errores": [],
                    "progreso_observado": "Corrección automática fallida - Pendiente de revisión manual",
                    "recomendaciones_estudio": ["Espera la corrección manual del profesor"],
                    "ejercicios_recomendados": [],
                    "retroalimentacion_general": retroalimentacion_simple,
                    "error_correccion": True,
                    "error_mensaje": str(e)
                }, ensure_ascii=False)

            # Actualizar el registro de alumno_evaluacion con la nota, reporte completo y marcar como completada
            cursor.execute("""
                UPDATE alumno_evaluacion
                SET nota = %s, completada = 1, respuestas = %s, retroalimentacion = %s
                WHERE alumno_id = %s AND evaluacion_id = %s
            """, (nota_calculada, submission.respuestas, reporte_completo, submission.alumno_id, submission.evaluacion_id))

            if cursor.rowcount == 0:
                raise HTTPException(status_code=400, detail="No se pudo actualizar la evaluación")

            conn.commit()

            return {
                "message": "Evaluación enviada exitosamente",
                "nota": nota_calculada,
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
def obtener_reporte_global_evaluacion(evaluacion_id: int):
    """
    Generar reporte global consolidado del curso para una evaluación específica.
    Incluye análisis con OpenAI, comparación histórica y plan de acción.
    """
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            # Obtener datos de la evaluación
            cursor.execute("""
                SELECT e.id, e.nombre, e.fecha, e.hora, e.contenido, e.asignatura_id
                FROM evaluacion e
                WHERE e.id = %s
            """, (evaluacion_id,))

            evaluacion = cursor.fetchone()
            if not evaluacion:
                raise HTTPException(status_code=404, detail="Evaluación no encontrada")

            # Obtener todos los alumnos con sus resultados
            cursor.execute("""
                SELECT
                    a.id,
                    a.nombre,
                    ae.nota,
                    ae.respuestas,
                    ae.retroalimentacion,
                    ae.completada
                FROM alumno a
                INNER JOIN alumno_asignatura aa ON a.id = aa.alumno_id
                LEFT JOIN alumno_evaluacion ae ON a.id = ae.alumno_id AND ae.evaluacion_id = %s
                WHERE aa.asignatura_id = %s
                ORDER BY a.nombre
            """, (evaluacion_id, evaluacion['asignatura_id']))

            alumnos = cursor.fetchall()
            # Convertir Decimal a float para serializacion JSON
            datos_alumnos = []
            for row in alumnos:
                alumno_dict = dict(row)
                # Convertir nota de Decimal a float si existe
                if alumno_dict.get('nota') is not None:
                    alumno_dict['nota'] = float(alumno_dict['nota'])
                datos_alumnos.append(alumno_dict)

            # Obtener evaluaciones anteriores de la misma asignatura para comparación
            cursor.execute("""
                SELECT
                    e.id,
                    e.nombre,
                    AVG(ae.nota) as promedio
                FROM evaluacion e
                INNER JOIN alumno_evaluacion ae ON e.id = ae.evaluacion_id
                WHERE e.asignatura_id = %s AND e.id != %s AND ae.nota IS NOT NULL
                GROUP BY e.id, e.nombre
                ORDER BY e.fecha DESC, e.hora DESC
                LIMIT 3
            """, (evaluacion['asignatura_id'], evaluacion_id))

            evaluaciones_anteriores = cursor.fetchall()
            # Convertir Decimal a float para serializacion JSON
            eval_anteriores = []
            for row in evaluaciones_anteriores:
                eval_dict = dict(row)
                if eval_dict.get('promedio') is not None:
                    eval_dict['promedio'] = float(eval_dict['promedio'])
                eval_anteriores.append(eval_dict)

            # Generar reporte global con OpenAI
            reporte_global = generar_reporte_global_curso(
                evaluacion_nombre=evaluacion['nombre'],
                evaluacion_contenido=evaluacion['contenido'] or "",
                datos_alumnos=datos_alumnos,
                evaluaciones_anteriores=eval_anteriores
            )

            # Añadir información adicional
            reporte_global['evaluacion_id'] = evaluacion_id
            reporte_global['evaluacion_nombre'] = evaluacion['nombre']
            reporte_global['evaluacion_fecha'] = evaluacion['fecha']
            reporte_global['evaluacion_hora'] = evaluacion['hora']

            # Asegurar que promedio_curso sea float si existe
            if 'promedio_curso' in reporte_global and reporte_global['promedio_curso'] is not None:
                reporte_global['promedio_curso'] = float(reporte_global['promedio_curso'])

            return reporte_global

        except HTTPException:
            raise
        except Exception as e:
            import traceback
            print(f"Error detallado en reporte global: {traceback.format_exc()}")
            raise HTTPException(status_code=400, detail=f"Error al generar reporte global: {str(e)}")
