# Formato de Respuestas de Evaluaciones

Este documento describe los formatos aceptados para las respuestas de los estudiantes en las evaluaciones.

## 📋 Formatos Soportados

El sistema actualmente acepta **formato flexible** para maximizar compatibilidad. OpenAI se encarga de interpretar las respuestas del estudiante.

---

## ✅ Formato Actual (Flexible)

### Estructura JSON:
```json
{
  "respuesta_completa": "texto libre con las respuestas"
}
```

### Ejemplos Válidos:

#### 1. Respuestas numeradas con alternativas:
```json
{
  "respuesta_completa": "1. b\n2. c\n3. a\n4. d\n5. b"
}
```

#### 2. Respuestas de desarrollo:
```json
{
  "respuesta_completa": "1. La fuerza es igual a masa por aceleración\n2. Newton\n3. [sin responder]\n4. F=ma"
}
```

#### 3. Respuestas mixtas (algunas respondidas, otras no):
```json
{
  "respuesta_completa": "1. b\n2. c\n3. \n4. d\n5. "
}
```

#### 4. Texto libre sin estructura:
```json
{
  "respuesta_completa": "Profe, solo sé que la respuesta de la primera es b, las demás no las sé"
}
```

---

## 🎯 Formato Recomendado para el Frontend

Para obtener mejores resultados en la corrección automática, se recomienda que el frontend capture las respuestas de forma estructurada:

### Opción A: JSON estructurado por pregunta (IDEAL)

```json
{
  "respuestas": {
    "1": "Newton",
    "2": "Segunda ley de Newton",
    "3": "",
    "4": "F = m * a",
    "5": null
  }
}
```

**Ventajas:**
- OpenAI puede identificar fácilmente qué preguntas no fueron respondidas
- Permite retroalimentación específica por pregunta
- Cálculo de nota más preciso
- Fácil de parsear y validar

**Implementación en Frontend:**
```javascript
const respuestas = {};
for (let i = 1; i <= totalPreguntas; i++) {
  const respuesta = document.getElementById(`pregunta_${i}`).value.trim();
  respuestas[i] = respuesta || null; // null si está vacío
}

const payload = {
  alumno_id: alumnoId,
  evaluacion_id: evaluacionId,
  respuestas: JSON.stringify({ respuestas })
};
```

### Opción B: Texto numerado (ACTUAL)

```json
{
  "respuesta_completa": "1. respuesta 1\n2. respuesta 2\n3. [sin responder]\n4. respuesta 4"
}
```

**Implementación en Frontend:**
```javascript
let textoCompleto = "";
for (let i = 1; i <= totalPreguntas; i++) {
  const respuesta = document.getElementById(`pregunta_${i}`).value.trim();
  textoCompleto += `${i}. ${respuesta || '[sin responder]'}\n`;
}

const payload = {
  alumno_id: alumnoId,
  evaluacion_id: evaluacionId,
  respuestas: JSON.stringify({ respuesta_completa: textoCompleto })
};
```

---

## 🤖 Cómo OpenAI Interpreta las Respuestas

El sistema de corrección automática con OpenAI:

1. **Cuenta todas las preguntas** en el contenido de la evaluación
2. **Identifica preguntas respondidas vs. no respondidas**
3. **Asigna 0 puntos** a preguntas sin responder, vacías o marcadas como "sin responder"
4. **Calcula la nota sobre el TOTAL** de preguntas, no solo las respondidas

### Ejemplo de Cálculo:

```
Evaluación: 15 preguntas
Respondidas: 12 preguntas
Correctas: 9 preguntas

Puntaje = (9 correctas / 15 totales) × 100 = 60%
Nota = 5.5 (según escala chilena)
```

**❌ MAL (como era antes):**
```
Puntaje = (9 correctas / 12 respondidas) × 100 = 75% ❌ INCORRECTO
```

---

## 🔴 Manejo de Errores

Si OpenAI falla al corregir:

1. **Nota asignada:** 1.0 (temporal)
2. **Estado:** Marcado para corrección manual
3. **Mensaje al estudiante:**
   ```
   ⚠️ ERROR EN CORRECCIÓN AUTOMÁTICA

   La corrección automática no estuvo disponible temporalmente.
   Esta evaluación ha sido marcada para corrección manual por el profesor.

   Se asignó nota 1.0 temporalmente. El profesor revisará y actualizará tu nota.
   ```

**Ya NO se asignan notas aleatorias como fallback** ✅

---

## 📊 Estructura del Reporte de Corrección

OpenAI devuelve un JSON con:

```json
{
  "total_preguntas": 15,
  "preguntas_respondidas": 12,
  "preguntas_correctas": 9,
  "puntaje_porcentaje": 60.0,
  "nota": 5.5,
  "fortalezas": [
    "Excelente comprensión de conceptos X"
  ],
  "areas_mejora": [
    "Necesita reforzar concepto Y",
    "Dejó sin responder las preguntas 5, 8 y 12"
  ],
  "patrones_errores": [
    "Tendencia a omitir preguntas complejas"
  ],
  "progreso_observado": "Comprensión parcial...",
  "recomendaciones_estudio": [
    "Revisar capítulo X",
    "Practicar responder todas las preguntas"
  ],
  "ejercicios_recomendados": [
    "Resolver problemas similares",
    "Practicar evaluaciones completas"
  ],
  "retroalimentacion_general": "Tu desempeño muestra..."
}
```

---

## 🎓 Escala de Notas Chilena

| Rango de Nota | Porcentaje | Descripción |
|---------------|------------|-------------|
| 1.0 - 3.9 | 0% - 39% | Reprobado |
| 4.0 - 4.9 | 40% - 59% | Mínimo aprobatorio |
| 5.0 - 5.9 | 60% - 69% | Bueno |
| 6.0 - 6.4 | 70% - 84% | Muy bueno |
| 6.5 - 7.0 | 85% - 100% | Excelente |

---

## 🚀 Próximos Pasos Recomendados

### Para el Frontend:

1. **Migrar al formato estructurado** (Opción A) para mejor precisión
2. **Validar que el estudiante vea todas las preguntas** antes de enviar
3. **Mostrar contador** de preguntas respondidas vs. totales
4. **Confirmar envío** si hay preguntas sin responder
5. **Mostrar claramente** el reporte de corrección con todos los campos

### Para el Backend:

- ✅ Prompt mejorado para contar preguntas
- ✅ Fallback sin notas aleatorias
- ⏳ Agregar endpoint para corrección manual del profesor
- ⏳ Logging de errores de OpenAI para monitoreo
- ⏳ Validación de formato de respuestas (opcional)

---

## 📞 Soporte

Si tienes preguntas sobre el formato de respuestas o encuentras problemas con la corrección automática, revisa los logs del backend o contacta al equipo de desarrollo.
