# Correcciones Aplicadas - Sistema de Invitaciones y Evaluaciones

**Fecha:** 2025-01-13
**Problemas resueltos:**
1. Error de "ID duplicado" reportado incorrectamente al invitar alumnos
2. Error "alumno no está asignado a evaluación" cuando alumno se registra después de habilitar evaluación

---

## 📋 Resumen de Cambios

### ✅ Fix 1: Manejo de errores mejorado en invitaciones
**Archivos modificados:**
- `backend/src/routes/invitaciones.py`

**Cambios:**
- Importado `psycopg2.errors` para capturar errores específicos de PostgreSQL
- Reemplazado `except Exception` genérico por captura específica de `UniqueViolation`
- Mensajes de error más precisos y descriptivos

**Líneas modificadas:**
- Línea 12: Agregado `import psycopg2.errors`
- Líneas 66-71: Manejo específico de UniqueViolation vs otros errores
- Líneas 106-110: Manejo específico para errores al crear invitaciones

**Antes:**
```python
except Exception:
    correos_invalidos.append(f"{correo} (ya matriculado)")
```

**Después:**
```python
except psycopg2.errors.UniqueViolation:
    correos_invalidos.append(f"{correo} (ya matriculado)")
except Exception as e:
    correos_invalidos.append(f"{correo} (error al matricular: {str(e)})")
```

---

### ✅ Fix 2: Auto-asignación de alumnos a evaluaciones existentes
**Archivos creados:**
- `backend/migrations/002_auto_asignar_alumnos_evaluaciones.sql`

**Solución:**
- Trigger de PostgreSQL que se activa automáticamente al matricular un alumno
- Busca todas las evaluaciones de la asignatura
- Crea registros en `alumno_evaluacion` para cada evaluación existente
- Usa `ON CONFLICT DO NOTHING` para evitar duplicados

**Componentes:**
1. **Función:** `auto_asignar_evaluaciones_a_alumno()`
   - Se ejecuta después de INSERT en `alumno_asignatura`
   - Inserta en `alumno_evaluacion` con nota=NULL y completada=0

2. **Trigger:** `trigger_auto_asignar_evaluaciones`
   - Se dispara AFTER INSERT en `alumno_asignatura`
   - Ejecuta la función automáticamente

**Flujo nuevo:**
```
Alumno se matricula → Trigger → Auto-asigna a todas las evaluaciones
```

---

### ✅ Fix 3: Manejo de errores mejorado en registro
**Archivos modificados:**
- `backend/src/routes/auth.py`

**Cambios:**
- Importado `psycopg2.errors`
- Manejo específico de UniqueViolation y ForeignKeyViolation
- Rollback explícito en caso de error al matricular
- Mensajes de error más claros

**Líneas modificadas:**
- Línea 6: Agregado `import psycopg2.errors`
- Líneas 129-146: Try/except específico para INSERT en alumno_asignatura
- Líneas 166-172: Captura de UniqueViolation a nivel general

**Mejoras:**
- Detecta si alumno ya está matriculado
- Detecta si la asignatura fue eliminada (FK violation)
- Detecta si el correo ya está registrado

---

## 🚀 Cómo Aplicar los Cambios

### Paso 1: Verificar cambios en código
Los archivos Python ya están actualizados:
- ✅ `backend/src/routes/invitaciones.py`
- ✅ `backend/src/routes/auth.py`

### Paso 2: Aplicar migración de base de datos

**Opción A: Aplicar manualmente con psql**
```bash
psql -U postgres -d valparaiso_db -f backend/migrations/002_auto_asignar_alumnos_evaluaciones.sql
```

**Opción B: Aplicar desde Railway CLI (si usas Railway)**
```bash
railway run psql < backend/migrations/002_auto_asignar_alumnos_evaluaciones.sql
```

**Opción C: Conectarse a Railway y ejecutar**
1. Ve a tu proyecto en Railway
2. Abre la terminal de PostgreSQL
3. Copia y pega el contenido de `002_auto_asignar_alumnos_evaluaciones.sql`

### Paso 3: Verificar que la migración se aplicó
```sql
-- Verificar que la función existe
SELECT proname FROM pg_proc WHERE proname = 'auto_asignar_evaluaciones_a_alumno';

-- Verificar que el trigger existe
SELECT tgname FROM pg_trigger WHERE tgname = 'trigger_auto_asignar_evaluaciones';
```

