# Fix: Corrección de Problema de Zonas Horarias en Evaluaciones

**Fecha:** 1 de Diciembre, 2025
**Versión:** 1.0.0

## Problema Identificado

El sistema presentaba un error de sincronización de zonas horarias entre el backend y frontend que causaba:

1. **Validación incorrecta al crear evaluaciones**: No se podía crear una evaluación para el mismo día (ej: lunes 1 de diciembre a las 23:00, siendo las 22:26)
2. **Temporizador desincronizado**: El contador mostraba tiempo incorrecto (ej: 34 minutos cuando faltaban 1464 minutos)
3. **Problema solo en producción**: El issue ocurría en Railway/Vercel pero no en desarrollo local

### Causa Raíz

- **Backend**: Usaba `timezone(timedelta(hours=-3))` - zona horaria **FIJA** en UTC-3, sin considerar el horario de verano (DST)
- **Frontend**: Usaba `new Date()` sin información de zona horaria, interpretando fechas como hora local del navegador
- **Servidores en producción**: Railway/Vercel generalmente ejecutan en UTC (0), creando un desfase de 3-4 horas

## Solución Implementada

### 1. Backend (`backend/src/routes/evaluaciones.py`)

#### Cambio 1: Uso de `zoneinfo` en lugar de `timezone`

**Antes:**
```python
from datetime import datetime, date, time, timezone, timedelta
CHILE_TZ = timezone(timedelta(hours=-3))
```

**Después:**
```python
from datetime import datetime, date, time
from zoneinfo import ZoneInfo
CHILE_TZ = ZoneInfo("America/Santiago")
```

**Beneficio:** `zoneinfo` maneja automáticamente el horario de verano (DST) de Chile, ajustándose entre UTC-3 (verano) y UTC-4 (invierno).

#### Cambio 2: Endpoint para sincronización de hora

**Nuevo endpoint:** `/evaluaciones/server-time`

```python
@router.get("/server-time")
def obtener_hora_servidor():
    """Devuelve la hora actual del servidor en zona horaria de Chile."""
    ahora = get_chile_time()
    return {
        "datetime": ahora.isoformat(),
        "timestamp": int(ahora.timestamp() * 1000),
        "timezone": "America/Santiago"
    }
```

**Uso:** Permite al frontend sincronizarse con la hora del servidor si es necesario.

#### Cambio 3: Timestamps en endpoint de contenido

**Modificación:** `/evaluaciones/{evaluacion_id}/contenido`

```python
@router.get("/{evaluacion_id}/contenido")
def obtener_contenido_evaluacion(evaluacion_id: int):
    # ... código existente ...

    # Agregar timestamps calculados en zona horaria de Chile
    fecha_hora_inicio = datetime.strptime(f"{fecha_str} {hora_str}", "%Y-%m-%d %H:%M:%S")
    fecha_hora_inicio = fecha_hora_inicio.replace(tzinfo=CHILE_TZ)
    evaluacion_dict['timestamp_inicio'] = int(fecha_hora_inicio.timestamp() * 1000)

    if evaluacion_dict.get('hora_termino'):
        fecha_hora_termino = datetime.strptime(f"{fecha_str} {hora_termino_str}", "%Y-%m-%d %H:%M:%S")
        fecha_hora_termino = fecha_hora_termino.replace(tzinfo=CHILE_TZ)
        evaluacion_dict['timestamp_termino'] = int(fecha_hora_termino.timestamp() * 1000)

    return evaluacion_dict
```

**Beneficio:** El frontend recibe timestamps Unix precisos calculados en hora de Chile, eliminando ambigüedad.

### 2. Frontend (`frontend/app/alumno/asignaturas/[id]/evaluaciones/[evaluacionId]/tomar/page.tsx`)

#### Cambio 1: Interface actualizada

