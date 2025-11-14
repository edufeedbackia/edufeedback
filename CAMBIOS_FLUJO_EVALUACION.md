# Cambios en el Flujo de Creación de Evaluaciones

**Fecha:** 2025-01-13
**Archivo modificado:** `frontend/app/asignaturas/[id]/agregar-evaluacion/page.tsx`

---

## 📋 Resumen de Cambios

Se ha modificado completamente el flujo de creación de evaluaciones para darle más control al profesor sobre cuándo y cómo se muestra el preview de las evaluaciones generadas con n8n.

---

## ✅ Cambios Implementados

### 1. **Eliminada la función `extractEvaluation()`**

**Antes (líneas 82-139):**
```typescript
const extractEvaluation = (text: string): string => {
  // Función compleja que eliminaba frases conversacionales del LLM
  // Patrones de inicio, frases conversacionales, patrones de fin
  // ...
}
```

**Después:**
- ❌ Función completamente eliminada
- El profesor ahora puede editar manualmente el contenido generado

**Razón:** Ya que la evaluación es completamente editable, el profesor puede eliminar las frases conversacionales del LLM manualmente si lo desea.

---

### 2. **Nuevo estado: `showPreview`**

**Línea 35:**
```typescript
const [showPreview, setShowPreview] = useState(false)
```

**Función:** Controla cuándo se muestra el preview de la evaluación. El preview ahora NO se muestra automáticamente.

---

### 3. **Modificada función `sendMessageToN8N()`**

**Antes (líneas 308-314):**
```typescript
// Actualizar las preguntas generadas en el preview
const cleanedEvaluation = extractEvaluation(assistantMessage)
setGeneratedQuestions(cleanedEvaluation)

// Automáticamente generar respuestas correctas
if (cleanedEvaluation) {
  await generateCorrectAnswers(cleanedEvaluation)
}
```

**Después (línea 249):**
```typescript
// NO actualizar el preview automáticamente - el profesor debe presionar el botón
```

**Cambio:** Ya NO actualiza el preview ni genera respuestas automáticamente. El profesor decide cuándo hacerlo.

---

### 4. **Modificada función `generateCorrectAnswers()`**

**Antes:**
- Recibía las preguntas como parámetro
- Se llamaba automáticamente desde `sendMessageToN8N()`
- Limpiaba las respuestas con `extractEvaluation()`

**Después (líneas 261-290):**
```typescript
const generateCorrectAnswers = async () => {
  // Ya no recibe parámetros
  // Usa el contexto de la sesión de n8n

  const answersMessage = data.output || data.response || ...

  // Guardar las respuestas sin limpiar - el profesor puede editarlas
  setGeneratedAnswers(answersMessage)
}
```

**Cambios:**
- ✅ Sin parámetros (usa el sessionId para mantener contexto)
- ✅ NO limpia las respuestas con `extractEvaluation()`
- ✅ Se llama manualmente desde `handleSendToPreview()`

---

### 5. **Nueva función: `handleSendToPreview()`**

**Ubicación:** Líneas 292-307

```typescript
const handleSendToPreview = async () => {
  // Obtener el último mensaje del asistente
  const lastAssistantMessage = messages.filter(m => m.role === "assistant").pop()

  if (!lastAssistantMessage) {
    alert("No hay evaluación generada para enviar al preview")
    return
  }

  // Copiar el contenido al preview
  setGeneratedQuestions(lastAssistantMessage.content)
  setShowPreview(true)

  // Generar las respuestas automáticamente
  await generateCorrectAnswers()
}
```

**Función:**
1. Obtiene el último mensaje del asistente (la evaluación generada)
2. Lo copia a `generatedQuestions`
3. Activa el preview con `setShowPreview(true)`
4. Genera las respuestas automáticamente

---

### 6. **Nuevo botón: "Enviar al Preview"**

**Ubicación:** Líneas 422-433

```typescript
{hasUnsentAssistantMessage && (
  <div className="mb-4">
    <Button
      onClick={handleSendToPreview}
      className="w-full bg-green-600 hover:bg-green-700 text-white"
      disabled={isGeneratingAnswers}
    >
      <ArrowRight className="w-4 h-4 mr-2" />
      Enviar al Preview y Generar Respuestas
    </Button>
  </div>
)}
```

**Condición de aparición:**
```typescript
// Líneas 317-319
const hasUnsentAssistantMessage = messages.length > 0 &&
  messages[messages.length - 1]?.role === "assistant" &&
  !showPreview
```

**El botón aparece cuando:**
- ✅ Hay mensajes en el chat
- ✅ El último mensaje es del asistente (n8n respondió)
- ✅ El preview NO está visible aún

**El botón desaparece cuando:**
- ❌ Ya se presionó y el preview está visible
- ❌ No hay respuesta de n8n

---

### 7. **Preguntas ahora son EDITABLES**

**Antes (líneas 512-518):**
```typescript
<div className="whitespace-pre-wrap text-slate-700 leading-relaxed text-sm">
  {generatedQuestions}
</div>
```

