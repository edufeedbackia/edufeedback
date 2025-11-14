# Análisis Completo del Flujo de Invitaciones y Asignaciones

## 1. ENDPOINTS DE INVITACIONES

### Archivo: `/Users/benjaminserranobarba/Desktop/Trabajo/valparaiso-login/backend/src/routes/invitaciones.py`

#### 1.1 POST /invitaciones/enviar
**Función:** `enviar_invitaciones(invitacion: InvitacionCreate, profesor_email: str)`
- Envía invitaciones a alumnos a una asignatura
- Procesa dos casos:
  - Alumno ya existe: lo matricula directamente en alumno_asignatura
  - Alumno NO existe: crea invitación pendiente con token UUID

**Validaciones:**
- Verifica que la asignatura exista
- Valida formato de correos (regex: ^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$)
- Verifica si alumno ya tiene invitación pendiente sin usar
- Genera token UUID único

**Constraint Crítico - ID Duplicado:**
```sql
CONSTRAINT unique_correo_asignatura UNIQUE (correo, asignatura_id)
```
Este constraint **causa el error de "ID duplicado"** cuando:
- Se intenta invitar al mismo correo a la misma asignatura dos veces
- Línea 73-75: Busca invitación existente por (correo, asignatura_id)
- Si existe y NO se usó → error "invitación pendiente existente"
- Si existe y SÍ se usó → error "invitación ya usada"

#### 1.2 GET /invitaciones/asignatura/{asignatura_id}/lista
**Función:** `listar_alumnos_e_invitaciones(asignatura_id: int)`
- Lista alumnos registrados y matriculados
- Lista invitaciones pendientes sin usar

#### 1.3 DELETE /invitaciones/{invitacion_id}
**Función:** `cancelar_invitacion(invitacion_id: int)`
- Cancela invitación pendiente si NO fue usada

#### 1.4 POST /invitaciones/{invitacion_id}/reenviar
**Función:** `reenviar_invitacion(invitacion_id: int)`
- Reenvía invitación si no fue usada
- TODO: Implementar envío real de email

#### 1.5 GET /invitaciones/validar/{token}
**Función:** `validar_token(token: str)`
- Valida token de invitación para registro
- Verifica: token existe, no usado, no expirado
- Retorna: correo, asignatura_nombre, asignatura_id

---

## 2. FLUJO DE ASIGNACIÓN DE ALUMNOS A ASIGNATURAS

### Archivo: `/Users/benjaminserranobarba/Desktop/Trabajo/valparaiso-login/backend/src/routes/asignaturas.py`

#### 2.1 POST /asignaturas/crear-completa
**Función:** `crear_asignatura_completa(asignatura: AsignaturaCreateComplete, profesor_email: str)`

**Flujo completo:**
1. Obtiene ID del profesor por email
2. Crea la asignatura
3. Asigna profesor a la asignatura en tabla profesor_asignatura
4. Procesa correos de alumnos:
   - Si alumno existe → INSERT en alumno_asignatura
   - Si alumno NO existe → INSERT en invitaciones_pendientes con token UUID

**Constraint de Unique Key:**
```sql
PRIMARY KEY (alumno_id, asignatura_id)  -- en tabla alumno_asignatura
```

#### 2.2 POST /asignaturas/{asignatura_id}/alumnos
**Función:** `matricular_alumno(asignatura_id: int, relacion: AlumnoAsignaturaCreate)`
- Matricula alumno en asignatura
- Fields opcionales: anio, periodo

---

## 3. ESTRUCTURA DE TABLAS INVOLUCRADAS

### 3.1 Tabla: `invitaciones_pendientes` (Migración 001)
```sql
CREATE TABLE invitaciones_pendientes (
    id SERIAL PRIMARY KEY,
    correo VARCHAR(255) NOT NULL,
    asignatura_id INT NOT NULL REFERENCES asignatura(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    fecha_invitacion TIMESTAMP DEFAULT NOW(),
    fecha_expiracion TIMESTAMP DEFAULT NOW() + INTERVAL '7 days',
    usado BOOLEAN DEFAULT FALSE,
    fecha_uso TIMESTAMP NULL,
    invitado_por VARCHAR(255) NULL,
    CONSTRAINT unique_correo_asignatura UNIQUE (correo, asignatura_id)
);

-- Índices
CREATE INDEX idx_invitaciones_token ON invitaciones_pendientes(token);
CREATE INDEX idx_invitaciones_correo ON invitaciones_pendientes(correo);
CREATE INDEX idx_invitaciones_asignatura ON invitaciones_pendientes(asignatura_id);
CREATE INDEX idx_invitaciones_usado ON invitaciones_pendientes(usado);
```

