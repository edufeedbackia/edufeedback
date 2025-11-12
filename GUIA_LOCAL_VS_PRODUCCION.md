# Guía: Configuración Local vs Producción

Esta guía te ayuda a cambiar rápidamente entre configuración de desarrollo local y producción.

## Estado Actual: DESARROLLO LOCAL

Tu proyecto está configurado actualmente para ejecutarse en local. Los archivos están listos para desarrollo.

---

## Desarrollo Local (Estado Actual)

### Backend

**Archivo: `backend/.env`**
- ✅ OpenAI API Key configurada
- ✅ PostgreSQL local en puerto 5433
- ✅ Servidor en localhost:8000

**Archivo: `backend/src/main.py`**
- ✅ CORS permite todos los orígenes (`allow_origins=["*"]`)

### Frontend

**Archivo: `frontend/.env.local`**
- ✅ API URL apunta a `http://localhost:8000`

**Archivo: `frontend/lib/config.ts`**
- ✅ Usa variable de entorno con fallback a localhost

---

## Para Pasar a Producción

### Paso 1: Backend (Railway)

1. **Comenta las líneas de desarrollo en `backend/.env`**:
   ```bash
   # OPENAI_API_KEY='sk-proj-...'
   # DATABASE_URL=postgresql://benjaminserranobarba@localhost:5433/valparaiso_db
   # HOST=0.0.0.0
   # PORT=8000
   ```

2. **En Railway Dashboard, configura estas variables**:
   - `OPENAI_API_KEY`: Tu API key de OpenAI
   - `DATABASE_URL`: Railway lo configura automáticamente si agregas PostgreSQL
   - `PORT`: Railway lo asigna automáticamente

3. **Actualiza CORS en `backend/src/main.py`**:
   - Comenta el middleware actual (líneas 14-20)
   - Descomenta el middleware de producción (líneas 23-32)
   - Reemplaza `"https://tu-proyecto.vercel.app"` con tu URL real de Vercel

### Paso 2: Frontend (Vercel)

1. **NO modifiques el archivo `frontend/.env.local`** (este archivo no se sube a producción)

2. **En Vercel Dashboard → Settings → Environment Variables**:
   - Variable: `NEXT_PUBLIC_API_URL`
   - Valor: `https://tu-backend.up.railway.app` (URL de tu backend en Railway)

3. **Redeploya después de agregar la variable**

---

## Para Volver a Desarrollo Local

### Backend
1. Descomenta las líneas de desarrollo local en `backend/.env`
2. Comenta el middleware de producción en `backend/src/main.py` (líneas 23-32)
3. Descomenta el middleware de desarrollo (líneas 14-20)

### Frontend
1. Asegúrate que `frontend/.env.local` tenga:
   ```
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```

---

## Checklist Rápido

### Antes de subir a producción:
- [ ] Comentar configuraciones locales en `backend/.env`
- [ ] Configurar variables en Railway Dashboard
- [ ] Actualizar CORS en `backend/src/main.py`
- [ ] Configurar `NEXT_PUBLIC_API_URL` en Vercel Dashboard
- [ ] Hacer commit y push a GitHub
- [ ] Verificar deploy en Railway
- [ ] Verificar deploy en Vercel
- [ ] Probar la conexión frontend-backend en producción

### Antes de trabajar en local:
- [ ] Descomentar configuraciones locales en `backend/.env`
- [ ] Restaurar CORS con `allow_origins=["*"]` en `backend/src/main.py`
- [ ] Verificar `frontend/.env.local` apunta a localhost
- [ ] Iniciar PostgreSQL local
- [ ] Iniciar backend: `python backend/main.py`
- [ ] Iniciar frontend: `cd frontend && npm run dev`

---

## Archivos Clave

| Archivo | Propósito |
|---------|-----------|
| `backend/.env` | Configuración de variables de entorno del backend |
| `backend/src/main.py` | Configuración de CORS y aplicación FastAPI |
| `frontend/.env.local` | Variables de entorno para desarrollo local (NO se sube a GitHub) |
| `frontend/lib/config.ts` | Configuración centralizada que lee las variables de entorno |

---

## Notas Importantes

1. **Nunca subas `.env` a GitHub**: Está en `.gitignore` por seguridad
2. **Las API Keys deben estar solo en los dashboards**: Railway y Vercel son seguros
3. **CORS en producción**: Siempre especifica los dominios exactos, nunca uses `"*"`
4. **Variables de entorno en Vercel**: Siempre redeploya después de cambiarlas

---

## Comandos Útiles

```bash
# Iniciar backend local
cd backend
python main.py

# Iniciar frontend local
cd frontend
npm run dev

# Ver logs de Railway (requiere railway CLI)
railway logs

# Ver deployments en Vercel (requiere vercel CLI)
vercel logs
```
