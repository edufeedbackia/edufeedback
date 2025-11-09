"""
Servicio para interactuar con la API de OpenAI.
Incluye corrección automática de evaluaciones.
"""
from openai import OpenAI
from ..config import settings
import json

# Inicializar cliente de OpenAI
client = OpenAI(api_key=settings.OPENAI_API_KEY)


def corregir_evaluacion(
    contenido_evaluacion: str,
    respuestas_correctas: str,
    respuestas_alumno: str
) -> dict:
    """
    Corrige una evaluación utilizando GPT-4 y genera un reporte completo.

    Args:
        contenido_evaluacion: El contenido/preguntas de la evaluación
        respuestas_correctas: La pauta de respuestas correctas
        respuestas_alumno: Las respuestas proporcionadas por el alumno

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
