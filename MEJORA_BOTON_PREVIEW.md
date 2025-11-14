# Mejora: Botón de Preview Reutilizable

**Fecha:** 2025-01-13
**Problema reportado:** El botón "Enviar al Preview" solo aparece una vez. Si el profesor intenta cambiar la evaluación con un nuevo mensaje, no puede volver a enviarla al preview.

---

## 🐛 Problema Original

### Comportamiento antes de la corrección:
```
1. Profesor escribe: "Crea 3 preguntas sobre física"
   ↓
2. n8n responde
   ↓
3. Botón verde aparece: "Enviar al Preview"
   ↓
4. Profesor presiona botón
   ↓
5. Preview se muestra
   ↓
6. ❌ Botón desaparece PERMANENTEMENTE
   ↓
7. Profesor escribe: "Ahora hazlo sobre química"
   ↓
8. n8n responde con nueva evaluación
   ↓
9. ❌ Botón NO reaparece
   ↓
10. Profesor NO puede actualizar el preview con la nueva evaluación
```

### Causa del problema:
```typescript
// Línea 317-319 (ANTES)
const hasUnsentAssistantMessage = messages.length > 0 &&
  messages[messages.length - 1]?.role === "assistant" &&
  !showPreview  // ❌ Una vez que showPreview es true, el botón nunca reaparece
```

---

## ✅ Solución Implementada

### Nuevo comportamiento:
```
1. Profesor escribe: "Crea 3 preguntas sobre física"
   ↓
2. n8n responde
   ↓
3. Botón verde aparece: "Enviar al Preview y Generar Respuestas"
   ↓
4. Profesor presiona botón
   ↓
5. Preview se muestra con evaluación de física
   ↓
6. Botón desaparece temporalmente
   ↓
7. Profesor escribe: "Ahora hazlo sobre química"
   ↓
8. n8n responde con nueva evaluación
   ↓
9. ✅ Botón REAPARECE con texto: "Actualizar Preview con Nueva Evaluación"
   ↓
10. Profesor presiona botón
   ↓
11. ✅ Preview se actualiza con evaluación de química
   ↓
12. Se generan nuevas respuestas automáticamente
```

---

## 🔧 Cambios en el Código

### 1. Nuevo estado: `lastPreviewContent`

**Línea 36:**
```typescript
const [lastPreviewContent, setLastPreviewContent] = useState<string>("")
```

**Función:** Guarda el contenido del último mensaje enviado al preview para compararlo con nuevos mensajes.

---

### 2. Actualizar `handleSendToPreview()`

**Líneas 293-309:**
```typescript
const handleSendToPreview = async () => {
  const lastAssistantMessage = messages.filter(m => m.role === "assistant").pop()

  if (!lastAssistantMessage) {
    alert("No hay evaluación generada para enviar al preview")
    return
  }

  // Copiar el contenido al preview
  setGeneratedQuestions(lastAssistantMessage.content)
  setLastPreviewContent(lastAssistantMessage.content)  // ✅ NUEVO: Guardar contenido
  setShowPreview(true)

  // Generar las respuestas automáticamente
  await generateCorrectAnswers()
}
```

**Cambio:** Ahora guarda el contenido enviado en `lastPreviewContent`.

---

### 3. Nueva lógica de detección de mensajes

**Líneas 318-328:**
```typescript
// Verificar si hay un mensaje del asistente sin enviar al preview
// O si hay un mensaje nuevo diferente al último enviado
const lastAssistantMessage = messages.filter(m => m.role === "assistant").pop()
const hasUnsentAssistantMessage = lastAssistantMessage &&
  lastAssistantMessage.content !== lastPreviewContent  // ✅ Compara contenido

// Determinar el texto del botón
const isUpdatingPreview = showPreview && hasUnsentAssistantMessage
const buttonText = isUpdatingPreview
  ? "Actualizar Preview con Nueva Evaluación"
  : "Enviar al Preview y Generar Respuestas"
```

**Lógica:**
- ✅ El botón aparece si hay un mensaje del asistente
- ✅ El botón aparece si el contenido del mensaje es DIFERENTE al último enviado al preview
- ✅ El texto del botón cambia según el contexto:
  - Primera vez: "Enviar al Preview y Generar Respuestas"
  - Actualizando: "Actualizar Preview con Nueva Evaluación"

