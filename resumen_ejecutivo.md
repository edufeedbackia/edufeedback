# RESUMEN EJECUTIVO - Flujo de Invitaciones y Asignaciones

## ÁRBOL DE DECISIONES - INVITAR ALUMNO

```
POST /invitaciones/enviar (correo, asignatura_id)
│
├─ Validar asignatura existe
│  └─ NO → HTTPException 404
│
├─ Para cada correo:
│  │
│  ├─ Validar formato email (regex)
│  │  └─ INVÁLIDO → agregar a correos_invalidos
│  │
│  ├─ SELECT alumno WHERE correo = %s
│  │  │
│  │  ├─ EXISTE
│  │  │  ├─ INSERT alumno_asignatura (alumno_id, asignatura_id)
│  │  │  │  ├─ SUCCESS → agregar a alumnos_matriculados
│  │  │  │  └─ ERROR (duplicate key) → agregar a correos_invalidos "ya matriculado"
│  │  │  │
│  │  │
│  │  └─ NO EXISTE
│  │     │
│  │     ├─ SELECT FROM invitaciones_pendientes 
│  │     │  WHERE correo = %s AND asignatura_id = %s
│  │     │  │
│  │     │  ├─ EXISTE
│  │     │  │  ├─ Si usado=TRUE → error "invitación ya usada"
│  │     │  │  └─ Si usado=FALSE → error "invitación pendiente existente"
│  │     │  │
│  │     │  └─ NO EXISTE
│  │     │     ├─ Generar token = UUID()
│  │     │     ├─ INSERT invitaciones_pendientes (correo, asignatura_id, token)
│  │     │     │  ├─ SUCCESS → agregar a invitaciones_creadas
│  │     │     │  └─ ERROR → agregar a correos_invalidos (error message)
│  │     │     │
│
└─ RETURN resultado con:
   ├─ alumnos_matriculados[]
   ├─ invitaciones_creadas[]
   └─ correos_invalidos[]
```

---

## ÁRBOL DE DECISIONES - REGISTRO CON TOKEN

```
POST /auth/registro-con-token (token, nombre, password, malla)
│
├─ SELECT FROM invitaciones_pendientes WHERE token = %s
│  │
│  ├─ NO EXISTE → HTTPException 404 "Token inválido"
│  │
│  └─ EXISTE
│     │
│     ├─ Si usado=TRUE → HTTPException 400 "Invitación ya fue usada"
│     │
│     ├─ Si fecha_expiracion < NOW() → HTTPException 400 "Invitación expirada"
│     │
│     └─ VÁLIDO
│        │
│        ├─ SELECT FROM usuario WHERE email = correo_del_token
│        │  │
│        │  ├─ EXISTE → HTTPException 400 "Correo ya registrado"
│        │  │
│        │  └─ NO EXISTE
│        │     │
│        │     ├─ INSERT usuario (email, password_hash, rol='alumno')
│        │     │
│        │     ├─ INSERT alumno (nombre, correo, malla, usuario_id)
│        │     │
│        │     ├─ INSERT alumno_asignatura (alumno_id, asignatura_id)
│        │     │
│        │     ├─ UPDATE invitaciones_pendientes SET usado=TRUE, fecha_uso=NOW()
│        │     │
│        │     └─ RETURN success + alumno_id + asignatura_id
```

---

## ÁRBOL DE DECISIONES - HABILITAR EVALUACIÓN

```
POST /evaluaciones/habilitar (nombre, fecha, hora, contenido, respuestas_correctas, asignatura_id)
│
├─ INSERT evaluacion (asignatura_id, nombre, fecha, hora, contenido, respuestas_correctas)
│  └─ → evaluacion_id
│
├─ SELECT alumno_id FROM alumno_asignatura WHERE asignatura_id = %s
│  └─ → alumnos[] (todos matriculados en esa asignatura)
│
├─ Para cada alumno:
│  └─ INSERT alumno_evaluacion (alumno_id, evaluacion_id, nota=NULL, completada=0)
│
└─ RETURN
   ├─ evaluacion_id
   ├─ evaluacion_data
   └─ alumnos_asignados (count)
```

