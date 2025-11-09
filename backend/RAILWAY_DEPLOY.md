# 🚂 Deploy Rápido en Railway

## ✅ Checklist Pre-Deploy

Antes de hacer deploy, verifica que tengas:

- [x] `.gitignore` actualizado (excluye database.db)
- [x] `railway.json` configurado
- [x] `runtime.txt` con Python 3.11
- [x] `requirements.txt` con todas las dependencias
- [x] `.env.example` como referencia

## 🚀 Pasos para Deploy

### 1. Subir el código a GitHub

```bash
cd /Users/benjaminserranobarba/Desktop/Trabajo/valparaiso-login

# Si aún no tienes git inicializado
git init
git add .
git commit -m "Preparado para deploy en Railway con PostgreSQL"

# Conectar a GitHub (crea un repo nuevo en github.com primero)
git remote add origin https://github.com/tu-usuario/tu-repo.git
git branch -M main
git push -u origin main
```

### 2. Crear Proyecto en Railway

1. Ve a [railway.app](https://railway.app)
2. Click en **"New Project"**
3. Selecciona **"Deploy from GitHub repo"**
4. Autoriza Railway a acceder a tu GitHub
5. Selecciona tu repositorio `valparaiso-login`
6. Railway detectará automáticamente que es Python

### 3. Agregar PostgreSQL

1. En tu proyecto de Railway, click en **"+ New"**
2. Selecciona **"Database"** → **"Add PostgreSQL"**
3. Railway creará la base de datos automáticamente
4. Espera a que termine de provisionar (30 segundos aprox)

### 4. Configurar Variables de Entorno

En tu **servicio de backend** (NO en la base de datos):

1. Click en tu servicio backend
2. Ve a **"Variables"**
3. Agrega estas variables:

```env
OPENAI_API_KEY=sk-proj-tu-api-key-aqui
DATABASE_URL=${{Postgres.DATABASE_URL}}
HOST=0.0.0.0
PORT=${{PORT}}
```

**IMPORTANTE:**
- `${{Postgres.DATABASE_URL}}` es una referencia automática a tu base PostgreSQL
- `${{PORT}}` es el puerto que Railway asigna automáticamente
- NO pongas valores hardcodeados, usa las referencias

### 5. Configurar Root Directory (Si es necesario)

Si tu repositorio tiene `backend/` y `frontend/` separados:

1. Click en tu servicio backend
2. Ve a **"Settings"**
3. En **"Root Directory"** pon: `backend`
4. Click en **"Save"**

### 6. Crear las Tablas en PostgreSQL

Tienes 2 opciones:

#### Opción A: Railway CLI (Recomendado)

```bash
# Instalar Railway CLI
npm install -g @railway/cli

# Login
railway login

# Conectar a tu proyecto
railway link

# Conectar a PostgreSQL
railway connect Postgres

# Dentro de psql, ejecutar:
\i backend/schema.sql
\q
```

#### Opción B: Copiar y Pegar SQL

1. En Railway, click en tu base **Postgres**
2. Ve a **"Data"** → **"Query"**
3. Abre `backend/schema.sql` en tu editor local
4. Copia todo el contenido
5. Pégalo en el Query editor de Railway
6. Click en **"Run"**

### 7. Verificar el Deploy

1. Railway hará deploy automáticamente
2. Espera 2-3 minutos
3. Verás logs en tiempo real
4. Cuando termine, verás **"Build successful"**

Tu backend estará disponible en:
```
https://tu-proyecto-production.up.railway.app
```

### 8. Probar la API

```bash
# Prueba rápida
curl https://tu-proyecto-production.up.railway.app/usuarios/

# Debería devolver: []
```

## 🔧 Troubleshooting

### Error: "Module psycopg2 not found"
- Verifica que `psycopg2-binary==2.9.11` esté en `requirements.txt`
- Haz un nuevo commit y push

### Error: "Could not connect to database"
- Verifica que `DATABASE_URL` esté configurada
- Debe ser: `${{Postgres.DATABASE_URL}}` (con las llaves)
- Verifica que la base PostgreSQL esté corriendo

### Error: "Table does not exist"
- Ejecuta `schema.sql` en tu base de datos
- Usa Railway CLI o el Query editor

### El backend no inicia
- Revisa los logs en Railway (pestaña "Logs")
- Verifica que todas las variables estén configuradas
- Verifica que `main.py` esté en la raíz de `backend/`

## 📊 Variables de Entorno Completas

```env
# Requeridas
OPENAI_API_KEY=sk-proj-...          # Tu API key de OpenAI
DATABASE_URL=${{Postgres.DATABASE_URL}}  # Auto-provista por Railway
HOST=0.0.0.0                        # Para que escuche todas las interfaces
PORT=${{PORT}}                      # Auto-provisto por Railway

# Opcionales
N8N_WEBHOOK_URL=https://...         # Si usas N8N
```

## 🎯 Siguientes Pasos

Una vez desplegado:

1. ✅ Anota la URL de tu backend
2. ✅ Actualiza tu frontend con la nueva URL
3. ✅ Crea un usuario de prueba
4. ✅ Prueba el login
5. ✅ Prueba crear una evaluación

## 📞 Ayuda

Si tienes problemas:
- Revisa los logs en Railway (pestaña "Logs")
- Verifica que todas las variables estén bien configuradas
- Asegúrate de que las tablas estén creadas en PostgreSQL

---

**¡Listo para deploy!** 🚀