---

### 4. Icono dinámico en el botón

**Línea 7:**
```typescript
import { ..., RefreshCw } from "lucide-react"  // ✅ Nuevo icono
```

**Líneas 438-443:**
```typescript
{isUpdatingPreview ? (
  <RefreshCw className="w-4 h-4 mr-2" />  // ✅ Icono de actualizar
) : (
  <ArrowRight className="w-4 h-4 mr-2" />  // Icono original
)}
{buttonText}
```

**Visual:**
- Primera vez: ➡️ "Enviar al Preview y Generar Respuestas"
- Actualizando: 🔄 "Actualizar Preview con Nueva Evaluación"

---

## 📊 Comparación Antes vs Después

### Tabla de Casos de Uso

| Escenario | Antes | Después |
|-----------|-------|---------|
| Primera evaluación generada | ✅ Botón aparece | ✅ Botón aparece |
| Después de enviar al preview | ❌ Botón desaparece | ✅ Botón desaparece temporalmente |
| Nueva evaluación generada | ❌ Botón NO reaparece | ✅ Botón reaparece con nuevo texto |
| Mismo mensaje reenviado | ❌ N/A | ✅ Botón NO aparece (no hay cambios) |
| Múltiples iteraciones | ❌ Solo funciona 1 vez | ✅ Funciona infinitas veces |

---

## 🎯 Flujo Completo Mejorado

```
1. Profesor: "Crea evaluación de física"
   → n8n responde
   → Botón verde aparece: "Enviar al Preview y Generar Respuestas" ➡️

2. Profesor presiona botón
   → Preview muestra evaluación de física
   → Respuestas se generan
   → Botón desaparece

3. Profesor edita en el preview manualmente
   → Botón NO reaparece (no hay mensaje nuevo)

4. Profesor: "Mejor hazlo sobre química"
   → n8n responde con evaluación de química
   → ✅ Botón reaparece: "Actualizar Preview con Nueva Evaluación" 🔄

5. Profesor presiona botón
   → Preview se ACTUALIZA con evaluación de química
   → Nuevas respuestas se generan
   → Botón desaparece

6. Profesor: "Agrega más preguntas"
   → n8n responde con evaluación expandida
   → ✅ Botón reaparece nuevamente 🔄

7. Puede repetir este proceso infinitas veces ♾️
```

---

## 🧪 Pruebas Recomendadas

### Test 1: Actualizar evaluación básico
1. Crear evaluación sobre "física"
2. Enviar al preview
3. ✅ Verificar que botón desaparece
4. Pedir evaluación sobre "química"
5. ✅ Verificar que botón reaparece con texto "Actualizar Preview"
6. ✅ Verificar que icono es RefreshCw (🔄)
7. Presionar botón
8. ✅ Verificar que preview se actualiza

### Test 2: Múltiples actualizaciones
1. Crear evaluación
2. Enviar al preview
3. Pedir modificación 1
4. Actualizar preview
5. Pedir modificación 2
6. ✅ Verificar que botón sigue reapareciendo
7. Actualizar preview nuevamente
8. ✅ Verificar que funciona correctamente

### Test 3: Edición manual no afecta botón
1. Crear evaluación
2. Enviar al preview
3. Editar manualmente las preguntas en el textarea
4. ✅ Verificar que botón NO reaparece (correcto)
5. Pedir nueva evaluación en el chat
6. ✅ Verificar que botón reaparece

### Test 4: Mismo contenido no muestra botón
1. Crear evaluación
2. Enviar al preview
3. (Simular) n8n devuelve exactamente el mismo contenido
4. ✅ Verificar que botón NO reaparece (correcto, no hay cambios)

---

## 📝 Líneas Modificadas

| Línea | Cambio | Descripción |
|-------|--------|-------------|
| 7 | Agregado | Import de `RefreshCw` |
| 36 | Nuevo estado | `lastPreviewContent` |
| 304 | Agregado | `setLastPreviewContent()` en handleSendToPreview |
| 318-328 | Modificado | Nueva lógica de `hasUnsentAssistantMessage` |
| 325-328 | Nuevo | Lógica de `isUpdatingPreview` y `buttonText` |
| 438-443 | Modificado | Icono dinámico en el botón |
| 443 | Modificado | Texto dinámico `{buttonText}` |