---

## ÁRBOL DE DECISIONES - ENVIAR RESPUESTAS EVALUACIÓN (SUBMIT)

```
POST /evaluaciones/submit (alumno_id, evaluacion_id, respuestas)
│
├─ SELECT FROM evaluacion WHERE id = %s
│  │
│  └─ NO EXISTE → HTTPException 404 "Evaluación no encontrada"
│
├─ SELECT FROM alumno_evaluacion WHERE alumno_id = %s AND evaluacion_id = %s
│  │
│  └─ NO EXISTE → HTTPException 404 "El alumno no está asignado"
│
├─ SELECT contenido, respuestas_correctas FROM evaluacion WHERE id = %s
│
├─ Llamar OpenAI.corregir_evaluacion(
│     contenido_evaluacion,
│     respuestas_correctas,
│     respuestas_alumno
│  )
│  │
│  ├─ SUCCESS
│  │  └─ resultado = {nota, puntaje_porcentaje, fortalezas, areas_mejora, ...}
│  │
│  └─ ERROR
│     ├─ Log error
│     ├─ Asignar nota_calculada = 1.0
│     └─ resultado = {error info + nota 1.0 + retroalimentación de error}
│
├─ UPDATE alumno_evaluacion
│  │ SET nota = %s,
│  │     completada = 1,
│  │     respuestas = %s,
│  │     retroalimentacion = JSON(resultado)
│  │ WHERE alumno_id = %s AND evaluacion_id = %s
│
└─ RETURN
   ├─ nota
   ├─ evaluacion_id
   └─ alumno_id
```

---

## QUERY CRITICAL: Obtener Evaluaciones Pendientes del Alumno

```sql
SELECT
    e.id as evaluacion_id,
    e.nombre as evaluacion_nombre,
    e.fecha,
    e.hora,
    a.id as asignatura_id,
    a.nombre as asignatura_nombre
FROM evaluacion e
INNER JOIN asignatura a ON e.asignatura_id = a.id
INNER JOIN alumno_asignatura aa ON a.id = aa.asignatura_id
LEFT JOIN alumno_evaluacion ae ON e.id = ae.evaluacion_id AND ae.alumno_id = %s
WHERE aa.alumno_id = %s
AND ae.nota IS NULL
ORDER BY e.fecha ASC, e.hora ASC
```

**LÓGICA:**
1. Obtiene evaluaciones de asignaturas donde alumno está matriculado
2. LEFT JOIN asegura que muestra evaluaciones sin nota
3. WHERE ae.nota IS NULL filtra solo pendientes

---

## SCHEMA RELACIONES

