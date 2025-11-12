# Aplicar Migración Manualmente en Railway

Debido a problemas de conectividad de red, la forma más confiable es ejecutar la migración directamente en Railway.

## Opción 1: Usando Railway Shell (Recomendado)

### Paso 1: Abre el shell de Railway

```bash
railway shell
```

Esto abrirá un shell interactivo con todas las variables de entorno de Railway configuradas.

### Paso 2: Instala psycopg2 si no está instalado

```bash
pip install psycopg2-binary
```

### Paso 3: Ejecuta el script de migración

```bash
python migrations/apply_migration.py
```

---

## Opción 2: Usando la Consola Web de Railway

### Paso 1: Ve a Railway Dashboard

1. Abre https://railway.app
2. Selecciona tu proyecto
3. Haz clic en tu servicio de PostgreSQL

### Paso 2: Abre la consola de PostgreSQL

1. Ve a la pestaña "Data"
2. Haz clic en "Query"

### Paso 3: Copia y pega el siguiente SQL

```sql
-- Crear tabla de invitaciones pendientes
CREATE TABLE IF NOT EXISTS invitaciones_pendientes (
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

-- Índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_invitaciones_token ON invitaciones_pendientes(token);
CREATE INDEX IF NOT EXISTS idx_invitaciones_correo ON invitaciones_pendientes(correo);
CREATE INDEX IF NOT EXISTS idx_invitaciones_asignatura ON invitaciones_pendientes(asignatura_id);
CREATE INDEX IF NOT EXISTS idx_invitaciones_usado ON invitaciones_pendientes(usado);

-- Comentarios para documentación
COMMENT ON TABLE invitaciones_pendientes IS 'Almacena invitaciones para alumnos que aún no tienen cuenta en la plataforma';
COMMENT ON COLUMN invitaciones_pendientes.token IS 'Token único para validar el registro (UUID)';
COMMENT ON COLUMN invitaciones_pendientes.usado IS 'Indica si la invitación ya fue utilizada para registro';
COMMENT ON COLUMN invitaciones_pendientes.fecha_expiracion IS 'Fecha de expiración (7 días desde creación)';
```

### Paso 4: Ejecuta el query

Haz clic en "Run" o presiona Cmd+Enter (Mac) / Ctrl+Enter (Windows)

---

## Opción 3: Usando Railway CLI con Deploy

Si las otras opciones no funcionan, puedes hacer que Railway ejecute la migración durante el deploy:

### Paso 1: Crea un archivo de comando de migración

Ya está creado en `migrations/apply_migration.py`

### Paso 2: Agrega el comando al inicio del servicio

Modifica tu `main.py` o crea un script de inicio que ejecute las migraciones antes de iniciar el servidor.

---

## Verificar que la Migración se Aplicó

Después de aplicar la migración, verifica con:

```sql
-- Ver la estructura de la tabla
\d invitaciones_pendientes

-- O en la consola web, ejecuta:
SELECT * FROM invitaciones_pendientes LIMIT 1;
```

Si no hay errores, ¡la migración se aplicó correctamente! ✅