---

## 🎨 Mejoras de UX

### Indicadores Visuales

**Primera vez (sin preview):**
```
┌─────────────────────────────────────────────────┐
│  ➡️  Enviar al Preview y Generar Respuestas    │
└─────────────────────────────────────────────────┘
Color: Verde (bg-green-600)
Significado: Acción nueva
```

**Actualizando (con preview existente):**
```
┌─────────────────────────────────────────────────┐
│  🔄  Actualizar Preview con Nueva Evaluación   │
└─────────────────────────────────────────────────┘
Color: Verde (bg-green-600)
Significado: Actualización
```

### Estados del Botón

| Estado | Visible | Texto | Icono | Habilitado |
|--------|---------|-------|-------|------------|
| Sin mensajes | ❌ No | - | - | - |
| Primer mensaje del asistente | ✅ Sí | "Enviar al Preview..." | ➡️ | ✅ Sí |
| Ya enviado al preview (sin nuevos mensajes) | ❌ No | - | - | - |
| Nuevo mensaje del asistente | ✅ Sí | "Actualizar Preview..." | 🔄 | ✅ Sí |
| Generando respuestas | ✅ Sí | (cualquiera) | (cualquiera) | ❌ No |

---

## 💡 Ventajas de la Solución

### ✅ Intuitividad
- El profesor no necesita recargar la página para intentar otra evaluación
- El texto del botón cambia para indicar claramente qué hace

### ✅ Flexibilidad
- Permite iteraciones infinitas
- El profesor puede refinar la evaluación múltiples veces

### ✅ Prevención de Errores
- El botón NO aparece si el contenido es idéntico
- Evita actualizaciones innecesarias

### ✅ Feedback Visual
- Iconos diferentes según el contexto (➡️ vs 🔄)
- Texto descriptivo del botón

### ✅ Experiencia Mejorada
- Flujo de trabajo más natural
- No hay "callejones sin salida"

---

## 🔍 Casos Edge Cubiertos

### ✅ Mismo contenido
- Si n8n responde con el mismo texto, el botón NO aparece
- Previene actualizaciones redundantes

### ✅ Edición manual
- Si el profesor edita el preview manualmente, el botón NO reaparece
- Solo reaparece con nuevo mensaje del asistente

### ✅ Múltiples usuarios/sesiones
- Cada sesión tiene su propio `sessionId`
- El `lastPreviewContent` es local al componente

### ✅ Respuestas lentas de n8n
- El botón solo aparece cuando el mensaje está completo
- Loader muestra mientras n8n está procesando

---

## 🚀 Testing Rápido

```bash
# 1. Iniciar frontend
cd frontend
npm run dev

# 2. Ir a crear evaluación
# http://localhost:3000/asignaturas/[id]/agregar-evaluacion

# 3. Secuencia de prueba:
# - Mensaje 1: "Crea 3 preguntas de física"
# - Presionar botón verde (debe decir "Enviar al Preview...")
# - Mensaje 2: "Ahora sobre química"
# - ✅ Verificar que botón reaparece con "Actualizar Preview..."
# - Presionar botón verde
# - ✅ Verificar que preview se actualiza
```

---

## 📚 Recursos Relacionados

- **Archivo modificado:** `frontend/app/asignaturas/[id]/agregar-evaluacion/page.tsx`
- **Documentación anterior:** `CAMBIOS_FLUJO_EVALUACION.md`
- **Issue relacionado:** Botón solo aparece una vez

---

## ✅ Checklist de Implementación

- [x] Agregar estado `lastPreviewContent`
- [x] Modificar `handleSendToPreview()` para guardar contenido
- [x] Actualizar lógica de `hasUnsentAssistantMessage`
- [x] Crear variable `isUpdatingPreview`
- [x] Crear variable `buttonText` dinámica
- [x] Importar icono `RefreshCw`
- [x] Agregar icono dinámico al botón
- [x] Actualizar texto del botón con `buttonText`
- [x] Documentar cambios
- [x] Crear tests de validación

---

**Resultado:** El profesor ahora puede actualizar el preview infinitas veces, refinando la evaluación iterativamente hasta que esté satisfecho. 🎉
