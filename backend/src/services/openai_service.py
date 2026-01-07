"""
Servicio para interactuar con la API de OpenAI.
Incluye corrección automática de evaluaciones.
"""
from openai import OpenAI
from ..config import settings
import json

# Inicializar cliente de OpenAI
client = OpenAI(api_key=settings.OPENAI_API_KEY)


def _evaluar_pregunta_desarrollo(
    pregunta_texto: str,
    respuesta_alumno: str,
    respuesta_correcta: str
) -> dict:
    """
    Evalúa una pregunta de desarrollo usando IA para determinar si es correcta
    y asignar un puntaje parcial.

    Args:
        pregunta_texto: El texto de la pregunta
        respuesta_alumno: La respuesta proporcionada por el alumno
        respuesta_correcta: La respuesta correcta/rúbrica esperada

    Returns:
        dict con:
            - es_correcta: bool (si cumple criterios mínimos, generalmente >60%)
            - puntaje_parcial: float (0.0 a 1.0)
            - retroalimentacion: str (feedback específico)
    """
    prompt = f"""Eres un profesor experto evaluando una pregunta de desarrollo.

PREGUNTA:
{pregunta_texto}

RESPUESTA CORRECTA/RÚBRICA ESPERADA:
{respuesta_correcta}

RESPUESTA DEL ALUMNO:
{respuesta_alumno}

INSTRUCCIONES DE EVALUACIÓN:
1. Compara la respuesta del alumno con la respuesta correcta/rúbrica
2. Evalúa la comprensión conceptual, no la redacción exacta
3. Considera respuestas parcialmente correctas
4. Asigna un puntaje de 0.0 a 1.0:
   - 1.0: Respuesta completa y correcta
   - 0.7-0.9: Respuesta mayormente correcta con detalles menores faltantes
   - 0.5-0.6: Respuesta parcialmente correcta
   - 0.3-0.4: Respuesta incompleta pero con algunos conceptos correctos
   - 0.0-0.2: Respuesta incorrecta o vacía

5. Marca como "correcta" si el puntaje es >= 0.6 (60% de comprensión)

6. Proporciona retroalimentación constructiva y específica

Responde ÚNICAMENTE con un JSON válido (sin markdown, sin backticks):
{{
    "es_correcta": true/false,
    "puntaje_parcial": 0.85,
    "retroalimentacion": "Tu respuesta demuestra comprensión del concepto principal..."
}}"""

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": "Eres un profesor universitario justo y pedagógico que evalúa preguntas de desarrollo. Siempre respondes en formato JSON."
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.3,  # Baja temperatura para evaluación consistente
            max_tokens=500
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
        if "es_correcta" not in resultado or "puntaje_parcial" not in resultado:
            raise ValueError("Respuesta de IA incompleta")

        # Validar rangos
        puntaje = float(resultado["puntaje_parcial"])
        if puntaje < 0.0:
            puntaje = 0.0
        elif puntaje > 1.0:
            puntaje = 1.0
        resultado["puntaje_parcial"] = puntaje

        # Asegurar retroalimentación
        if "retroalimentacion" not in resultado:
            resultado["retroalimentacion"] = "Evaluada automáticamente"

        return resultado

    except Exception as e:
        # Fallback en caso de error: asignar puntaje conservador
        return {
            "es_correcta": False,
            "puntaje_parcial": 0.0,
            "retroalimentacion": f"No se pudo evaluar automáticamente. Error: {str(e)}"
        }


