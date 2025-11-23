"""
Servicio para interactuar con la API de OpenAI.
Incluye corrección automática de evaluaciones.
"""
from openai import OpenAI
from ..config import settings
import json

# Inicializar cliente de OpenAI
client = OpenAI(api_key=settings.OPENAI_API_KEY)


def _corregir_evaluacion_estructurada(
    contenido: dict,
    respuestas_correctas: dict,
    respuestas_alumno: dict
) -> dict:
    """
    Corrige una evaluación con formato estructurado (JSON).
    Maneja preguntas de tipo 'alternativa' y 'desarrollo'.

    Args:
        contenido: Dict con estructura {"preguntas": [{"numero": 1, "texto": "...", "tipo": "alternativa/desarrollo", ...}]}
        respuestas_correctas: Dict con respuestas correctas por número de pregunta
        respuestas_alumno: Dict con respuestas del alumno por número de pregunta

    Returns:
        dict con el reporte de corrección completo
    """
    preguntas = contenido.get("preguntas", [])
    total_preguntas = len(preguntas)
    preguntas_correctas = 0
    preguntas_respondidas = 0

    detalles_correccion = []

    for pregunta in preguntas:
        numero = pregunta.get("numero")
        tipo = pregunta.get("tipo", "desarrollo")
        texto = pregunta.get("texto", "")

        # Obtener respuesta del alumno
        respuesta_alumno = respuestas_alumno.get(str(numero), "")
        respuesta_correcta = respuestas_correctas.get(str(numero), "")

        if respuesta_alumno and respuesta_alumno.strip():
            preguntas_respondidas += 1

            # Evaluación según tipo de pregunta
            if tipo == "alternativa":
                # Comparación exacta para preguntas de alternativa
                # Limpiar espacios y convertir a mayúsculas para comparación
                respuesta_alumno_limpia = respuesta_alumno.strip().upper()
                respuesta_correcta_limpia = respuesta_correcta.strip().upper()

                es_correcta = respuesta_alumno_limpia == respuesta_correcta_limpia
                if es_correcta:
                    preguntas_correctas += 1

                detalles_correccion.append({
                    "numero": numero,
                    "tipo": "alternativa",
                    "correcta": es_correcta,
                    "respuesta_alumno": respuesta_alumno,
                    "respuesta_correcta": respuesta_correcta
                })
            else:
                # Para preguntas de desarrollo, marcar como correcta inicialmente
                # OpenAI evaluará la calidad después
                detalles_correccion.append({
                    "numero": numero,
                    "tipo": "desarrollo",
                    "respuesta_alumno": respuesta_alumno,
                    "respuesta_correcta": respuesta_correcta
                })
        else:
            detalles_correccion.append({
                "numero": numero,
                "tipo": tipo,
                "correcta": False,
                "respuesta_alumno": "",
                "respuesta_correcta": respuesta_correcta
            })

    # Calcular puntaje preliminar (solo con alternativas)
    # Para desarrollo, OpenAI ajustará el puntaje
    puntaje_porcentaje = (preguntas_correctas / total_preguntas * 100) if total_preguntas > 0 else 0

    # Llamar a OpenAI para evaluar preguntas de desarrollo y generar retroalimentación
    prompt = f"""Eres un profesor universitario experimentado que debe evaluar una evaluación con preguntas de alternativa y desarrollo.

ANÁLISIS PRELIMINAR:
- Total de preguntas: {total_preguntas}
- Preguntas respondidas: {preguntas_respondidas}
- Preguntas de alternativa correctas (ya evaluadas): {preguntas_correctas}

DETALLES DE LA CORRECCIÓN:
{json.dumps(detalles_correccion, indent=2, ensure_ascii=False)}

INSTRUCCIONES:
1. Las preguntas de tipo "alternativa" ya fueron corregidas automáticamente.
2. Evalúa las preguntas de tipo "desarrollo" comparando la respuesta del alumno con la respuesta correcta.
3. Ajusta el puntaje final considerando:
   - Preguntas de alternativa: correcta = 1 punto, incorrecta = 0 puntos
   - Preguntas de desarrollo: evalúa la calidad y asigna puntaje proporcional (0 a 1 punto por pregunta)
4. Calcula el puntaje total: (suma de puntos / total de preguntas) × 100
5. Convierte a nota chilena (1.0-7.0) usando la escala proporcionada.

ESCALA DE NOTAS CHILENA:
- 1.0-3.9: Reprobado (0-39%)
- 4.0-4.9: Mínimo aprobatorio (40-59%)
- 5.0-5.9: Bueno (60-69%)
- 6.0-6.4: Muy bueno (70-84%)
- 6.5-7.0: Excelente (85-100%)

6. Genera retroalimentación detallada con:
   - Fortalezas observadas
   - Áreas de mejora
   - Patrones de errores
   - Progreso observado
   - Recomendaciones de estudio
   - Ejercicios recomendados
   - Retroalimentación general

Responde ÚNICAMENTE con un JSON válido (sin markdown, sin backticks) con esta estructura exacta:
{{
    "total_preguntas": {total_preguntas},
    "preguntas_respondidas": {preguntas_respondidas},
    "preguntas_correctas": <número final de preguntas correctas incluyendo desarrollo>,
    "puntaje_porcentaje": <0-100>,
    "nota": <1.0-7.0>,
    "fortalezas": ["...", "..."],
    "areas_mejora": ["...", "..."],
    "patrones_errores": ["...", "..."],
    "progreso_observado": "...",
    "recomendaciones_estudio": ["...", "..."],
    "ejercicios_recomendados": ["...", "..."],
    "retroalimentacion_general": "..."
}}"""

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": "Eres un profesor universitario experimentado y pedagógico que corrige evaluaciones de forma justa, constructiva y detallada. Siempre respondes en formato JSON con análisis profundo."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.4,
            max_tokens=2000
        )

        contenido_respuesta = response.choices[0].message.content.strip()

        # Limpiar posibles marcadores de código markdown
        if contenido_respuesta.startswith("```json"):
            contenido_respuesta = contenido_respuesta[7:]
        if contenido_respuesta.startswith("```"):
            contenido_respuesta = contenido_respuesta[3:]
        if contenido_respuesta.endswith("```"):
            contenido_respuesta = contenido_respuesta[:-3]
        contenido_respuesta = contenido_respuesta.strip()

        resultado = json.loads(contenido_respuesta)

        # Validar campos requeridos
        campos_requeridos = [
            "nota", "puntaje_porcentaje", "fortalezas", "areas_mejora",
            "patrones_errores", "progreso_observado", "recomendaciones_estudio",
            "ejercicios_recomendados", "retroalimentacion_general"
        ]

        for campo in campos_requeridos:
            if campo not in resultado:
                raise ValueError(f"La respuesta de OpenAI no tiene el campo requerido: {campo}")

        # Asegurar que la nota esté en el rango correcto (1.0 - 7.0)
        nota = float(resultado["nota"])
        if nota < 1.0:
            nota = 1.0
        elif nota > 7.0:
            nota = 7.0
        resultado["nota"] = round(nota, 1)

        # Asegurar que el puntaje esté en el rango correcto (0 - 100)
        puntaje = float(resultado["puntaje_porcentaje"])
        if puntaje < 0:
            puntaje = 0
        elif puntaje > 100:
            puntaje = 100
        resultado["puntaje_porcentaje"] = round(puntaje, 1)

        return resultado

    except Exception as e:
        # Si falla OpenAI, usar puntaje preliminar
        nota = _calcular_nota_chilena(puntaje_porcentaje)
        return {
            "total_preguntas": total_preguntas,
            "preguntas_respondidas": preguntas_respondidas,
            "preguntas_correctas": preguntas_correctas,
            "puntaje_porcentaje": round(puntaje_porcentaje, 1),
            "nota": nota,
            "fortalezas": ["Respondió algunas preguntas correctamente"],
            "areas_mejora": ["Revisar las preguntas incorrectas o sin responder"],
            "patrones_errores": ["Error en la evaluación automática"],
            "progreso_observado": "Evaluación parcialmente completada",
            "recomendaciones_estudio": ["Revisar el material de estudio"],
            "ejercicios_recomendados": ["Practicar con ejercicios similares"],
            "retroalimentacion_general": f"Tu desempeño fue evaluado preliminarmente. Nota: {nota}"
        }


