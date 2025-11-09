# Guía de Deploy - Backend con PostgreSQL

Esta guía te ayudará a hacer deploy del backend en Railway o Render con PostgreSQL.

## 📋 Pre-requisitos

- Cuenta en [Railway](https://railway.app) o [Render](https://render.com)
- Tu código subido a GitHub
- API Key de OpenAI configurada

---

## 🚂 Opción 1: Deploy en Railway (Recomendado)

### Paso 1: Crear Proyecto en Railway

1. Ve a [railway.app](https://railway.app) e inicia sesión
2. Click en "New Project"
3. Selecciona "Deploy from GitHub repo"
4. Autoriza Railway a acceder a tu repositorio
5. Selecciona tu repositorio `valparaiso-login`

### Paso 2: Agregar PostgreSQL

1. En tu proyecto de Railway, click en "+ New"
2. Selecciona "Database" → "PostgreSQL"
3. Railway creará automáticamente la base de datos
4. Railway creará automáticamente la variable `DATABASE_URL`

### Paso 3: Configurar Variables de Entorno

En tu servicio de backend (no en la base de datos), agrega estas variables:

```
OPENAI_API_KEY=tu-api-key-aqui
DATABASE_URL=${{Postgres.DATABASE_URL}}
HOST=0.0.0.0
PORT=${{PORT}}
```

**Nota:** Railway automáticamente conecta `${{Postgres.DATABASE_URL}}` a tu base PostgreSQL.

### Paso 4: Configurar el Build

Railway debería detectar automáticamente que es Python. Si no:

1. Click en "Settings" del servicio backend
2. En "Build Command" deja vacío (o `pip install -r requirements.txt`)
3. En "Start Command" pon: `python main.py`

### Paso 5: Crear las Tablas

Tienes 2 opciones:

#### Opción A: Usando Railway CLI (recomendado)


```bash
# Instalar Railway CLI
npm install -g @railway/cli

# Conectar a tu base de datos
railway login
railway link
railway connect Postgres

# Ejecutar el schema
\i backend/schema.sql
# O copiar y pegar el contenido del archivo
```

#### Opción B: Usando pgAdmin o DBeaver

1. En Railway, click en tu base PostgreSQL
2. Ve a "Connect" y copia la "Connection URL"
3. Abre pgAdmin/DBeaver y conecta con esa URL
4. Ejecuta el contenido de `backend/schema.sql`

### Paso 6: Migrar Datos (Opcional)

Si tienes datos en SQLite que quieres migrar:

```bash
# Configurar DATABASE_URL temporal en .env
DATABASE_URL=tu-database-url-de-railway

# Ejecutar migración
python backend/migrate_data.py
```

### Paso 7: Deploy!

1. Railway automáticamente detectará cambios en main
2. Tu backend estará en: `https://tu-proyecto.up.railway.app`

---

## 🎨 Opción 2: Deploy en Render

### Paso 1: Crear Base de Datos PostgreSQL

1. Ve a [render.com](https://render.com) e inicia sesión
2. Click en "New +" → "PostgreSQL"
3. Configura:
   - Name: `valparaiso-db`
   - Database: `valparaiso`
   - User: `valparaiso_user`
   - Region: Oregon (free tier)
   - Plan: Free
4. Click "Create Database"
5. Guarda la "Internal Database URL"

### Paso 2: Crear Web Service

1. Click en "New +" → "Web Service"
2. Conecta tu repositorio de GitHub
3. Configura:
   - Name: `valparaiso-backend`
   - Root Directory: `backend`
   - Environment: `Python 3`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `python main.py`

### Paso 3: Variables de Entorno

En "Environment" agrega:

```
DATABASE_URL=tu-internal-database-url-de-render
OPENAI_API_KEY=tu-api-key
HOST=0.0.0.0
PORT=10000
```

### Paso 4: Crear Tablas

1. En tu base de datos en Render, ve a "Connect"
2. Usa "External Database URL" con pgAdmin/DBeaver
3. Ejecuta `backend/schema.sql`

### Paso 5: Deploy!

Render automáticamente hará deploy. Tu backend estará en:
`https://valparaiso-backend.onrender.com`

---

## 🖥️ Conectar el Frontend

En tu proyecto de Vercel o donde tengas el frontend:

1. Agrega variable de entorno:
```
NEXT_PUBLIC_API_URL=https://tu-backend-url.railway.app
# o
NEXT_PUBLIC_API_URL=https://tu-backend.onrender.com
```

2. En tu código frontend, usa:
```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
```

---

## ✅ Verificar que Funciona

```bash
# Probar health check
curl https://tu-backend-url/

# Probar endpoint
curl https://tu-backend-url/usuarios
```

---

## 🔧 Troubleshooting

### Error: "Module psycopg2 not found"
- Asegúrate que `psycopg2-binary==2.9.9` está en `requirements.txt`
- Redeploya el servicio

### Error: "Could not connect to database"
- Verifica que `DATABASE_URL` está correctamente configurada
- Verifica que la base PostgreSQL está corriendo
- En Railway, asegúrate de usar `${{Postgres.DATABASE_URL}}`

### Error: "Table does not exist"
- Ejecuta `schema.sql` en tu base PostgreSQL
- Verifica la conexión con pgAdmin

### El backend no inicia
- Revisa los logs en Railway/Render
- Verifica que `main.py` existe en la raíz de `backend/`
- Verifica que todas las variables de entorno están configuradas

---

## 📊 Backup de Base de Datos

### En Railway:
```bash
railway connect Postgres
pg_dump > backup.sql
```

### En Render:
```bash
pg_dump -h [hostname] -U [user] -d [database] > backup.sql
```

---

## 🚀 Próximos Pasos

1. Configura CORS en tu backend si el frontend está en otro dominio
2. Configura variables de entorno de producción
3. Monitorea los logs regularmente
4. Configura backups automáticos

¡Listo! Tu backend debería estar funcionando en producción con PostgreSQL.