```
invitaciones_pendientes
    id (PK)
    correo (VARCHAR)
    asignatura_id (FK) ─────────────┐
    token (UNIQUE)                  │
    fecha_invitacion                │
    fecha_expiracion                │
    usado (BOOLEAN)                 │
    fecha_uso (NULL si no usado)    │
    invitado_por (profesor_email)   │
    CONSTRAINT UNIQUE(correo, asignatura_id) ← CAUSA ERROR DE DUPLICADO
                                    │
alumno                              │
    id (PK)                         │
    usuario_id (FK)                 │
    nombre                          │
    correo (UNIQUE)                 │
    malla                           │
    │                               │
    ├─ alumno_asignatura            │
    │      alumno_id (FK) ────────┐ │
    │      asignatura_id (FK) ────┼─┤
    │      anio (opcional)        │ │
    │      periodo (opcional)     │ │
    │      PK(alumno_id, asignatura_id) ← Previene duplicados
    │                             │ │
    └─ alumno_evaluacion          │ │
            alumno_id (FK) ────┐  │ │
            evaluacion_id (FK) ├──┤ │
            nota (1.0-7.0)     │  │ │
            completada         │  │ │
            respuestas (JSON)  │  │ │
            retroalimentacion  │  │ │
            PK(alumno_id, evaluacion_id) ← Previene notas duplicadas
                               │  │ │
asignatura                     │  │ │
    id (PK) ◄──────────────────┼──┘ │
    nombre                     │    │
    codigo (UNIQUE)            │    │
    seccion                    │    │
    carrera                    │    │
    descripcion                │    │
    │                          │    │
    ├─ evaluacion             │    │
    │      id (PK)            │    │
    │      asignatura_id (FK) ┘    │
    │      nombre                  │
    │      fecha                   │
    │      hora                    │
    │      contenido               │
    │      respuestas_correctas    │
    │                              │
    └─ profesor_asignatura    ◄────┘
            profesor_id (FK)
            asignatura_id (FK)
            PK(profesor_id, asignatura_id)

profesor
    id (PK)
    usuario_id (FK)
    nombre
    correo (UNIQUE)
    │
    └─ profesor_asignatura
            profesor_id (FK) ────┐
            asignatura_id (FK) ──┤
                                 │
usuario ◄───────────────────────┴──┐
    id (PK)                        │
    email (UNIQUE)                 │
    password_hash                  │
    rol (profesor|alumno|admin)    │
    creado_en                      │
                                   │
                                   └─ También vinculado a profesor.usuario_id
```

---

## ARCHIVOS CRÍTICOS Y LÍNEAS

| Función | Archivo | Línea | Descripción |
|---------|---------|-------|-------------|
| enviar_invitaciones | invitaciones.py | 15 | Endpoint POST /invitaciones/enviar |
| Constraint unique | migrations/001 | 18 | UNIQUE(correo, asignatura_id) |
| Verificación duplicado | invitaciones.py | 71-83 | SELECT invitación existente |
| crear_asignatura_completa | asignaturas.py | 28 | Crea asignatura + matricula alumnos |
| matricular_alumno | asignaturas.py | 215 | Endpoint para matricular |
| habilitar_evaluacion | evaluaciones.py | 191 | Crea evaluación y asigna a alumnos |
| enviar_respuestas | evaluaciones.py | 292 | Valida alumno en alumno_evaluacion |
| Verificación alumno | evaluaciones.py | 309-314 | Crítica: CHECK alumno está asignado |
| registro_con_token | auth.py | 66 | Registra alumno con token |
| obtener_evaluaciones_pendientes | alumnos.py | 111 | Evaluaciones con ae.nota IS NULL |
| corregir_evaluacion | openai_service.py | 13 | Corrige con OpenAI |

---

## VALIDACIONES CLAVE

### 1. Invitación Duplicada
- **Tabla:** invitaciones_pendientes
- **Constraint:** UNIQUE(correo, asignatura_id)
- **Manejado en:** invitaciones.py línea 73-83
- **Retorna:** Mensaje descriptivo, NO exception

### 2. Alumno Duplicado en Asignatura
- **Tabla:** alumno_asignatura
- **Constraint:** PRIMARY KEY(alumno_id, asignatura_id)
- **Manejado en:** asignaturas.py línea 89-93 try/except
- **Retorna:** Mensaje de error, NO INSERT

### 3. Nota Duplicada en Evaluación
- **Tabla:** alumno_evaluacion
- **Constraint:** PRIMARY KEY(alumno_id, evaluacion_id)
- **Manejado en:** evaluaciones.py línea 219
- **Retorna:** Si intenta INSERT dos veces → error

### 4. Nota Fuera de Rango
- **Constraint:** CHECK(nota >= 1.0 AND nota <= 7.0)
- **Validación en código:** openai_service.py línea 176-181
- **Conversión:** Si < 1.0 → 1.0, Si > 7.0 → 7.0

### 5. Token Expirado
- **Validación en:** auth.py línea 97-98, invitaciones.py línea 257-258
- **Expiración:** 7 días desde creación
- **Manejado:** HTTPException 400 "Invitación expirada"

---

