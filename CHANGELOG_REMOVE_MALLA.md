# Cambio: Eliminación del Campo "Malla Curricular"

**Fecha:** 1 de Diciembre, 2025
**Versión:** 1.1.0

## Resumen

Se ha eliminado completamente el campo "Malla Curricular" del sistema de registro de alumnos. Este campo era opcional y no se utilizaba en la lógica del sistema.

## Cambios Realizados

### 1. Frontend

#### `frontend/app/registro/page.tsx`
- ❌ **Eliminado:** Campo "Malla Curricular" del formulario de registro (líneas 228-241)
- ❌ **Eliminado:** `malla` del estado `formData` (línea 32)
- ❌ **Eliminado:** `malla` del body del request POST (línea 103)

**Antes:**
```typescript
const [formData, setFormData] = useState({
  nombre: "",
  password: "",
  confirmPassword: "",
  malla: "",  // ← Eliminado
})

// En el formulario
<Input
  id="malla"
  type="text"
  placeholder="Ej: Ingeniería Civil 2020"
  ...
/>

// En el request
body: JSON.stringify({
  token: token,
  nombre: formData.nombre,
  password: formData.password,
  malla: formData.malla || "Sin especificar",  // ← Eliminado
})
```

**Después:**
```typescript
const [formData, setFormData] = useState({
  nombre: "",
  password: "",
  confirmPassword: "",
})

// Campo del formulario eliminado completamente

// En el request
body: JSON.stringify({
  token: token,
  nombre: formData.nombre,
  password: formData.password,
})
```

#### `frontend/components/gestion-estudiantes.tsx`
- ❌ **Eliminado:** Campo `malla` de interface `Alumno` (línea 16)
- ❌ **Eliminado:** Columna "Malla" de la tabla de alumnos (líneas 246, 257)

**Antes:**
```typescript
interface Alumno {
  id: number
  nombre: string
  correo: string
  malla: string  // ← Eliminado
}

// En la tabla
<th>Malla</th>
...
<td>{alumno.malla}</td>
```

**Después:**
```typescript
interface Alumno {
  id: number
  nombre: string
  correo: string
}

// Columna "Malla" eliminada de la tabla
```

### 2. Backend

#### `backend/src/models/schemas.py`
- ❌ **Eliminado:** Campo `malla` de `AlumnoBase` (línea 43)
- ❌ **Eliminado:** Campo `malla` de `RegistroConTokenRequest` (línea 182)

**Antes:**
```python
class AlumnoBase(BaseModel):
    nombre: str
    correo: EmailStr
    malla: str  # ← Eliminado

class RegistroConTokenRequest(BaseModel):
    token: str
    nombre: str
    password: str
    malla: str = "Sin especificar"  # ← Eliminado
```

**Después:**
```python
class AlumnoBase(BaseModel):
    nombre: str
    correo: EmailStr

class RegistroConTokenRequest(BaseModel):
    token: str
    nombre: str
    password: str
```

#### `backend/src/routes/alumnos.py`
- ✏️ **Modificado:** INSERT de alumnos ahora sin campo `malla` (línea 15)
- ✏️ **Modificado:** UPDATE de alumnos ahora sin campo `malla` (línea 62)

**Antes:**
```python
cursor.execute(
    "INSERT INTO alumno (usuario_id, nombre, correo, malla) VALUES (%s, %s, %s, %s) RETURNING id",
    (alumno.usuario_id, alumno.nombre, alumno.correo, alumno.malla)
)

cursor.execute(
    "UPDATE alumno SET nombre = %s, correo = %s, malla = %s, usuario_id = %s WHERE id = %s",
    (alumno.nombre, alumno.correo, alumno.malla, alumno.usuario_id, alumno_id)
)
```

**Después:**
```python
cursor.execute(
    "INSERT INTO alumno (usuario_id, nombre, correo) VALUES (%s, %s, %s) RETURNING id",
    (alumno.usuario_id, alumno.nombre, alumno.correo)
)

cursor.execute(
    "UPDATE alumno SET nombre = %s, correo = %s, usuario_id = %s WHERE id = %s",
    (alumno.nombre, alumno.correo, alumno.usuario_id, alumno_id)
)
```

#### `backend/src/routes/auth.py`
- ✏️ **Modificado:** Creación de alumno en registro con token sin campo `malla` (línea 124)

**Antes:**
```python
cursor.execute(
    "INSERT INTO alumno (nombre, correo, malla, usuario_id) VALUES (%s, %s, %s, %s) RETURNING id",
    (registro.nombre, correo, registro.malla, usuario_id)
)
```

**Después:**
```python
cursor.execute(
    "INSERT INTO alumno (nombre, correo, usuario_id) VALUES (%s, %s, %s) RETURNING id",
    (registro.nombre, correo, usuario_id)
)
```