**Después (líneas 477-482):**
```typescript
<textarea
  value={generatedQuestions}
  onChange={(e) => setGeneratedQuestions(e.target.value)}
  className="w-full h-full min-h-[400px] p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm whitespace-pre-wrap font-mono"
  placeholder="Las preguntas aparecerán aquí. Puedes editarlas."
/>
```

**Cambio:** Las preguntas ahora se muestran en un `<textarea>` editable en lugar de un `<div>` de solo lectura.

---

### 8. **Respuestas siempre editables (sin cambios)**

Las respuestas ya eran editables antes. Ahora simplemente se mantiene esa funcionalidad.

**Líneas 496-501:**
```typescript
<textarea
  value={generatedAnswers}
  onChange={(e) => setGeneratedAnswers(e.target.value)}
  className="..."
  placeholder="Las respuestas correctas aparecerán aquí. Puedes editarlas si es necesario."
/>
```

---

### 9. **Botón "Habilitar Evaluación" solo se activa con preview visible**

**Antes (línea 571):**
```typescript
disabled={!generatedQuestions || isEnabling}
```

**Después (línea 531):**
```typescript
disabled={!showPreview || isEnabling}
```

**Cambio:** Ahora requiere que el preview esté visible (que se haya presionado el botón "Enviar al Preview")

---

### 10. **Botones de exportación deshabilitados sin preview**

**Antes (líneas 493, 500):**
```typescript
disabled={!generatedQuestions}
```

**Después (líneas 454, 461):**
```typescript
disabled={!showPreview}
```

**Cambio:** Los botones de "Exportar a Excel" y "Descargar PDF" ahora se deshabilitan si el preview no está visible.

---

## 🔄 Nuevo Flujo Completo

```
1. Profesor escribe en el chat: "Crea 5 preguntas sobre cinemática"
   ↓
2. Click botón "Enviar" (ícono Send)
   ↓
3. Llamada a n8n → Genera evaluación con frases conversacionales del LLM
   ↓
4. Respuesta aparece en el chat (sin procesar)
   ↓
5. ⭐ NUEVO: Aparece botón verde "Enviar al Preview y Generar Respuestas"
   ↓
6. Profesor presiona el botón verde
   ↓
7. handleSendToPreview() se ejecuta:
   - Copia último mensaje del asistente → generatedQuestions
   - Muestra el preview (setShowPreview(true))
   - Llama a generateCorrectAnswers()
   ↓
8. n8n genera las respuestas (con contexto de la sesión)
   ↓
9. Respuestas aparecen en el textarea derecho
   ↓
10. Profesor puede editar TANTO preguntas como respuestas
    - Eliminar frases conversacionales del LLM manualmente
    - Corregir errores
    - Agregar o modificar preguntas/respuestas
   ↓
11. Profesor completa: nombre, fecha, hora
   ↓
12. Click "Habilitar Evaluación"
   ↓
13. POST a /evaluaciones/habilitar
   ↓
14. Redirige a /asignaturas/[id]
```

---

## 🎯 Flujo Comparativo

### Antes:
```
Chat → n8n responde → extractEvaluation() limpia automáticamente →
Preview aparece automáticamente → Respuestas se generan automáticamente →
Profesor solo puede editar respuestas → Habilitar
```

### Después:
```
Chat → n8n responde (sin limpiar) →
Botón "Enviar al Preview" aparece →
Profesor presiona botón →
Preview aparece + respuestas se generan →
Profesor puede editar TANTO preguntas como respuestas →
Habilitar
```

---

## 📊 Ventajas del Nuevo Flujo

### ✅ Control del Profesor
- El profesor decide cuándo enviar al preview
- Puede revisar la respuesta del LLM en el chat antes de enviarlo

### ✅ Edición Completa
- Puede editar las preguntas (antes era solo lectura)
- Puede eliminar frases conversacionales del LLM manualmente
- Puede modificar cualquier parte de la evaluación

### ✅ Flexibilidad
- Si la respuesta de n8n no es buena, puede enviar otro mensaje sin sobrescribir el preview
- Puede refinar la evaluación iterativamente en el chat antes de enviarla al preview

### ✅ Transparencia
- El profesor ve exactamente lo que n8n generó (sin filtros automáticos)
- Tiene control total sobre el contenido final

---

## 🔧 Líneas Clave Modificadas

| Línea | Cambio | Descripción |
|-------|--------|-------------|
| 7 | Agregado import | `ArrowRight` de lucide-react |
| 35 | Nuevo estado | `showPreview` para controlar visibilidad del preview |
| 82-139 | ❌ Eliminado | Función `extractEvaluation()` completa |
| 249 | Modificado | `sendMessageToN8N()` ya no actualiza preview |
| 261-290 | Modificado | `generateCorrectAnswers()` sin parámetros y sin limpiar |
| 292-307 | ✅ Nueva función | `handleSendToPreview()` |
| 317-319 | Nueva validación | `hasUnsentAssistantMessage` |
| 422-433 | ✅ Nuevo botón | "Enviar al Preview y Generar Respuestas" |
| 477-482 | Modificado | Preguntas en `<textarea>` editable |
| 454, 461 | Modificado | Botones de exportación con `disabled={!showPreview}` |
| 531 | Modificado | Botón habilitar con `disabled={!showPreview}` |