**Constraint Crítico:**
- `UNIQUE (correo, asignatura_id)`: Previene duplicados por correo+asignatura

### 3.2 Tabla: `alumno_asignatura`
```sql
CREATE TABLE alumno_asignatura (
    alumno_id INTEGER NOT NULL,
    asignatura_id INTEGER NOT NULL,
    anio INTEGER,
    periodo VARCHAR(50),
    PRIMARY KEY (alumno_id, asignatura_id),
    FOREIGN KEY (alumno_id) REFERENCES alumno(id) ON DELETE CASCADE,
    FOREIGN KEY (asignatura_id) REFERENCES asignatura(id) ON DELETE CASCADE
);
```

### 3.3 Tabla: `evaluacion`
```sql
CREATE TABLE evaluacion (
    id SERIAL PRIMARY KEY,
    asignatura_id INTEGER NOT NULL,
    nombre VARCHAR(255) NOT NULL,
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    contenido TEXT,
    respuestas_correctas TEXT,
    FOREIGN KEY (asignatura_id) REFERENCES asignatura(id) ON DELETE CASCADE
);

CREATE INDEX idx_eval_asig_fecha ON evaluacion(asignatura_id, fecha);
```

### 3.4 Tabla: `alumno_evaluacion`
```sql
CREATE TABLE alumno_evaluacion (
    alumno_id INTEGER NOT NULL,
    evaluacion_id INTEGER NOT NULL,
    nota NUMERIC(3,2) CHECK (nota >= 1.0 AND nota <= 7.0),
    completada INTEGER DEFAULT 0,
    respuestas TEXT,
    retroalimentacion TEXT,
    PRIMARY KEY (alumno_id, evaluacion_id),
    FOREIGN KEY (alumno_id) REFERENCES alumno(id) ON DELETE CASCADE,
    FOREIGN KEY (evaluacion_id) REFERENCES evaluacion(id) ON DELETE CASCADE
);

CREATE INDEX idx_ae_alumno ON alumno_evaluacion(alumno_id);
```

---

## 4. FLUJO COMPLETO: DESDE INVITACIÓN HASTA EVALUACIÓN

### Fase 1: Invitación
1. **POST /invitaciones/enviar** (línea 15-124 en invitaciones.py)
   - Validar asignatura existe
   - Para cada correo:
     - Si alumno existe: INSERT alumno_asignatura
     - Si no existe: INSERT invitaciones_pendientes con token UUID

### Fase 2: Registro con Token
2. **POST /auth/registro-con-token** (línea 66-153 en auth.py)
   - Validar token (existe, no usado, no expirado)
   - INSERT usuario
   - INSERT alumno
   - INSERT alumno_asignatura (matricula en asignatura)
   - UPDATE invitaciones_pendientes SET usado=TRUE

### Fase 3: Crear Evaluación
3. **POST /evaluaciones/habilitar** (línea 191-237 en evaluaciones.py)
   - INSERT evaluacion (con contenido y respuestas_correctas)
   - SELECT alumno_id FROM alumno_asignatura WHERE asignatura_id
   - Para cada alumno: INSERT alumno_evaluacion (sin nota, completada=0)

### Fase 4: Verificación de Acceso a Evaluación
4. **POST /evaluaciones/submit** (línea 292-397 en evaluaciones.py)
   - Verifica que evaluación existe
   - **CRÍTICO:** Verifica alumno está en alumno_evaluacion:
     ```python
     cursor.execute(
         "SELECT alumno_id FROM alumno_evaluacion WHERE alumno_id = %s AND evaluacion_id = %s",
         (submission.alumno_id, submission.evaluacion_id)
     )
     if not cursor.fetchone():
         raise HTTPException(status_code=404, detail="El alumno no está asignado a esta evaluación")
     ```
   - Obtiene contenido y respuestas_correctas
   - Corrige con OpenAI
   - UPDATE alumno_evaluacion con nota, completada=1, respuestas, retroalimentacion