#### `backend/src/routes/invitaciones.py`
- ✏️ **Modificado:** Query para listar alumnos sin campo `malla` (línea 163)

**Antes:**
```python
cursor.execute("""
    SELECT a.id, a.nombre, a.correo, a.malla,
           aa.anio, aa.periodo
    FROM alumno a
    ...
""")
```

**Después:**
```python
cursor.execute("""
    SELECT a.id, a.nombre, a.correo,
           aa.anio, aa.periodo
    FROM alumno a
    ...
""")
```

### 3. Base de Datos

#### Migración Creada: `migrations/005_remove_malla_column.sql`
```sql
-- Migration 005: Eliminar columna 'malla' de la tabla alumno
ALTER TABLE alumno DROP COLUMN IF EXISTS malla;
```

#### Scripts de Migración
1. **Local:** `apply_migration_005.py`
2. **Railway:** `apply_migration_005_railway.py`

## Cómo Aplicar los Cambios

### Opción 1: Aplicar Migración Localmente
```bash
cd backend
python3 apply_migration_005.py
```

### Opción 2: Aplicar Migración en Railway
```bash
cd backend
python3 apply_migration_005_railway.py
```

### Opción 3: Manual en Railway
1. Accede a Railway Dashboard
2. Ve a tu base de datos PostgreSQL
3. Ejecuta el siguiente SQL:
```sql
ALTER TABLE alumno DROP COLUMN IF EXISTS malla;
```

## Archivos Modificados

```
✏️  frontend/app/registro/page.tsx
✏️  frontend/components/gestion-estudiantes.tsx
✏️  backend/src/models/schemas.py
✏️  backend/src/routes/alumnos.py
✏️  backend/src/routes/auth.py
✏️  backend/src/routes/invitaciones.py
➕ backend/migrations/005_remove_malla_column.sql
➕ backend/apply_migration_005.py
➕ backend/apply_migration_005_railway.py
```

## Impacto

### ✅ Sin Impacto en Funcionalidad
- El campo "malla" era opcional y no se utilizaba en ninguna lógica de negocio
- Los alumnos existentes en la base de datos NO se verán afectados (solo se elimina la columna)
- Todas las funcionalidades del sistema siguen operando normalmente

### ⚠️ Datos Existentes
- **Si había datos en la columna `malla`:** Se perderán al ejecutar la migración
- **Recomendación:** Si necesitas conservar estos datos, haz un backup antes de ejecutar la migración:

```sql
-- Backup de datos de malla (opcional)
CREATE TABLE alumno_malla_backup AS
SELECT id, nombre, correo, malla
FROM alumno;
```

## Testing Recomendado

Después de aplicar los cambios:

1. ✅ **Registro de nuevo alumno:**
   - Acceder a un link de invitación
   - Completar el formulario (ya no debe aparecer "Malla Curricular")
   - Verificar que el registro se completa exitosamente

2. ✅ **Vista de gestión de estudiantes:**
   - Acceder a una asignatura como profesor
   - Ver la lista de alumnos
   - Verificar que la columna "Malla" no aparece

3. ✅ **Endpoints del backend:**
   - Crear alumno: `POST /alumnos`
   - Actualizar alumno: `PUT /alumnos/{id}`
   - Registro con token: `POST /auth/registro-con-token`

## Rollback

Si necesitas revertir estos cambios:

### 1. Base de Datos
```sql
-- Agregar nuevamente la columna malla
ALTER TABLE alumno ADD COLUMN malla VARCHAR(255) DEFAULT 'Sin especificar';
```

### 2. Código
```bash
# Revertir usando git
git checkout HEAD~1 -- frontend/app/registro/page.tsx
git checkout HEAD~1 -- frontend/components/gestion-estudiantes.tsx
git checkout HEAD~1 -- backend/src/models/schemas.py
git checkout HEAD~1 -- backend/src/routes/alumnos.py
git checkout HEAD~1 -- backend/src/routes/auth.py
git checkout HEAD~1 -- backend/src/routes/invitaciones.py
```

## Notas Importantes

1. **Orden de Despliegue:**
   - ✅ Aplicar cambios de código primero (los INSERT/UPDATE funcionarán sin la columna)
   - ✅ Aplicar migración de base de datos después
   - ⚠️ NO aplicar la migración antes del código (causará errores en registro)

2. **Compatibilidad:**
   - Los cambios son **retrocompatibles** si primero despliegas el código
   - La columna `malla` puede existir o no en la BD mientras el código nuevo no la use

3. **Validación Post-Deploy:**
   - Verificar que el formulario de registro no muestre el campo "Malla"
   - Verificar que el registro de nuevos alumnos funcione correctamente
   - Verificar que la tabla de alumnos no muestre la columna "Malla"

## Autor

**Claude Code**
Fecha: 1 de Diciembre, 2025