Deberías ver:
```
          proname
----------------------------
 auto_asignar_evaluaciones_a_alumno

          tgname
--------------------------
 trigger_auto_asignar_evaluaciones
```

### Paso 4: Reiniciar el backend
```bash
cd backend
# Detener el servidor si está corriendo
# Reiniciar
python main.py
```

---

## 🧪 Cómo Probar las Correcciones

### Test 1: Error de "ID duplicado" corregido
```bash
# 1. Invitar un alumno existente a una asignatura donde ya está matriculado
curl -X POST http://localhost:8000/invitaciones/enviar \
  -H "Content-Type: application/json" \
  -d '{
    "correos": "alumno@example.com",
    "asignatura_id": 1
  }' \
  -G --data-urlencode "profesor_email=prof@example.com"

# Resultado esperado:
# {
#   "correos_invalidos": ["alumno@example.com (ya matriculado)"]
# }
# (Antes decía "ID duplicado", ahora es más específico)
```

### Test 2: Auto-asignación a evaluaciones funciona
```bash
# Escenario:
# 1. Crear asignatura
# 2. Habilitar evaluación en la asignatura
# 3. Invitar alumno nuevo
# 4. Alumno se registra con token
# 5. Verificar que el alumno tiene acceso a la evaluación

# Paso 1: Crear evaluación
curl -X POST http://localhost:8000/evaluaciones/habilitar \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Test Quiz",
    "fecha": "2025-12-01",
    "hora": "10:00:00",
    "asignatura_id": 1,
    "contenido": "Pregunta 1: ¿Qué es Python?",
    "respuestas_correctas": "1. Un lenguaje de programación"
  }'

# Paso 2: Invitar alumno nuevo
curl -X POST http://localhost:8000/invitaciones/enviar \
  -H "Content-Type: application/json" \
  -d '{
    "correos": "nuevo_alumno@example.com",
    "asignatura_id": 1
  }' \
  -G --data-urlencode "profesor_email=prof@example.com"

# Paso 3: Registrar con token (usa el token de la respuesta anterior)
curl -X POST http://localhost:8000/auth/registro-con-token \
  -H "Content-Type: application/json" \
  -d '{
    "token": "TOKEN_AQUI",
    "nombre": "Alumno Nuevo",
    "password": "password123",
    "malla": "2024"
  }'

# Paso 4: Verificar evaluaciones pendientes (usa el alumno_id de la respuesta)
curl http://localhost:8000/alumnos/ALUMNO_ID/evaluaciones/pendientes

# Resultado esperado:
# Debe incluir "Test Quiz" en la lista de evaluaciones pendientes
# ✅ Antes: Error 404 al intentar submit
# ✅ Ahora: Aparece en evaluaciones pendientes y puede hacer submit
```

### Test 3: Verificar trigger con SQL
```sql
-- 1. Verificar evaluaciones existentes
SELECT id, nombre FROM evaluacion WHERE asignatura_id = 1;

-- 2. Crear alumno de prueba
INSERT INTO usuario (email, password_hash, rol)
VALUES ('test_trigger@example.com', 'hash', 'alumno')
RETURNING id;
-- Anota el usuario_id

INSERT INTO alumno (nombre, correo, malla, usuario_id)
VALUES ('Test Trigger', 'test_trigger@example.com', '2024', USUARIO_ID_AQUI)
RETURNING id;
-- Anota el alumno_id

-- 3. Matricular (esto debería activar el trigger)
INSERT INTO alumno_asignatura (alumno_id, asignatura_id)
VALUES (ALUMNO_ID_AQUI, 1);

-- 4. Verificar que se crearon los registros automáticamente
SELECT * FROM alumno_evaluacion WHERE alumno_id = ALUMNO_ID_AQUI;

-- Resultado esperado:
-- Debe haber un registro por cada evaluación de la asignatura 1
-- Con nota=NULL y completada=0
```

---

## 📊 Impacto de los Cambios

### Antes de las correcciones:
❌ Error confuso: "ID duplicado" cuando en realidad era otro problema
❌ Alumnos que se registraban tarde no podían hacer evaluaciones
❌ Mensajes de error genéricos dificultaban debugging

