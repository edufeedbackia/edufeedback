
# Aplicar Migraciones a Railway

Esta guía te ayudará a aplicar las migraciones de la base de datos a tu entorno de producción en Railway.

## Migración Disponible

- `001_add_invitaciones_pendientes.sql` - Sistema de invitaciones para estudiantes

## Opción 1: Usando el Script Automatizado (Recomendado)

### Paso 1: Obtener la DATABASE_URL de Railway

1. Ve a [railway.app](https://railway.app) e inicia sesión
2. Abre tu proyecto
3. Selecciona el servicio de **PostgreSQL**
4. En la pestaña **Variables**, busca `DATABASE_URL`
5. Copia el valor completo (algo como: `postgresql://postgres:...@...railway.app:5432/railway`)

### Paso 2: Configurar la variable de entorno

En tu terminal, ejecuta:

```bash
export DATABASE_URL='postgresql://postgres:TU_PASSWORD@TU_HOST.railway.app:5432/railway'
```

**Nota:** Reemplaza con tu URL real de Railway.

### Paso 3: Ejecutar el script de migración

```bash
cd backend
./apply_railway_migration.sh
```

Si todo está correcto, verás:
```
✅ Migración aplicada exitosamente
✨ Todas las migraciones se aplicaron correctamente
```

---

## Opción 2: Aplicación Manual con psql

Si prefieres aplicar la migración manualmente:

### Paso 1: Conectarte a Railway

```bash
psql "postgresql://postgres:TU_PASSWORD@TU_HOST.railway.app:5432/railway"
```

### Paso 2: Ejecutar el SQL

Copia el contenido de `migrations/001_add_invitaciones_pendientes.sql` y pégalo en la terminal de psql.

O ejecuta directamente:

```bash
psql "postgresql://postgres:TU_PASSWORD@TU_HOST.railway.app:5432/railway" < migrations/001_add_invitaciones_pendientes.sql
```

---

## Opción 3: Usando Railway CLI

Si tienes Railway CLI instalado:

### Paso 1: Conectar con Railway

```bash
railway link
```

### Paso 2: Ejecutar migración

```bash
railway run python migrations/apply_migration.py
```

---

## Verificar que la Migración se Aplicó Correctamente

Después de aplicar la migración, conéctate a Railway y verifica:

```sql
-- Verificar que la tabla existe
\dt invitaciones_pendientes

-- Ver la estructura de la tabla
\d invitaciones_pendientes

-- Verificar que los índices se crearon
\di invitaciones*
```

Deberías ver:
- Tabla `invitaciones_pendientes` con 9 columnas
- 4 índices: `idx_invitaciones_token`, `idx_invitaciones_correo`, `idx_invitaciones_asignatura`, `idx_invitaciones_usado`

---

## Rollback (Solo si es necesario)

Si necesitas revertir la migración por algún motivo:

```sql
DROP INDEX IF EXISTS idx_invitaciones_usado;
DROP INDEX IF EXISTS idx_invitaciones_asignatura;
DROP INDEX IF EXISTS idx_invitaciones_correo;
DROP INDEX IF EXISTS idx_invitaciones_token;
DROP TABLE IF EXISTS invitaciones_pendientes;
```

---

## Problemas Comunes

### Error: "psycopg2 not installed"

```bash
pip install psycopg2-binary
```

### Error: "could not connect to server"

- Verifica que la DATABASE_URL esté correcta
- Asegúrate de tener conexión a internet
- Revisa que el servicio de PostgreSQL en Railway esté corriendo

### Error: "permission denied"

```bash
chmod +x apply_railway_migration.sh
```

---

## Notas Importantes

1. **Respaldo**: Railway hace respaldos automáticos, pero siempre es buena práctica verificar
2. **Downtime**: Esta migración no requiere downtime, puedes aplicarla con el servicio corriendo
3. **Idempotencia**: El SQL usa `CREATE TABLE IF NOT EXISTS`, por lo que es seguro ejecutarlo múltiples veces