---

## 🧪 Cómo Probar los Cambios

### Test 1: Flujo básico
1. Ir a `/asignaturas/[id]/agregar-evaluacion`
2. Escribir: "Crea 3 preguntas sobre física"
3. ✅ Verificar que n8n responde en el chat
4. ✅ Verificar que el preview NO aparece automáticamente
5. ✅ Verificar que aparece botón verde "Enviar al Preview"
6. Click en el botón verde
7. ✅ Verificar que el preview aparece con las preguntas
8. ✅ Verificar que las respuestas se generan automáticamente
9. ✅ Verificar que TANTO preguntas como respuestas son editables

### Test 2: Edición de preguntas
1. Después de enviar al preview
2. Editar el textarea de preguntas
3. Eliminar frases del LLM como "Claro, aquí están..."
4. ✅ Verificar que los cambios se guardan
5. Click "Habilitar Evaluación"
6. ✅ Verificar que se envía el contenido editado

### Test 3: Botón desaparece
1. Enviar mensaje a n8n
2. ✅ Verificar que botón verde aparece
3. Click en botón verde
4. ✅ Verificar que botón verde desaparece
5. El preview permanece visible

### Test 4: Múltiples iteraciones
1. Enviar mensaje a n8n
2. NO presionar botón verde
3. Enviar otro mensaje refinando la consulta
4. ✅ Verificar que botón verde sigue visible
5. ✅ Verificar que el chat muestra todos los mensajes
6. Click en botón verde
7. ✅ Verificar que se copia el ÚLTIMO mensaje del asistente

---

## 🎨 Cambios Visuales

### Nuevo Botón
- **Color:** Verde (bg-green-600 hover:bg-green-700)
- **Icono:** ArrowRight →
- **Texto:** "Enviar al Preview y Generar Respuestas"
- **Ancho:** 100% (w-full)
- **Posición:** Entre el chat y el formulario de envío

### Preguntas Editables
- **Antes:** Texto plano en `<div>`
- **Después:** `<textarea>` con borde, focus ring, fuente monospace
- **Altura mínima:** 400px

---

## 📝 Notas Técnicas

### Mantenimiento del Contexto de n8n
- El `sessionId` se mantiene constante durante toda la sesión
- n8n recuerda el contexto de la conversación
- Al generar respuestas, n8n "recuerda" las preguntas que generó anteriormente
- No es necesario enviar las preguntas como parámetro

### Estado del Preview
- `showPreview` controla la visibilidad
- Una vez activado, permanece `true`
- No hay forma de "ocultar" el preview nuevamente (solo cancelando)

### Validación de Botón Verde
- Verifica que hay mensajes
- Verifica que el último es del asistente
- Verifica que el preview NO está visible
- Si alguna condición falla, el botón no aparece

---

## 🚀 Próximos Pasos Potenciales (Opcional)

Estas son mejoras opcionales que se podrían implementar en el futuro:

1. **Botón "Limpiar Preview":** Permitir al profesor resetear el preview y volver a generar
2. **Múltiples Versiones:** Guardar diferentes versiones de la evaluación generada
3. **Guardar Borradores:** Guardar evaluaciones sin habilitar
4. **Templates:** Permitir al profesor guardar templates de prompts para n8n
5. **Preview en Markdown:** Renderizar el preview con formato markdown
6. **Comparar Versiones:** Mostrar diff entre la respuesta original de n8n y la versión editada

---

## ✅ Checklist de Implementación

- [x] Eliminar función `extractEvaluation()`
- [x] Agregar estado `showPreview`
- [x] Modificar `sendMessageToN8N()` para no actualizar preview
- [x] Modificar `generateCorrectAnswers()` para usar sessionId
- [x] Crear función `handleSendToPreview()`
- [x] Agregar validación `hasUnsentAssistantMessage`
- [x] Agregar botón verde "Enviar al Preview"
- [x] Hacer preguntas editables (textarea)
- [x] Actualizar disabled de botón "Habilitar Evaluación"
- [x] Actualizar disabled de botones de exportación
- [x] Importar icono `ArrowRight`
- [x] Documentar cambios en este archivo

---

**Archivo modificado:** `frontend/app/asignaturas/[id]/agregar-evaluacion/page.tsx`
**Líneas agregadas:** ~50
**Líneas eliminadas:** ~70
**Funciones eliminadas:** 1 (extractEvaluation)
**Funciones nuevas:** 1 (handleSendToPreview)
**Componentes UI nuevos:** 1 botón verde

---

## 🎯 Resultado Final

El profesor ahora tiene **control total** sobre el flujo de creación de evaluaciones:
- Decide cuándo enviar al preview
- Puede editar completamente las preguntas y respuestas
- Ve la respuesta original de n8n sin filtros
- Puede refinar iterativamente antes de habilitar