### Después de las correcciones:
✅ Mensajes de error precisos y descriptivos
✅ Alumnos se auto-asignan a evaluaciones existentes al matricularse
✅ Captura específica de errores de base de datos
✅ Mejor experiencia de usuario y debugging

---

## 🔄 Rollback (si es necesario)

Si necesitas deshacer la migración:

```sql
-- Eliminar trigger y función
DROP TRIGGER IF EXISTS trigger_auto_asignar_evaluaciones ON alumno_asignatura;
DROP FUNCTION IF EXISTS auto_asignar_evaluaciones_a_alumno();
```

Para deshacer cambios en código:
```bash
git checkout HEAD -- backend/src/routes/invitaciones.py
git checkout HEAD -- backend/src/routes/auth.py
```

---

## 📝 Notas Adicionales

### Comportamiento del trigger:
- **Solo afecta nuevas matriculaciones:** No reasigna alumnos existentes
- **Idempotente:** Si un alumno ya está asignado, no duplica (ON CONFLICT DO NOTHING)
- **Automático:** No requiere cambios en código Python

### Migración de datos existentes (opcional):
Si tienes alumnos ya matriculados que no están asignados a evaluaciones:

```sql
-- Ejecutar una sola vez para "reparar" datos existentes
INSERT INTO alumno_evaluacion (alumno_id, evaluacion_id, nota, completada)
SELECT
    aa.alumno_id,
    e.id,
    NULL,
    0
FROM alumno_asignatura aa
INNER JOIN evaluacion e ON aa.asignatura_id = e.asignatura_id
LEFT JOIN alumno_evaluacion ae ON aa.alumno_id = ae.alumno_id AND e.id = ae.evaluacion_id
WHERE ae.alumno_id IS NULL  -- Solo donde NO existe asignación
ON CONFLICT (alumno_id, evaluacion_id) DO NOTHING;
```

### Performance:
- **Trigger ligero:** Solo 1 INSERT por evaluación existente
- **Uso de índices:** La query usa índices existentes
- **Sin impacto en queries de lectura**

---

## ✅ Checklist de Validación

Después de aplicar las correcciones, verifica:

- [ ] La migración SQL se ejecutó sin errores
- [ ] La función `auto_asignar_evaluaciones_a_alumno` existe
- [ ] El trigger `trigger_auto_asignar_evaluaciones` existe
- [ ] El backend se reinició correctamente
- [ ] No hay errores de import en Python (psycopg2.errors)
- [ ] Test 1 pasa: Mensaje correcto al invitar alumno duplicado
- [ ] Test 2 pasa: Alumno nuevo puede ver y hacer evaluaciones existentes
- [ ] Test 3 pasa: Verificación SQL del trigger funciona

---

## 🆘 Troubleshooting

### Error: "module 'psycopg2' has no attribute 'errors'"
**Solución:** Actualizar psycopg2
```bash
pip install --upgrade psycopg2-binary
# o
pip install --upgrade psycopg2
```

### Error: "function auto_asignar_evaluaciones_a_alumno() does not exist"
**Solución:** La migración no se aplicó
```bash
psql -U postgres -d valparaiso_db -f backend/migrations/002_auto_asignar_alumnos_evaluaciones.sql
```

### Error: "duplicate key value violates unique constraint"
**Causa:** Alumno ya está asignado a la evaluación
**Solución:** Esto está manejado por `ON CONFLICT DO NOTHING`, no debería ocurrir

### Los alumnos existentes siguen sin poder hacer evaluaciones
**Causa:** El trigger solo afecta nuevas matriculaciones
**Solución:** Ejecutar el script de migración de datos existentes (ver sección "Notas Adicionales")

---

## 📞 Contacto

Si encuentras problemas después de aplicar estas correcciones:
1. Revisa los logs del backend
2. Verifica los logs de PostgreSQL
3. Ejecuta los tests de validación
4. Revisa el checklist de validación

**Archivos clave para debugging:**
- `backend/src/routes/invitaciones.py:66-71` (Manejo errores matricula)
- `backend/src/routes/auth.py:129-146` (Manejo errores registro)
- `backend/migrations/002_auto_asignar_alumnos_evaluaciones.sql` (Trigger)