def _calcular_nota_chilena(puntaje_porcentaje: float) -> float:
    """
    Convierte un puntaje porcentual a la escala chilena (1.0-7.0).

    Args:
        puntaje_porcentaje: Puntaje de 0 a 100

    Returns:
        Nota de 1.0 a 7.0
    """
    if puntaje_porcentaje >= 85:
        # 85-100% = 6.5-7.0
        return round(6.5 + (puntaje_porcentaje - 85) / 15 * 0.5, 1)
    elif puntaje_porcentaje >= 70:
        # 70-84% = 6.0-6.4
        return round(6.0 + (puntaje_porcentaje - 70) / 15 * 0.4, 1)
    elif puntaje_porcentaje >= 60:
        # 60-69% = 5.0-5.9
        return round(5.0 + (puntaje_porcentaje - 60) / 10 * 0.9, 1)
    elif puntaje_porcentaje >= 40:
        # 40-59% = 4.0-4.9
        return round(4.0 + (puntaje_porcentaje - 40) / 20 * 0.9, 1)
    else:
        # 0-39% = 1.0-3.9
        return round(1.0 + puntaje_porcentaje / 40 * 2.9, 1)


def corregir_evaluacion(
    contenido_evaluacion: str,
    respuestas_correctas: str,
    respuestas_alumno: str
) -> dict:
    """
    Corrige una evaluación utilizando GPT-4 y genera un reporte completo.
    Soporta preguntas de tipo alternativa (opción múltiple) y desarrollo.

    Args:
        contenido_evaluacion: El contenido/preguntas de la evaluación (puede ser JSON o texto plano)
        respuestas_correctas: La pauta de respuestas correctas (puede ser JSON o texto plano)
        respuestas_alumno: Las respuestas proporcionadas por el alumno (puede ser JSON o texto plano)

    Returns:
        dict con:
            - nota: float (1.0 - 7.0, escala chilena)
            - puntaje_porcentaje: float (0-100)
            - fortalezas: list[str]
            - areas_mejora: list[str]
            - patrones_errores: list[str]
            - progreso_observado: str
            - recomendaciones_estudio: list[str]
            - ejercicios_recomendados: list[str]
            - retroalimentacion_general: str
    """

    # Intentar detectar si es formato JSON estructurado
    try:
        contenido_json = json.loads(contenido_evaluacion)
        respuestas_correctas_json = json.loads(respuestas_correctas)
        respuestas_alumno_json = json.loads(respuestas_alumno)

        # Si es formato estructurado, usar corrección avanzada
        if isinstance(contenido_json, dict) and "preguntas" in contenido_json:
            return _corregir_evaluacion_estructurada(
                contenido_json,
                respuestas_correctas_json,
                respuestas_alumno_json
            )
    except (json.JSONDecodeError, TypeError):
        # Si no es JSON válido, continuar con el método original
        pass

    prompt = f"""Eres un profesor universitario experimentado y pedagógico que debe corregir una evaluación y generar un reporte completo de retroalimentación para el alumno.

CONTENIDO DE LA EVALUACIÓN:
{contenido_evaluacion}

PAUTA DE RESPUESTAS CORRECTAS:
{respuestas_correctas}

RESPUESTAS DEL ALUMNO:
{respuestas_alumno}

INSTRUCCIONES CRÍTICAS DE CORRECCIÓN:

1. **Conteo de preguntas**:
   - Primero, cuenta TODAS las preguntas en el contenido de la evaluación
   - Identifica cuáles preguntas fueron respondidas y cuáles NO
   - Las preguntas SIN RESPONDER, vacías, o marcadas como "sin responder" deben recibir 0 PUNTOS

2. **Cálculo de puntaje**:
   - Calcula el puntaje sobre el TOTAL de preguntas (no solo las respondidas)
   - Ejemplo: Si hay 15 preguntas y el alumno solo respondió 5 correctamente, el puntaje es 5/15 = 33.3%
   - NO calcules el puntaje solo sobre las preguntas respondidas

3. **Evaluación y calificación**:
   - Compara cada respuesta con la pauta
   - Asigna puntaje porcentual (0-100%) basado en: (preguntas correctas / total preguntas) × 100
   - Convierte a nota chilena (1.0-7.0) usando la escala proporcionada

4. **Identificar fortalezas**: ¿Qué conceptos o temas el alumno domina bien? ¿Qué aspectos fueron destacables?

5. **Áreas de mejora**: ¿Qué conceptos necesita reforzar? ¿Dónde hubo errores? ¿Qué preguntas dejó sin responder?

6. **Patrones de errores**: ¿Hay errores recurrentes? ¿Dejó muchas sin responder? ¿Hay patrón en sus errores?

7. **Progreso observado**: Basándote en la calidad de las respuestas, ¿qué nivel de comprensión muestra?

8. **Recomendaciones de estudio**: Sugerencias específicas de qué estudiar, especialmente en las áreas que dejó sin responder

9. **Ejercicios prácticos**: Sugiere ejercicios o actividades específicas para reforzar las áreas débiles

ESCALA DE NOTAS CHILENA (ESTRICTA):
- 1.0-3.9: Reprobado (0-39%)
- 4.0-4.9: Mínimo aprobatorio (40-59%)
- 5.0-5.9: Bueno (60-69%)
- 6.0-6.4: Muy bueno (70-84%)
- 6.5-7.0: Excelente (85-100%)

IMPORTANTE: Si el alumno dejó muchas preguntas sin responder, esto debe reflejarse severamente en la nota.

Responde ÚNICAMENTE con un JSON válido (sin markdown, sin backticks) con esta estructura exacta:
{{
    "total_preguntas": 15,
    "preguntas_respondidas": 12,
    "preguntas_correctas": 9,
    "puntaje_porcentaje": 60.0,
    "nota": 5.5,
    "fortalezas": [
        "Excelente comprensión del concepto X",
        "Buena aplicación de la metodología Y"
    ],
    "areas_mejora": [
        "Necesita reforzar el concepto Z",
        "Dejó sin responder las preguntas 5, 8 y 12",
        "Confusión en la aplicación de W"
    ],
    "patrones_errores": [
        "Tendencia a confundir A con B",
        "Omite responder preguntas que requieren desarrollo largo",
        "Falta de profundidad en las explicaciones"
    ],
    "progreso_observado": "El alumno muestra comprensión parcial. Se observa que evita preguntas más complejas...",
    "recomendaciones_estudio": [
        "Revisar el capítulo X del material de estudio",
        "Practicar responder preguntas de desarrollo completo",
        "No dejar preguntas sin responder, es mejor intentar que dejar en blanco"
    ],
    "ejercicios_recomendados": [
        "Resolver problemas similares variando las condiciones",
        "Crear mapas conceptuales de los temas principales",
        "Practicar con evaluaciones completas sin omitir preguntas"
    ],
    "retroalimentacion_general": "Tu desempeño muestra comprensión de algunos conceptos, pero dejaste sin responder 3 de 15 preguntas. Es importante intentar todas las preguntas..."
}}

RECUERDA: El puntaje_porcentaje y la nota deben calcularse sobre el TOTAL de preguntas, no solo las respondidas."""

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",  # Modelo más económico y rápido
            messages=[
                {
                    "role": "system",
                    "content": "Eres un profesor universitario experimentado y pedagógico que corrige evaluaciones de forma justa, constructiva y detallada. Siempre respondes en formato JSON con análisis profundo."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.4,  # Temperatura moderada para respuestas consistentes pero creativas
            max_tokens=2000  # Más tokens para respuestas detalladas
        )

        # Extraer el contenido de la respuesta
        contenido = response.choices[0].message.content.strip()

        # Limpiar posibles marcadores de código markdown
        if contenido.startswith("```json"):
            contenido = contenido[7:]
        if contenido.startswith("```"):
            contenido = contenido[3:]
        if contenido.endswith("```"):
            contenido = contenido[:-3]
        contenido = contenido.strip()

        # Parsear el JSON
        resultado = json.loads(contenido)

        # Validar que tenga los campos requeridos
        campos_requeridos = [
            "nota", "puntaje_porcentaje", "fortalezas", "areas_mejora",
            "patrones_errores", "progreso_observado", "recomendaciones_estudio",
            "ejercicios_recomendados", "retroalimentacion_general"
        ]

        for campo in campos_requeridos:
            if campo not in resultado:
                raise ValueError(f"La respuesta de OpenAI no tiene el campo requerido: {campo}")

        # Agregar campos opcionales si no existen (para retrocompatibilidad)
        if "total_preguntas" not in resultado:
            resultado["total_preguntas"] = None
        if "preguntas_respondidas" not in resultado:
            resultado["preguntas_respondidas"] = None
        if "preguntas_correctas" not in resultado:
            resultado["preguntas_correctas"] = None

        # Asegurar que la nota esté en el rango correcto (1.0 - 7.0)
        nota = float(resultado["nota"])
        if nota < 1.0:
            nota = 1.0
        elif nota > 7.0:
            nota = 7.0
        resultado["nota"] = round(nota, 1)

        # Asegurar que el puntaje esté en el rango correcto (0 - 100)
        puntaje = float(resultado["puntaje_porcentaje"])
        if puntaje < 0:
            puntaje = 0
        elif puntaje > 100:
            puntaje = 100
        resultado["puntaje_porcentaje"] = round(puntaje, 1)

        return resultado

    except json.JSONDecodeError as e:
        # Si falla el parseo JSON, devolver un error descriptivo
        raise ValueError(f"Error al parsear la respuesta de OpenAI: {str(e)}")

    except Exception as e:
        # Cualquier otro error
        raise Exception(f"Error al comunicarse con OpenAI: {str(e)}")


def generar_retroalimentacion_simple(nota: float) -> str:
    """
    Genera una retroalimentación simple basada en la nota.
    Se usa como fallback si OpenAI falla.
    """
    if nota >= 6.5:
        return "Excelente trabajo. Demuestras un dominio completo de los conceptos evaluados."
    elif nota >= 5.5:
        return "Buen trabajo. Demuestras comprensión de la mayoría de los conceptos, pero hay espacio para mejorar."
    elif nota >= 4.0:
        return "Trabajo aceptable. Has aprobado, pero te recomiendo revisar los conceptos donde tuviste dificultades."
    else:
        return "Necesitas reforzar los conceptos evaluados. Te recomiendo estudiar nuevamente el material y pedir ayuda si es necesario."


def generar_reporte_global_curso(
    evaluacion_nombre: str,
    evaluacion_contenido: str,
    datos_alumnos: list,
    evaluaciones_anteriores: list = None
) -> dict:
    """
    Genera un reporte global del curso para una evaluación específica usando OpenAI.

    Args:
        evaluacion_nombre: Nombre de la evaluación
        evaluacion_contenido: Contenido/preguntas de la evaluación
        datos_alumnos: Lista de dicts con {nombre, nota, respuestas, completada}
        evaluaciones_anteriores: Lista opcional de evaluaciones anteriores para comparación

    Returns:
        dict con análisis global del curso
    """

    # Calcular estadísticas básicas
    total_alumnos = len(datos_alumnos)
    alumnos_completados = [a for a in datos_alumnos if a.get('completada') == 1]
    total_completados = len(alumnos_completados)

    if total_completados == 0:
        return {
            "error": "No hay evaluaciones completadas para generar el reporte global"
        }

    notas = [a.get('nota', 0) for a in alumnos_completados if a.get('nota') is not None]
    promedio_nota = sum(notas) / len(notas) if notas else 0
    aprobados = len([n for n in notas if n >= 4.0])
    reprobados = len([n for n in notas if n < 4.0])

    # Analizar respuestas por pregunta (para evaluaciones estructuradas)
    preguntas_errores = {}
    try:
        contenido_json = json.loads(evaluacion_contenido)
        if isinstance(contenido_json, dict) and "preguntas" in contenido_json:
            preguntas = contenido_json.get("preguntas", [])

            for pregunta in preguntas:
                numero = pregunta.get("numero")
                preguntas_errores[numero] = {
                    "texto": pregunta.get("texto", ""),
                    "tipo": pregunta.get("tipo", ""),
                    "errores": 0,
                    "total_respondieron": 0
                }

            # Contar errores por pregunta
            for alumno in alumnos_completados:
                try:
                    respuestas = json.loads(alumno.get('respuestas', '{}'))
                    retroalimentacion = json.loads(alumno.get('retroalimentacion', '{}'))

                    for numero in preguntas_errores.keys():
                        if str(numero) in respuestas:
                            preguntas_errores[numero]["total_respondieron"] += 1

                except (json.JSONDecodeError, TypeError):
                    continue
    except (json.JSONDecodeError, TypeError):
        preguntas_errores = {}

    # Preparar contexto de evaluaciones anteriores
    contexto_historico = ""
    if evaluaciones_anteriores:
        contexto_historico = f"\n\nEVALUACIONES ANTERIORES PARA COMPARACIÓN:\n"
        for eval_ant in evaluaciones_anteriores[:3]:  # Máximo 3 anteriores
            contexto_historico += f"- {eval_ant.get('nombre', 'Sin nombre')}: Promedio {eval_ant.get('promedio', 'N/A')}\n"

    prompt = f"""Eres un profesor experimentado que debe generar un reporte global consolidado de una evaluación para el curso completo.

INFORMACIÓN DE LA EVALUACIÓN:
- Nombre: {evaluacion_nombre}
- Total de alumnos en el curso: {total_alumnos}
- Alumnos que completaron: {total_completados}
- Alumnos pendientes: {total_alumnos - total_completados}

ESTADÍSTICAS DE DESEMPEÑO:
- Promedio del curso: {promedio_nota:.1f}
- Alumnos aprobados: {aprobados} ({aprobados/total_completados*100:.1f}%)
- Alumnos reprobados: {reprobados} ({reprobados/total_completados*100:.1f}%)
- Nota más alta: {max(notas) if notas else 0:.1f}
- Nota más baja: {min(notas) if notas else 0:.1f}

DISTRIBUCIÓN DE NOTAS:
{json.dumps([round(n, 1) for n in sorted(notas, reverse=True)], ensure_ascii=False)}

PREGUNTAS CON MÁS DIFICULTAD:
{json.dumps(preguntas_errores, indent=2, ensure_ascii=False) if preguntas_errores else "No disponible"}
{contexto_historico}

INSTRUCCIONES:
Genera un análisis completo y profesional del desempeño del curso en esta evaluación. Incluye:

1. **Resumen ejecutivo**: Visión general del desempeño del curso (2-3 párrafos)

2. **Análisis de rendimiento**:
   - Interpretación del promedio y distribución de notas
   - Comparación con evaluaciones anteriores (si disponible)
   - Identificación de tendencias positivas o preocupantes

3. **Fortalezas del curso**:
   - ¿Qué conceptos o temas el curso domina bien?
   - ¿Qué preguntas tuvieron mejor desempeño?

4. **Áreas de oportunidad**:
   - ¿Qué conceptos necesita reforzar el curso como grupo?
   - ¿Qué preguntas tuvieron más errores?
   - Patrones de error comunes

5. **Plan de acción recomendado**:
   - Acciones concretas para mejorar el rendimiento del curso
   - Temas específicos que requieren refuerzo
   - Sugerencias de metodologías o actividades de enseñanza
   - Recomendaciones para evaluaciones futuras

6. **Comparación con el estándar**:
   - ¿El promedio está dentro de lo esperado para este tipo de evaluación?
   - ¿Hay señales de alerta que requieran intervención inmediata?

7. **Recomendaciones para alumnos**:
   - Consejos generales para el grupo completo
   - Recursos de estudio sugeridos

Responde ÚNICAMENTE con un JSON válido (sin markdown, sin backticks) con esta estructura:

{{
    "resumen_ejecutivo": "...",
    "promedio_curso": {promedio_nota:.1f},
    "total_alumnos": {total_alumnos},
    "alumnos_completados": {total_completados},
    "aprobados": {aprobados},
    "reprobados": {reprobados},
    "analisis_rendimiento": "...",
    "comparacion_historica": "...",
    "fortalezas_curso": ["...", "..."],
    "areas_oportunidad": ["...", "..."],
    "preguntas_dificiles": ["...", "..."],
    "patrones_errores_comunes": ["...", "..."],
    "plan_accion": {{
        "acciones_inmediatas": ["...", "..."],
        "temas_reforzar": ["...", "..."],
        "metodologias_sugeridas": ["...", "..."],
        "recursos_recomendados": ["...", "..."]
    }},
    "recomendaciones_alumnos": ["...", "..."],
    "alertas": ["..."] o [],
    "tendencia": "mejorando" | "estable" | "preocupante"
}}"""

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": "Eres un profesor universitario experimentado especializado en análisis de datos educativos y mejora continua del proceso de enseñanza-aprendizaje. Generas reportes profesionales, objetivos y orientados a la acción."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.5,
            max_tokens=3000
        )

        contenido = response.choices[0].message.content.strip()

        # Limpiar markdown si existe
        if contenido.startswith("```json"):
            contenido = contenido[7:]
        if contenido.startswith("```"):
            contenido = contenido[3:]
        if contenido.endswith("```"):
            contenido = contenido[:-3]
        contenido = contenido.strip()

        resultado = json.loads(contenido)

        return resultado

    except Exception as e:
        # Fallback en caso de error
        return {
            "resumen_ejecutivo": f"Reporte global de {evaluacion_nombre}. El curso tuvo un promedio de {promedio_nota:.1f} con {aprobados} aprobados y {reprobados} reprobados.",
            "promedio_curso": promedio_nota,
            "total_alumnos": total_alumnos,
            "alumnos_completados": total_completados,
            "aprobados": aprobados,
            "reprobados": reprobados,
            "analisis_rendimiento": "Análisis no disponible por error en el servicio.",
            "comparacion_historica": "No disponible",
            "fortalezas_curso": ["Análisis detallado no disponible"],
            "areas_oportunidad": ["Análisis detallado no disponible"],
            "preguntas_dificiles": [],
            "patrones_errores_comunes": [],
            "plan_accion": {
                "acciones_inmediatas": ["Revisar análisis manual del desempeño"],
                "temas_reforzar": [],
                "metodologias_sugeridas": [],
                "recursos_recomendados": []
            },
            "recomendaciones_alumnos": [],
            "alertas": [f"Error al generar reporte: {str(e)}"],
            "tendencia": "estable",
            "error": str(e)
        }
