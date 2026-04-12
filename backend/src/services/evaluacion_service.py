"""
Lógica de negocio para evaluaciones.
"""
from datetime import datetime
from zoneinfo import ZoneInfo
from fastapi import HTTPException
from .openai_service import corregir_evaluacion, generar_reporte_global_curso
import json

CHILE_TZ = ZoneInfo("America/Santiago")


def get_chile_time() -> datetime:
    """Obtiene la hora actual en zona horaria de Chile."""
    return datetime.now(CHILE_TZ)


def validar_fecha_hora(fecha_str: str, hora_inicio_str: str, hora_termino_str: str, validar_fecha_futura: bool = True):
    """
    Valida fecha y horas de una evaluación.
    Si validar_fecha_futura=True, valida que sean posteriores al momento actual.
    Siempre valida que hora_termino > hora_inicio.
    """
    try:
        fecha_eval = datetime.strptime(fecha_str, "%Y-%m-%d").date()
        hora_inicio = datetime.strptime(hora_inicio_str, "%H:%M:%S").time()
        hora_termino = datetime.strptime(hora_termino_str, "%H:%M:%S").time()

        if validar_fecha_futura:
            ahora_chile = get_chile_time()
            fecha_actual = ahora_chile.date()

            if fecha_eval < fecha_actual:
                raise HTTPException(
                    status_code=400,
                    detail="La fecha de la evaluación debe ser igual o posterior a la fecha actual"
                )

            momento_inicio = datetime.combine(fecha_eval, hora_inicio).replace(tzinfo=CHILE_TZ)
            if momento_inicio <= ahora_chile:
                raise HTTPException(
                    status_code=400,
                    detail=f"La fecha y hora de inicio deben ser posteriores al momento actual (Hora de Chile: {ahora_chile.strftime('%Y-%m-%d %H:%M:%S')})"
                )

        if hora_termino <= hora_inicio:
            raise HTTPException(
                status_code=400,
                detail="La hora de término debe ser posterior a la hora de inicio"
            )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Formato de fecha u hora inválido: {str(e)}")


def corregir_submission(contenido_evaluacion: str, respuestas_correctas: str, respuestas_alumno: str, porcentaje_aprobacion: float) -> tuple[float, str]:
    """
    Corrige una evaluación con OpenAI.
    Retorna (nota, reporte_json).
    Si OpenAI falla, retorna nota 1.0 con reporte de error.
    """
    try:
        resultado = corregir_evaluacion(
            contenido_evaluacion=contenido_evaluacion,
            respuestas_correctas=respuestas_correctas,
            respuestas_alumno=respuestas_alumno,
            porcentaje_aprobacion=porcentaje_aprobacion
        )
        return resultado["nota"], json.dumps(resultado, ensure_ascii=False)

    except Exception as e:
        nota = 1.0
        reporte = json.dumps({
            "nota": nota,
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
            "retroalimentacion_general": (
                "⚠️ ERROR EN CORRECCIÓN AUTOMÁTICA\n\n"
                "La corrección automática no estuvo disponible temporalmente. "
                "Esta evaluación ha sido marcada para corrección manual por el profesor.\n\n"
                f"Detalles técnicos del error: {str(e)}"
            ),
            "error_correccion": True,
            "error_mensaje": str(e)
        }, ensure_ascii=False)
        return nota, reporte


def generar_reporte_global(cursor, evaluacion_id: int) -> dict:
    """
    Reúne datos y genera el reporte global de una evaluación usando OpenAI.
    """
    cursor.execute("""
        SELECT e.id, e.nombre, e.fecha, e.hora, e.contenido, e.asignatura_id
        FROM evaluacion e
        WHERE e.id = %s
    """, (evaluacion_id,))
    evaluacion = cursor.fetchone()
    if not evaluacion:
        raise HTTPException(status_code=404, detail="Evaluación no encontrada")

    cursor.execute("""
        SELECT a.id, a.nombre, ae.nota, ae.respuestas, ae.retroalimentacion, ae.completada
        FROM alumno a
        INNER JOIN alumno_asignatura aa ON a.id = aa.alumno_id
        LEFT JOIN alumno_evaluacion ae ON a.id = ae.alumno_id AND ae.evaluacion_id = %s
        WHERE aa.asignatura_id = %s
        ORDER BY a.nombre
    """, (evaluacion_id, evaluacion['asignatura_id']))

    datos_alumnos = []
    for row in cursor.fetchall():
        alumno_dict = dict(row)
        if alumno_dict.get('nota') is not None:
            alumno_dict['nota'] = float(alumno_dict['nota'])
        datos_alumnos.append(alumno_dict)

    cursor.execute("""
        SELECT e.id, e.nombre, AVG(ae.nota) as promedio
        FROM evaluacion e
        INNER JOIN alumno_evaluacion ae ON e.id = ae.evaluacion_id
        WHERE e.asignatura_id = %s AND e.id != %s AND ae.nota IS NOT NULL
        GROUP BY e.id, e.nombre
        ORDER BY e.fecha DESC, e.hora DESC
        LIMIT 3
    """, (evaluacion['asignatura_id'], evaluacion_id))

    eval_anteriores = []
    for row in cursor.fetchall():
        eval_dict = dict(row)
        if eval_dict.get('promedio') is not None:
            eval_dict['promedio'] = float(eval_dict['promedio'])
        eval_anteriores.append(eval_dict)

    reporte = generar_reporte_global_curso(
        evaluacion_nombre=evaluacion['nombre'],
        evaluacion_contenido=evaluacion['contenido'] or "",
        datos_alumnos=datos_alumnos,
        evaluaciones_anteriores=eval_anteriores
    )

    reporte['evaluacion_id'] = evaluacion_id
    reporte['evaluacion_nombre'] = evaluacion['nombre']
    reporte['evaluacion_fecha'] = evaluacion['fecha']
    reporte['evaluacion_hora'] = evaluacion['hora']

    if 'promedio_curso' in reporte and reporte['promedio_curso'] is not None:
        reporte['promedio_curso'] = float(reporte['promedio_curso'])

    return reporte