```typescript
interface Evaluacion {
  id: number
  nombre: string
  fecha: string
  hora: string
  hora_termino?: string
  contenido: string
  asignatura_id: number
  timestamp_inicio?: number      // NUEVO
  timestamp_termino?: number     // NUEVO
}
```

#### Cambio 2: Cálculo del temporizador usando timestamps

**Antes:**
```typescript
const ahora = new Date()
const fechaHoraInicio = new Date(evaluacion.fecha)
fechaHoraInicio.setHours(horaInicioH, horaInicioM, 0, 0)
// Comparación con hora local del navegador
```

**Después:**
```typescript
const ahora = Date.now()  // Timestamp en ms

// Usar timestamps del servidor (preferido)
if (evaluacion.timestamp_inicio) {
  timestampInicio = evaluacion.timestamp_inicio
  timestampTermino = evaluacion.timestamp_termino || null
} else {
  // Fallback para retrocompatibilidad
  const fechaHoraInicio = new Date(evaluacion.fecha + 'T' + evaluacion.hora)
  timestampInicio = fechaHoraInicio.getTime()
}

// Comparación usando timestamps Unix (independiente de zona horaria)
if (ahora < timestampInicio) {
  // Evaluación no disponible aún
}
```

**Beneficio:**
- Comparación precisa usando timestamps Unix (independientes de zona horaria)
- Fallback para retrocompatibilidad con evaluaciones existentes
- Cálculo correcto independiente de la zona horaria del navegador del usuario

## Requisitos

- **Python:** 3.9+ (para `zoneinfo`)
- **Sistema Operativo:** Linux/macOS con base de datos de zonas horarias IANA
  - En Railway/Vercel esto está disponible por defecto
  - Para Windows, se requiere instalar `tzdata`: `pip install tzdata`

## Verificación

### Test Manual del Backend

```bash
python3 test_timezone_fix.py
```

Salida esperada:
```
Hora actual en Chile: 2025-12-01 22:35:15.798680-03:00
✓ VÁLIDO: La evaluación está en el futuro
```

### Test en Producción

1. **Crear evaluación para el mismo día:**
   - Fecha: [Hoy]
   - Hora: [30 minutos en el futuro]
   - Resultado esperado: ✓ Creación exitosa

2. **Verificar temporizador:**
   - Acceder como alumno
   - El temporizador debe mostrar el tiempo correcto hasta el inicio
   - Debe coincidir con el tiempo real

## Archivos Modificados

```
backend/src/routes/evaluaciones.py (líneas 1-151)
  - Importación de zoneinfo
  - Nuevo endpoint /server-time
  - Modificación de /contenido para incluir timestamps

frontend/app/alumno/asignaturas/[id]/evaluaciones/[evaluacionId]/tomar/page.tsx (líneas 9-176)
  - Interface Evaluacion actualizada
  - Lógica del temporizador usando timestamps
```

## Migración

### Base de Datos
**No requiere migración de base de datos.** Los cambios son solo en la lógica de validación y cálculo.

### Despliegue
1. Hacer commit de los cambios
2. Push a repositorio
3. Deploy automático en Railway/Vercel
4. Verificar que funcione correctamente

## Notas Importantes

- **Horario de Verano (DST):** El sistema ahora se ajusta automáticamente cuando Chile cambia entre horario de verano (UTC-3) e invierno (UTC-4)
- **Retrocompatibilidad:** El frontend incluye fallback para evaluaciones creadas antes del fix
- **Timestamps Unix:** Usamos milisegundos para compatibilidad con JavaScript `Date.now()`

## Testing Recomendado

1. ✅ Crear evaluación para hoy (30 minutos en el futuro)
2. ✅ Crear evaluación para mañana
3. ✅ Verificar temporizador como alumno
4. ✅ Verificar que evaluaciones antiguas sigan funcionando
5. ✅ Probar en diferentes zonas horarias (VPN)

## Autor

**Claude Code**
Fecha: 1 de Diciembre, 2025