### Fase 5: Obtener Evaluaciones del Alumno
5. **GET /alumnos/{alumno_id}/evaluaciones/pendientes** (línea 111-133 en alumnos.py)
   ```sql
   SELECT e.id, e.nombre, e.fecha, e.hora, a.id as asignatura_id, a.nombre
   FROM evaluacion e
   INNER JOIN asignatura a ON e.asignatura_id = a.id
   INNER JOIN alumno_asignatura aa ON a.id = aa.asignatura_id
   LEFT JOIN alumno_evaluacion ae ON e.id = ae.evaluacion_id AND ae.alumno_id = %s
   WHERE aa.alumno_id = %s AND ae.nota IS NULL
   ```

---

## 5. VALIDACIONES Y CONSTRAINTS

### 5.1 Constraint que causa "ID Duplicado"
**UBICACIÓN:** Tabla `invitaciones_pendientes`
```sql
CONSTRAINT unique_correo_asignatura UNIQUE (correo, asignatura_id)
```

**CUÁNDO SE ACTIVA:**
- Línea 73-83 en invitaciones.py verifica si ya existe
- Si existe y NO fue usado → retorna error "invitación pendiente existente"
- Si existe y FUE usado → retorna error "invitación ya usada"

**SOLUCIÓN APLICADA EN EL CÓDIGO:**
```python
cursor.execute(
    "SELECT id, usado FROM invitaciones_pendientes WHERE correo = %s AND asignatura_id = %s",
    (correo, invitacion.asignatura_id)
)
invitacion_existente = cursor.fetchone()

if invitacion_existente:
    if invitacion_existente['usado']:
        correos_invalidos.append(f"{correo} (invitación ya usada)")
    else:
        correos_invalidos.append(f"{correo} (invitación pendiente existente)")
    continue
```

### 5.2 Constraint en alumno_asignatura
```sql
PRIMARY KEY (alumno_id, asignatura_id)
```
Previene que se matricule dos veces al mismo alumno en la misma asignatura.

### 5.3 Constraint en alumno_evaluacion
```sql
PRIMARY KEY (alumno_id, evaluacion_id)
```
Previene que se registre dos notas para el mismo alumno en la misma evaluación.

### 5.4 Validación de nota
```sql
CHECK (nota >= 1.0 AND nota <= 7.0)
```
En OpenAI service (línea 176-181):
```python
nota = float(resultado["nota"])
if nota < 1.0:
    nota = 1.0
elif nota > 7.0:
    nota = 7.0
resultado["nota"] = round(nota, 1)
```

---

## 6. MODELOS PYDANTIC RELACIONADOS

### 6.1 Archivo: `/Users/benjaminserranobarba/Desktop/Trabajo/valparaiso-login/backend/src/models/schemas.py`

#### InvitacionCreate (línea 154-156)
```python
class InvitacionCreate(BaseModel):
    correos: str  # Correos separados por coma
    asignatura_id: int
```

#### InvitacionResponse (línea 158-174)
```python
class InvitacionResponse(BaseModel):
    id: int
    correo: EmailStr
    asignatura_id: int
    token: str
    fecha_invitacion: datetime
    fecha_expiracion: datetime
    usado: bool
    fecha_uso: Optional[datetime] = None
    invitado_por: Optional[str] = None
```

#### RegistroConTokenRequest (línea 176-180)
```python
class RegistroConTokenRequest(BaseModel):
    token: str
    nombre: str
    password: str
    malla: str = "Sin especificar"
```

---

## 7. FLUJO DE AUTENTICACIÓN Y AUTORIZACIÓN

### Archivo: `/Users/benjaminserranobarba/Desktop/Trabajo/valparaiso-login/backend/src/routes/auth.py`

**SIN MIDDLEWARE de autenticación/autorización implementado**

- No hay verificación de JWT tokens
- No hay validación de rol del usuario
- Los endpoints NO validan si el profesor_email tiene permiso
- **FLAW:** cualquiera puede invitar alumnos a cualquier asignatura