def _corregir_evaluacion_estructurada(
    contenido: dict,
    respuestas_correctas: dict,
    respuestas_alumno: dict,
    porcentaje_aprobacion: float = 55.0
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

    # Calcular puntaje máximo basado en los puntajes asignados a cada pregunta
    puntaje_maximo = sum(pregunta.get("puntaje", 1.0) for pregunta in preguntas)
    puntaje_obtenido = 0.0  # Cambiado a float para soportar puntajes parciales
    preguntas_respondidas = 0

    detalles_correccion = []

    for pregunta in preguntas:
        numero = pregunta.get("numero")
        tipo = pregunta.get("tipo", "desarrollo")
        texto = pregunta.get("texto", "")
        puntaje_pregunta = pregunta.get("puntaje", 1.0)  # Puntaje asignado a esta pregunta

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
                    puntaje_obtenido += puntaje_pregunta

                detalles_correccion.append({
                    "numero": numero,
                    "tipo": "alternativa",
                    "correcta": es_correcta,
                    "puntaje_parcial": puntaje_pregunta if es_correcta else 0.0,
                    "puntaje_maximo": puntaje_pregunta,
                    "respuesta_alumno": respuesta_alumno,
                    "respuesta_correcta": respuesta_correcta
                })
            else:
                # Para preguntas de desarrollo, evaluar con IA
                evaluacion = _evaluar_pregunta_desarrollo(
                    pregunta_texto=texto,
                    respuesta_alumno=respuesta_alumno,
                    respuesta_correcta=respuesta_correcta
                )

                # Acumular puntaje parcial escalado al puntaje de la pregunta
                puntaje_obtenido_pregunta = evaluacion["puntaje_parcial"] * puntaje_pregunta
                puntaje_obtenido += puntaje_obtenido_pregunta

                detalles_correccion.append({
                    "numero": numero,
                    "tipo": "desarrollo",
                    "correcta": evaluacion["es_correcta"],
                    "puntaje_parcial": puntaje_obtenido_pregunta,
                    "puntaje_maximo": puntaje_pregunta,
                    "respuesta_alumno": respuesta_alumno,
                    "respuesta_correcta": respuesta_correcta,
                    "retroalimentacion": evaluacion["retroalimentacion"]
                })
        else:
            detalles_correccion.append({
                "numero": numero,
                "tipo": tipo,
                "correcta": False,
                "puntaje_parcial": 0.0,
                "puntaje_maximo": puntaje_pregunta,
                "respuesta_alumno": "",
                "respuesta_correcta": respuesta_correcta
            })

    # Calcular cuántas preguntas se consideran "correctas" (para estadísticas)
    preguntas_correctas = sum(1 for detalle in detalles_correccion if detalle.get("correcta", False))

    # Calcular nota usando el puntaje obtenido, puntaje máximo y porcentaje de aprobación
    exigencia = porcentaje_aprobacion / 100.0  # Convertir porcentaje a decimal
    nota_calculada = _calcular_nota_chilena(puntaje_obtenido, puntaje_maximo, exigencia)
    puntaje_porcentaje = (puntaje_obtenido / puntaje_maximo * 100) if puntaje_maximo > 0 else 0

    # Llamar a OpenAI para generar retroalimentación general (ya no necesita evaluar)
    prompt = f"""Eres un profesor universitario experimentado que debe generar retroalimentación detallada sobre una evaluación ya corregida.

ANÁLISIS DE LA EVALUACIÓN:
- Total de preguntas: {total_preguntas}
- Preguntas respondidas: {preguntas_respondidas}
- Preguntas correctas: {preguntas_correctas}
- Puntaje obtenido: {puntaje_obtenido:.2f} / {puntaje_maximo:.2f}
- Nota final: {nota_calculada}

DETALLES DE CADA PREGUNTA:
{json.dumps(detalles_correccion, indent=2, ensure_ascii=False)}

INSTRUCCIONES:
1. TODAS las preguntas ya han sido evaluadas automáticamente (alternativas y desarrollo)
2. Cada pregunta tiene su puntaje asignado (puntaje_parcial)
3. Tu tarea es ÚNICAMENTE generar retroalimentación pedagógica
4. NO recalcules puntajes ni notas - usa los valores proporcionados

5. Analiza los detalles de corrección y genera retroalimentación detallada que incluya:
   - Fortalezas observadas (conceptos que domina)
   - Áreas de mejora (conceptos que necesita reforzar)
   - Progreso observado (nivel de comprensión general)
   - Recomendaciones de estudio específicas
   - Ejercicios recomendados
   - Retroalimentación general constructiva

6. Para preguntas de desarrollo, considera la retroalimentación específica ya generada

Responde ÚNICAMENTE con un JSON válido (sin markdown, sin backticks) con esta estructura exacta:
{{
    "fortalezas": ["...", "..."],
    "areas_mejora": ["...", "..."],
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

        retroalimentacion_ia = json.loads(contenido_respuesta)

        # Validar campos requeridos de retroalimentación
        campos_requeridos = [
            "fortalezas", "areas_mejora", "progreso_observado",
            "recomendaciones_estudio", "ejercicios_recomendados", "retroalimentacion_general"
        ]

        for campo in campos_requeridos:
            if campo not in retroalimentacion_ia:
                raise ValueError(f"La respuesta de OpenAI no tiene el campo requerido: {campo}")

        # Construir resultado completo con valores ya calculados
        resultado = {
            "total_preguntas": total_preguntas,
            "preguntas_respondidas": preguntas_respondidas,
            "preguntas_correctas": preguntas_correctas,
            "puntaje_obtenido": round(puntaje_obtenido, 2),
            "puntaje_maximo": round(puntaje_maximo, 2),
            "nota": nota_calculada,
            "puntaje_porcentaje": round(puntaje_porcentaje, 1),
            "fortalezas": retroalimentacion_ia["fortalezas"],
            "areas_mejora": retroalimentacion_ia["areas_mejora"],
            "progreso_observado": retroalimentacion_ia["progreso_observado"],
            "recomendaciones_estudio": retroalimentacion_ia["recomendaciones_estudio"],
            "ejercicios_recomendados": retroalimentacion_ia["ejercicios_recomendados"],
            "retroalimentacion_general": retroalimentacion_ia["retroalimentacion_general"],
            "detalles_correccion": detalles_correccion  # Incluir detalles con retroalimentación por pregunta
        }

        return resultado

    except Exception as e:
        # Si falla OpenAI para retroalimentación general, usar valores ya calculados con retroalimentación básica
        return {
            "total_preguntas": total_preguntas,
            "preguntas_respondidas": preguntas_respondidas,
            "preguntas_correctas": preguntas_correctas,
            "puntaje_obtenido": round(puntaje_obtenido, 2),
            "puntaje_maximo": round(puntaje_maximo, 2),
            "puntaje_porcentaje": round(puntaje_porcentaje, 1),
            "nota": nota_calculada,
            "fortalezas": ["Respondió algunas preguntas correctamente"],
            "areas_mejora": ["Revisar las preguntas incorrectas o sin responder"],
            "progreso_observado": "Evaluación completada",
            "recomendaciones_estudio": ["Revisar el material de estudio"],
            "ejercicios_recomendados": ["Practicar con ejercicios similares"],
            "retroalimentacion_general": f"Tu desempeño fue evaluado. Nota: {nota_calculada}",
            "detalles_correccion": detalles_correccion,
            "error_retroalimentacion": str(e)
        }


def _calcular_nota_chilena(puntaje_obtenido: float, puntaje_maximo: float, exigencia: float = 0.55) -> float:
    """
    Convierte un puntaje obtenido a la escala chilena (1.0-7.0) con exigencia configurable.

    La fórmula utiliza una escala lineal donde:
    - El puntaje mínimo de aprobación (nota 4.0) corresponde al % de exigencia del puntaje máximo
    - El puntaje máximo (nota 7.0) corresponde al 100% del puntaje máximo
    - Los puntajes inferiores al mínimo se escalan linealmente entre 1.0 y 3.9

    Args:
        puntaje_obtenido: Puntaje obtenido por el alumno
        puntaje_maximo: Puntaje máximo posible de la evaluación
        exigencia: Porcentaje de exigencia para la nota 4.0 (por defecto 0.55 = 55%)

    Returns:
        Nota de 1.0 a 7.0

    Ejemplos:
        - Si puntaje_maximo=50 y exigencia=0.55:
          * 50 puntos → 7.0
          * 27.5 puntos (55%) → 4.0
          * 0 puntos → 1.0
        - Si puntaje_maximo=25 y exigencia=0.55:
          * 25 puntos → 7.0
          * 13.75 puntos (55%) → 4.0
          * 0 puntos → 1.0
    """
    # Validar inputs
    if puntaje_maximo <= 0:
        return 1.0

    if puntaje_obtenido < 0:
        puntaje_obtenido = 0
    elif puntaje_obtenido > puntaje_maximo:
        puntaje_obtenido = puntaje_maximo

    # Calcular puntaje mínimo de aprobación (nota 4.0)
    puntaje_minimo_aprobacion = puntaje_maximo * exigencia

    # Usar tolerancia para comparaciones de punto flotante (evitar errores de precisión)
    EPSILON = 1e-9

    if puntaje_obtenido >= puntaje_minimo_aprobacion - EPSILON:
        # Escala de 4.0 a 7.0 (aprobado)
        # Fórmula: 4.0 + ((puntaje - puntaje_minimo) / (puntaje_max - puntaje_minimo)) * 3.0
        rango_puntaje = puntaje_maximo - puntaje_minimo_aprobacion
        if rango_puntaje == 0 or abs(rango_puntaje) < EPSILON:
            return 7.0
        nota = 4.0 + ((puntaje_obtenido - puntaje_minimo_aprobacion) / rango_puntaje) * 3.0
    else:
        # Escala de 1.0 a 3.9 (reprobado)
        # Fórmula: 1.0 + (puntaje / puntaje_minimo) * 2.9
        if puntaje_minimo_aprobacion == 0 or abs(puntaje_minimo_aprobacion) < EPSILON:
            return 1.0
        nota = 1.0 + (puntaje_obtenido / puntaje_minimo_aprobacion) * 2.9

    return round(nota, 1)


def corregir_evaluacion(
    contenido_evaluacion: str,
    respuestas_correctas: str,
    respuestas_alumno: str,
    porcentaje_aprobacion: float = 55.0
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
                respuestas_alumno_json,
                porcentaje_aprobacion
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
   - Calcula el puntaje OBTENIDO sobre el puntaje MÁXIMO (total de preguntas)
   - Puntaje obtenido = suma de puntos de preguntas correctas (cada pregunta vale 1 punto)
   - Puntaje máximo = total de preguntas
   - Ejemplo: Si hay 15 preguntas y el alumno respondió 9 correctamente → puntaje_obtenido=9, puntaje_maximo=15

3. **Evaluación y calificación**:
   - Compara cada respuesta con la pauta
   - Calcula la nota usando la FÓRMULA EXACTA con exigencia del {porcentaje_aprobacion}%:

FÓRMULA DE CÁLCULO DE NOTAS (EXIGENCIA {porcentaje_aprobacion}%):
- Puntaje mínimo de aprobación (nota 4.0) = {porcentaje_aprobacion}% del puntaje máximo
- Si puntaje_obtenido >= puntaje_mínimo:
  * Nota = 4.0 + ((puntaje_obtenido - puntaje_mínimo) / (puntaje_máximo - puntaje_mínimo)) × 3.0
- Si puntaje_obtenido < puntaje_mínimo:
  * Nota = 1.0 + (puntaje_obtenido / puntaje_mínimo) × 2.9

EJEMPLOS DE CÁLCULO:
- Si hay 15 preguntas (puntaje máximo = 15):
  * Puntaje mínimo para 4.0 = 15 × {porcentaje_aprobacion / 100} = {15 * porcentaje_aprobacion / 100} puntos
  * 15 puntos correctas → 7.0
  * {15 * porcentaje_aprobacion / 100} puntos → 4.0
- Si hay 20 preguntas (puntaje máximo = 20):
  * Puntaje mínimo para 4.0 = 20 × {porcentaje_aprobacion / 100} = {20 * porcentaje_aprobacion / 100} puntos
  * 20 puntos → 7.0
  * {20 * porcentaje_aprobacion / 100} puntos → 4.0

4. **Identificar fortalezas**: ¿Qué conceptos o temas el alumno domina bien? ¿Qué aspectos fueron destacables?

5. **Áreas de mejora**: ¿Qué conceptos necesita reforzar? ¿Dónde hubo errores? ¿Qué preguntas dejó sin responder?

6. **Patrones de errores**: ¿Hay errores recurrentes? ¿Dejó muchas sin responder? ¿Hay patrón en sus errores?

7. **Progreso observado**: Basándote en la calidad de las respuestas, ¿qué nivel de comprensión muestra?

8. **Recomendaciones de estudio**: Sugerencias específicas de qué estudiar, especialmente en las áreas que dejó sin responder

9. **Ejercicios prácticos**: Sugiere ejercicios o actividades específicas para reforzar las áreas débiles

IMPORTANTE: Si el alumno dejó muchas preguntas sin responder, esto debe reflejarse severamente en la nota.

Responde ÚNICAMENTE con un JSON válido (sin markdown, sin backticks) con esta estructura exacta:
{{
    "total_preguntas": 15,
    "preguntas_respondidas": 12,
    "preguntas_correctas": 9,
    "puntaje_obtenido": 9.0,
    "puntaje_maximo": 15.0,
    "nota": 5.0,
    "fortalezas": [
        "Excelente comprensión del concepto X",
        "Buena aplicación de la metodología Y"
    ],
    "areas_mejora": [
        "Necesita reforzar el concepto Z",
        "Dejó sin responder las preguntas 5, 8 y 12",
        "Confusión en la aplicación de W"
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

RECUERDA: Calcula la nota usando la fórmula de exigencia 55% indicada arriba."""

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
            "nota", "puntaje_obtenido", "puntaje_maximo", "fortalezas", "areas_mejora",
            "progreso_observado", "recomendaciones_estudio",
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

        # Recalcular la nota usando nuestra función para asegurar consistencia
        puntaje_obtenido = float(resultado.get("puntaje_obtenido", 0))
        puntaje_maximo = float(resultado.get("puntaje_maximo", 1))
        exigencia = porcentaje_aprobacion / 100.0  # Convertir porcentaje a decimal
        nota_calculada = _calcular_nota_chilena(puntaje_obtenido, puntaje_maximo, exigencia)

        # Usar la nota calculada en lugar de la que retorna OpenAI (para consistencia)
        resultado["nota"] = nota_calculada

        # Calcular y agregar puntaje_porcentaje para retrocompatibilidad
        puntaje_porcentaje = (puntaje_obtenido / puntaje_maximo * 100) if puntaje_maximo > 0 else 0
        resultado["puntaje_porcentaje"] = round(puntaje_porcentaje, 1)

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
