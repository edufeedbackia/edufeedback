# 📧 Configuración de Resend para Envío de Correos

Esta guía te ayudará a configurar **Resend** para que la plataforma pueda enviar correos electrónicos reales a los alumnos.

## 🎯 ¿Qué es Resend?

Resend es un servicio moderno de envío de correos electrónicos diseñado para desarrolladores. Es fácil de usar, confiable y tiene un plan gratuito generoso (3,000 correos/mes).

## 📝 Pasos para Configurar Resend

### 1. Crear Cuenta en Resend

1. Ve a [https://resend.com](https://resend.com)
2. Haz clic en "Sign Up" (Registrarse)
3. Regístrate con tu correo electrónico o GitHub
4. Verifica tu correo electrónico

### 2. Obtener tu API Key

1. Una vez dentro, ve al dashboard
2. En el menú lateral, haz clic en "API Keys"
3. Haz clic en "Create API Key"
4. Dale un nombre descriptivo (ej: "Plataforma Evaluaciones - Producción")
5. **Copia la API key** (solo se muestra una vez)
   - Debe verse algo como: `re_abc123def456...`

### 3. Configurar Variables de Entorno

#### Para Desarrollo Local:

1. Abre el archivo `.env` en el directorio `backend/`
2. Si no existe, cópialo desde `.env.example`:
   ```bash
   cp .env.example .env
   ```

3. Agrega/edita estas líneas:
   ```env
   # Resend Email Configuration
   RESEND_API_KEY=re_tu_api_key_aqui
   FROM_EMAIL=onboarding@resend.dev
   FRONTEND_URL=http://localhost:3000
   ```

   **Nota:** `onboarding@resend.dev` es el correo de prueba que Resend proporciona. Funciona para desarrollo, pero solo envía correos a tu propia dirección.

#### Para Producción (Railway):

1. Ve a tu proyecto en Railway Dashboard
2. Haz clic en tu servicio backend
3. Ve a la pestaña "Variables"
4. Agrega estas variables:
   ```
   RESEND_API_KEY=re_tu_api_key_aqui
   FROM_EMAIL=noreply@tudominio.com
   FRONTEND_URL=https://tuapp.vercel.app
   ```

### 4. (Opcional) Verificar tu Dominio

Para usar tu propio dominio en vez de `onboarding@resend.dev`:

1. En Resend dashboard, ve a "Domains"
2. Haz clic en "Add Domain"
3. Ingresa tu dominio (ej: `tudominio.com`)
4. Sigue las instrucciones para añadir registros DNS:
   - Necesitarás acceso al panel de tu proveedor de dominios (GoDaddy, Namecheap, Cloudflare, etc.)
   - Copia los registros TXT, MX, y CNAME que Resend te proporciona
   - Agrégalos en tu proveedor de dominios
   - Espera 24-48 horas para que se propaguen

5. Una vez verificado, actualiza la variable:
   ```env
   FROM_EMAIL=noreply@tudominio.com
   ```

## 🧪 Probar el Envío de Correos

### Prueba Rápida

1. Reinicia el backend para que tome las nuevas variables:
   ```bash
   # En el directorio backend/
   python3 -m uvicorn src.main:app --reload
   ```

2. En tu aplicación, invita a un alumno a una asignatura con **TU PROPIO CORREO**
3. Deberías recibir el correo de invitación en unos segundos
4. Revisa tu bandeja de entrada (y spam, por si acaso)

### Verificar en Resend Dashboard

1. Ve a "Logs" en Resend dashboard
2. Verás todos los correos enviados, su estado y cualquier error

## 📊 Límites del Plan Gratuito

- **3,000 correos por mes** ✅
- Perfecto para uso académico
- Sin límite de tiempo (gratis forever)
- Soporte por email

Si necesitas más:
- Plan Pro: $20/mes por 50,000 correos
- Plan Business: desde $80/mes

## ❓ Troubleshooting

### El correo no llega

1. **Verifica tu API key:**
   ```bash
   echo $RESEND_API_KEY
   # Debe mostrar: re_abc123...
   ```

2. **Revisa los logs del backend:**
   ```bash
   tail -f /tmp/backend.log
   ```
   Busca mensajes como "Correo enviado exitosamente" o errores

3. **Verifica en Resend dashboard:**
   - Ve a "Logs"
   - Busca tu correo
   - Ve el estado (delivered, bounced, etc.)

### Error "Invalid API key"

- Verifica que copiaste la API key completa
- Asegúrate de que no tiene espacios extra
- Genera una nueva API key si es necesario

### Correo cae en spam

- Esto es normal con `onboarding@resend.dev`
- **Solución:** Verifica tu propio dominio (ver paso 4)
- Los correos desde tu dominio tienen mejor reputación

### TypeError o ImportError con resend

1. Verifica la instalación:
   ```bash
   pip3 list | grep resend
   ```

2. Si no está instalado:
   ```bash
   pip3 install resend
   ```

## 📚 Recursos Adicionales

- [Documentación de Resend](https://resend.com/docs)
- [Templates de Email](https://resend.com/docs/send-with-react)
- [Verificación de Dominio](https://resend.com/docs/dashboard/domains/introduction)

## ✉️ Templates de Correo Incluidos

La plataforma incluye 2 templates profesionales:

1. **Invitación a Asignatura** (`invitacion_asignatura.html`)
   - Se envía cuando un profesor invita a un alumno
   - Incluye botón de registro y pasos a seguir
   - Diseño responsive y profesional

2. **Bienvenida** (`bienvenida.html`)
   - Se envía cuando un alumno completa su registro
   - Confirma los datos de su cuenta
   - Lista las características de la plataforma

Puedes personalizar estos templates en:
`backend/src/templates/emails/`

## 🎉 ¡Listo!

Una vez configurado, la plataforma enviará automáticamente:
- ✅ Correo de invitación cuando se invite a un alumno
- ✅ Correo de bienvenida cuando un alumno complete su registro
- ✅ Reenvío de invitaciones cuando se solicite

---

**¿Necesitas ayuda?** Revisa los logs del backend o contacta al equipo de soporte.
