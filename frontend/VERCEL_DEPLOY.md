# 🚀 Deploy del Frontend en Vercel

## ✅ Checklist Pre-Deploy

Antes de hacer deploy, verifica que tengas:

- [x] `.env.example` como referencia
- [x] `.gitignore` actualizado (excluye `.env.local`)
- [x] URL del backend en Railway funcionando
- [x] Todas las URLs del API centralizadas en `lib/config.ts`

## 🚀 Pasos para Deploy

### 1. Subir el código a GitHub

```bash
cd /Users/benjaminserranobarba/Desktop/Trabajo/valparaiso-login

# Si hay cambios pendientes
git add frontend/
git commit -m "Preparar frontend para deploy en Vercel"
git push origin main
```

### 2. Crear Proyecto en Vercel

1. Ve a [vercel.com](https://vercel.com)
2. Click en **"Add New Project"** o **"Import Project"**
3. Selecciona **"Import Git Repository"**
4. Conecta tu cuenta de GitHub si aún no lo has hecho
5. Busca y selecciona tu repositorio `AI-UV-WEB`

### 3. Configurar el Proyecto

En la página de configuración del proyecto:

#### Root Directory
- Click en **"Edit"** junto a "Root Directory"
- Selecciona o escribe: `frontend`
- Esto le indica a Vercel que tu proyecto Next.js está en la carpeta `frontend/`

#### Framework Preset
- Vercel debería detectar automáticamente **Next.js**
- Si no lo detecta, selecciónalo manualmente

#### Build Settings (Dejar por defecto)
- Build Command: `next build`
- Output Directory: `.next`
- Install Command: `npm install` o `pnpm install`

### 4. Configurar Variables de Entorno

**IMPORTANTE:** Esta es la configuración MÁS crítica.

En la sección **"Environment Variables"**, agrega:

| Name | Value |
|------|-------|
| `NEXT_PUBLIC_API_URL` | `https://ai-uv-web-production.up.railway.app` |

**Notas importantes:**
- NO incluyas la barra final `/` al final de la URL
- Usa la URL de tu backend en Railway
- La variable DEBE empezar con `NEXT_PUBLIC_` para estar disponible en el cliente

### 5. Deploy

1. Click en **"Deploy"**
2. Vercel empezará a construir tu aplicación (2-3 minutos)
3. Verás logs en tiempo real del build
4. Cuando termine, verás **"Build successful"**

Tu frontend estará disponible en:
```
https://tu-proyecto.vercel.app
```

Vercel también te dará URLs únicas para cada deploy:
```
https://tu-proyecto-hash.vercel.app
```

### 6. Configurar Dominio Personalizado (Opcional)

1. Ve a tu proyecto en Vercel
2. Click en **"Settings"** → **"Domains"**
3. Agrega tu dominio personalizado
4. Sigue las instrucciones para configurar DNS

## 🔧 Troubleshooting

### Error: "API calls failing" o CORS errors

**Problema:** El backend en Railway no permite peticiones desde Vercel.

**Solución:** Verifica que el backend tenga CORS configurado correctamente.

En `backend/src/main.py`, debes tener:
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, especifica tu dominio de Vercel
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Error: "NEXT_PUBLIC_API_URL is undefined"

**Problema:** La variable de entorno no está configurada o no empieza con `NEXT_PUBLIC_`.

**Solución:**
1. Ve a Vercel → Tu proyecto → **Settings** → **Environment Variables**
2. Verifica que la variable se llame exactamente: `NEXT_PUBLIC_API_URL`
3. Verifica que el valor sea la URL correcta de Railway
4. **Redeploya** después de cambiar variables (Vercel no las actualiza automáticamente)

### Error: "Module not found" o build failures

**Problema:** Dependencias no instaladas o configuración incorrecta.

**Solución:**
1. Verifica que `package.json` esté en `frontend/`
2. Verifica que Root Directory esté configurado como `frontend`
3. Revisa los logs de build en Vercel para más detalles

### El sitio carga pero las llamadas API fallan

**Problema:** La URL del backend no es accesible desde el cliente.

**Solución:**
1. Verifica que el backend en Railway esté funcionando:
   ```bash
   curl https://ai-uv-web-production.up.railway.app/usuarios/
   ```
2. Abre las DevTools del navegador (F12) → Pestaña "Network"
3. Verifica qué URL está intentando llamar
4. Si es `localhost:8000`, significa que `NEXT_PUBLIC_API_URL` no está configurada

### Cambios no se reflejan después de push

**Problema:** Vercel no está reconstruyendo automáticamente.

**Solución:**
1. Ve a tu proyecto en Vercel → **Deployments**
2. Verifica que haya un nuevo deployment después de tu push
3. Si no hay, ve a **Settings** → **Git** y verifica la integración
4. Puedes forzar un redeploy con el botón **"Redeploy"**

## 📊 Variables de Entorno Completas

Para desarrollo local (`.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Para producción (Vercel):
```env
NEXT_PUBLIC_API_URL=https://ai-uv-web-production.up.railway.app
```

## 🔄 Actualizar la URL del Backend

Si cambias la URL de Railway o el backend:

1. Ve a Vercel → Tu proyecto
2. Ve a **Settings** → **Environment Variables**
3. Edita el valor de `NEXT_PUBLIC_API_URL`
4. Click en **"Save"**
5. Ve a **Deployments** → Click en el último deployment
6. Click en **"Redeploy"** (los botones de tres puntos)
7. Espera 2-3 minutos

## 🎯 Verificar que Todo Funcione

Después del deploy, verifica:

### 1. Login
- Ve a tu URL de Vercel
- Intenta hacer login
- Verifica que redirija correctamente

### 2. Asignaturas
- Como profesor: Verifica que veas tus asignaturas
- Como alumno: Verifica que veas las asignaturas inscritas

### 3. Evaluaciones
- Crea una evaluación nueva
- Verifica que se guarde en la base de datos de Railway
- Como alumno, toma la evaluación
- Verifica que la corrección automática funcione

### 4. DevTools
- Abre DevTools (F12) → Pestaña "Console"
- No deberían haber errores críticos
- Pestaña "Network": Todas las llamadas API deberían ser a Railway, no a localhost

## 📞 Ayuda

Si tienes problemas:
- Revisa los logs de build en Vercel (pestaña "Logs")
- Revisa DevTools en el navegador (F12)
- Verifica que el backend en Railway esté corriendo
- Verifica que CORS esté habilitado en el backend

## 🔗 Links Importantes

- **Frontend (Vercel):** Tu URL de Vercel
- **Backend (Railway):** https://ai-uv-web-production.up.railway.app
- **Repositorio:** https://github.com/BenjaminSerrano/AI-UV-WEB

---

**¡Listo para deploy!** 🚀