## GAPS / ISSUES ENCONTRADOS

### 1. SIN AUTENTICACIÓN
```python
def enviar_invitaciones(invitacion: InvitacionCreate, profesor_email: str):
    # profesor_email viene del cliente, NO está autenticado
    # FLAW: Cualquiera puede invitar a cualquier asignatura
```

### 2. ENVÍO DE EMAILS NO IMPLEMENTADO
```python
# Línea 107-108 en invitaciones.py
# TODO: Enviar emails (actualmente solo retorna los datos)
# enviar_invitacion_asignatura(...)
```

### 3. NO HAY VALIDACIÓN DE PERMISOS
- No se verifica si profesor_email es dueño de la asignatura
- No se valida rol del usuario
- No hay JWT/token validation

### 4. HORARIOS Y TIMEZONES
- Timestamps en UTC
- Fecha de expiracion hardcodeada a 7 días
- Sin timezone awareness en cliente

---

## FLUJO VISUAL COMPLETO

```
1. INVITACIÓN                     2. REGISTRO                   3. EVALUACIÓN
                                  
Profesor invita            Alumno crea cuenta        Profesor crea evaluación
   ↓                          ↓                             ↓
POST /invitaciones/    POST /auth/registro-     POST /evaluaciones/
enviar (correos)       con-token (token, datos) habilitar (preguntas)
   ↓                          ↓                             ↓
   ├─ Si alumno                │                      INSERT evaluacion
   │  existe               SELECT token              SELECT alumnos de
   │  → Matricula en       FROM invitaciones        asignatura
   │    alumno_asignatura  ✓ Válido                FOR EACH alumno
   │                       ✓ No usado                  INSERT alumno_evaluacion
   │                       ✓ No expirado                (sin nota)
   └─ Si no existe            │                             ↓
      → INSERT en          INSERT usuario           ┌─────────────────┐
        invitaciones    INSERT alumno             │ Alumno recibe    │
        pendientes      INSERT alumno_            │ notificación     │
        (token UUID)      asignatura             │ (si email        │
                       UPDATE invitaciones       │  implementado)   │
                         SET usado=TRUE          └─────────────────┘
                             ↓                             ↓
                    ✓ ALUMNO REGISTRADO      4. SUBMIT RESPUESTAS
                    ✓ MATRICULADO                      ↓
                                           POST /evaluaciones/submit
                                           (alumno_id, evaluacion_id,
                                            respuestas)
                                                    ↓
                                            SELECT evaluacion
                                            SELECT alumno_evaluacion
                                            ✓ Verificar alumno
                                             está asignado
                                                    ↓
                                            CALL OpenAI.corregir()
                                                    ↓
                                            UPDATE alumno_evaluacion
                                            SET nota, completada=1,
                                                respuestas, reporte
                                                    ↓
                                            ✓ EVALUACIÓN COMPLETADA
```

---

## QUERIES IMPORTANTES

### Query 1: Validar alumno puede hacer evaluación
```sql
SELECT alumno_id 
FROM alumno_evaluacion 
WHERE alumno_id = %s AND evaluacion_id = %s
```
Si NO retorna nada → 404 "No está asignado"

### Query 2: Obtener evaluaciones pendientes
```sql
SELECT e.id, e.nombre, e.fecha, e.hora, a.nombre as asignatura
FROM evaluacion e
INNER JOIN asignatura a ON e.asignatura_id = a.id
INNER JOIN alumno_asignatura aa ON a.id = aa.asignatura_id
LEFT JOIN alumno_evaluacion ae ON e.id = ae.evaluacion_id AND ae.alumno_id = %s
WHERE aa.alumno_id = %s AND ae.nota IS NULL
```

### Query 3: Listar invitaciones de una asignatura
```sql
SELECT id, correo, token, fecha_invitacion, fecha_expiracion, invitado_por
FROM invitaciones_pendientes
WHERE asignatura_id = %s AND usado = FALSE
ORDER BY fecha_invitacion DESC
```

