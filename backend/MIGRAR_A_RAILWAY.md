# 🚂 Guía: Aplicar Migraciones a Railway

Esta guía te ayudará a aplicar la migración de la base de datos a tu entorno de producción en Railway.

## 📋 Migración a Aplicar

**Migración 003**: Agregar campo `hora_termino` a la tabla `evaluacion`

Esta migración añade la columna que permite especificar la hora de término de las evaluaciones.

## 🔧 Método 1: Usando el Script Python (Recomendado)

### Paso 1: Obtener DATABASE_URL de Railway

1. Ve a [railway.app](https://railway.app)
2. Abre tu proyecto
3. Selecciona el servicio de **PostgreSQL** (no el backend)
4. Ve a la pestaña **"Variables"**
5. Busca la variable `DATABASE_URL` y cópiala
   - Debe verse algo como: `postgresql://postgres:password@containers-us-west-xxx.railway.app:7890/railway`

### Paso 2: Aplicar la Migración

Desde el directorio `backend/`, ejecuta:

```bash
cd backend

python3 apply_migration_railway.py 'TU_DATABASE_URL_AQUI'
```

**Ejemplo:**
```bash
python3 apply_migration_railway.py 'postgresql://postgres:mypassword@containers-us-west-123.railway.app:7890/railway'
```

### Paso 3: Confirmar

El script te pedirá confirmación:
```
⚠️  ¿Estás seguro de aplicar esta migración a PRODUCCIÓN? (sí/no):
```

Escribe **sí** y presiona Enter.

### Paso 4: Verificar

Si todo salió bien, verás:
```
✅ Migración aplicada exitosamente en Railway
✅ Verificación: Columna 'hora_termino' agregada correctamente
📋 Estructura actual de la tabla 'evaluacion'
🎉 ¡Migración completada exitosamente en Railway!
```

---

## 🗄️ Método 2: Usando Railway CLI

Si prefieres usar la línea de comandos de Railway:

### Paso 1: Instalar Railway CLI

```bash
npm install -g @railway/cli
```

### Paso 2: Login

```bash
railway login
```

### Paso 3: Conectar al Proyecto

```bash
cd backend
railway link
```

Selecciona tu proyecto de la lista.

### Paso 4: Ejecutar Migración

```bash
railway run python3 apply_migration_003.py
```

---

## 🌐 Método 3: Usando psql Directamente

Si tienes `psql` instalado:

### Paso 1: Conectar a Railway

```bash
psql 'TU_DATABASE_URL_AQUI'
```

### Paso 2: Ejecutar SQL

Una vez conectado, ejecuta:

```sql
ALTER TABLE evaluacion ADD COLUMN IF NOT EXISTS hora_termino VARCHAR(8);
```

### Paso 3: Verificar

```sql
\d evaluacion
```

Deberías ver la columna `hora_termino` en la lista.

Para salir:
```sql
\q
```

---

## ✅ Verificación Post-Migración

Después de aplicar la migración, verifica que todo funcione:

1. **Verifica en Railway Dashboard:**
   - Ve a tu servicio backend en Railway
   - Revisa los logs para asegurarte de que no hay errores

2. **Prueba en la aplicación:**
   - Ve a tu aplicación en producción
   - Intenta crear una nueva evaluación
   - Verifica que los campos de hora de inicio y término aparezcan
   - Crea una evaluación de prueba

3. **Verifica en la base de datos:**
   Puedes ejecutar este query desde psql o el script:
   ```sql
   SELECT nombre, fecha, hora, hora_termino
   FROM evaluacion
   LIMIT 5;
   ```

---

## 🔄 Actualizar Variables de Entorno en Railway

Después de la migración, asegúrate de tener configuradas las variables de entorno de SendGrid:

### Variables Necesarias:

1. Ve a Railway Dashboard
2. Selecciona tu servicio **backend**
3. Ve a **Variables**
4. Añade/Verifica estas variables:

```env
SENDGRID_API_KEY=SG.tu_api_key_aqui
SENDGRID_FROM_EMAIL=tu_email_verificado@gmail.com
SENDGRID_FROM_NAME=Sistema Valparaíso
FRONTEND_URL=https://tu-app.vercel.app
```

**Notas:**
- `SENDGRID_API_KEY`: Obtén una en [sendgrid.com](https://sendgrid.com) (Settings → API Keys)
- `SENDGRID_FROM_EMAIL`: Tu email verificado en SendGrid (Settings → Sender Authentication)
- `SENDGRID_FROM_NAME`: Nombre que verán los destinatarios
- `FRONTEND_URL`: La URL de tu frontend en producción (Vercel, etc.)

---

## ⚠️ Troubleshooting

### Error: "Connection refused"
- Verifica que la DATABASE_URL sea correcta
- Asegúrate de que el servicio de PostgreSQL esté corriendo en Railway

### Error: "Column already exists"
- La migración ya fue aplicada antes
- No hay problema, puedes continuar

### Error: "Permission denied"
- Verifica que estés usando la DATABASE_URL correcta
- Railway debe darte permisos de administrador en tu base de datos

### El script no encuentra el archivo de migración
- Asegúrate de ejecutar el script desde el directorio `backend/`
- Verifica que exista `backend/migrations/003_add_hora_termino_evaluacion.sql`

---

## 📝 Respaldo (Opcional pero Recomendado)

Antes de aplicar la migración, puedes hacer un respaldo:

### Usando Railway CLI:

```bash
railway run pg_dump > backup_antes_migracion_003.sql
```

### Restaurar si algo sale mal:

```bash
railway run psql < backup_antes_migracion_003.sql
```

---

## 🎉 ¡Listo!

Una vez completada la migración:

✅ Tu base de datos de producción tiene el campo `hora_termino`
✅ Las evaluaciones pueden tener hora de inicio y término
✅ Las validaciones de fecha/hora funcionan en producción
✅ El sistema de correos está listo (configura SendGrid)
✅ El reporte global del curso está disponible

**¿Necesitas ayuda?** Revisa los logs de Railway o contacta al equipo de desarrollo.

---

## 📚 Más Información

- [Railway Docs - Databases](https://docs.railway.app/databases/postgresql)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Configurar SendGrid](./CONFIGURAR_SENDGRID.md)