**Login (línea 13-64):**
- Solo verifica email + password
- Retorna rol (profesor, alumno, admin)
- NO emite JWT o token de sesión

---

## 8. SERVICIO DE EMAILS

### Archivo: `/Users/benjaminserranobarba/Desktop/Trabajo/valparaiso-login/backend/src/services/email_service.py`

**ESTADO:** TODO - No implementado
- Función `enviar_invitacion_asignatura()` solo loguea
- Preparada para integración con n8n
- Línea 122-123 en asignaturas.py: TODO comentado

---

## 9. RELACIONES ENTRE TABLAS

```
usuario
├── 1:1 → profesor (usuario_id)
├── 1:1 → alumno (usuario_id)

profesor
├── N:N → asignatura (via profesor_asignatura)

alumno
├── N:N → asignatura (via alumno_asignatura)
├── N:N → evaluacion (via alumno_evaluacion)

asignatura
├── 1:N → evaluacion
├── 1:N → profesor_asignatura
├── 1:N → alumno_asignatura
├── 1:N → invitaciones_pendientes (correo, asignatura_id)

evaluacion
├── N:N → alumno (via alumno_evaluacion)

invitaciones_pendientes
└── UNIQUE(correo, asignatura_id)
```

---

## 10. PUNTOS CRÍTICOS ENCONTRADOS

### 10.1 ERROR: "ID DUPLICADO" al Invitar
**Causa:** Constraint `UNIQUE (correo, asignatura_id)` en `invitaciones_pendientes`
**Ubicación:** Línea 18 en migrations/001_add_invitaciones_pendientes.sql
**Solución:** El código ya maneja esto (línea 71-83), pero retorna error en lugar de ignorar

### 10.2 FLAW: Sin Autenticación en Endpoints
- Parámetro `profesor_email` recibido del cliente, NO autenticado
- Línea 16 en invitaciones.py: `def enviar_invitaciones(invitacion: InvitacionCreate, profesor_email: str)`
- El `profesor_email` NO viene de token JWT, viene del request

### 10.3 Verificación de Alumno en Evaluación
**Ubicación:** Línea 309-314 en evaluaciones.py
```python
cursor.execute(
    "SELECT alumno_id FROM alumno_evaluacion WHERE alumno_id = %s AND evaluacion_id = %s",
    (submission.alumno_id, submission.evaluacion_id)
)
if not cursor.fetchone():
    raise HTTPException(status_code=404, detail="El alumno no está asignado a esta evaluación")
```
- Valida que alumno esté en alumno_evaluacion ANTES de permitir submit
- Si no está → error 404

---

## 11. LISTA DE FUNCIONES CLAVE POR ARCHIVO

### /backend/src/routes/invitaciones.py
- `enviar_invitaciones()` - Línea 15
- `listar_alumnos_e_invitaciones()` - Línea 126
- `cancelar_invitacion()` - Línea 165
- `reenviar_invitacion()` - Línea 190
- `validar_token()` - Línea 229

### /backend/src/routes/asignaturas.py
- `crear_asignatura_completa()` - Línea 28
- `matricular_alumno()` - Línea 215
- `desmatricular_alumno()` - Línea 229

### /backend/src/routes/evaluaciones.py
- `habilitar_evaluacion()` - Línea 191
- `enviar_respuestas_evaluacion()` - Línea 292

### /backend/src/routes/auth.py
- `registro_con_token()` - Línea 66
- `login()` - Línea 13

### /backend/src/routes/alumnos.py
- `obtener_evaluaciones_pendientes()` - Línea 111
- `obtener_asignaturas_alumno()` - Línea 80

---

## 12. ÍNDICES DISPONIBLES

### invitaciones_pendientes
- `idx_invitaciones_token` - Búsqueda por token
- `idx_invitaciones_correo` - Búsqueda por correo
- `idx_invitaciones_asignatura` - Búsqueda por asignatura
- `idx_invitaciones_usado` - Búsqueda por estado

### alumno_asignatura
- `idx_aa_asignatura` - Búsqueda por asignatura

### evaluacion
- `idx_eval_asig_fecha` - Búsqueda por asignatura y fecha

### alumno_evaluacion
- `idx_ae_alumno` - Búsqueda por alumno

