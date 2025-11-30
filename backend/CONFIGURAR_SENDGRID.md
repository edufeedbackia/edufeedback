# Configuración de SendGrid para Envío de Correos

Este documento explica cómo configurar SendGrid para el envío de correos electrónicos en la plataforma educativa de la Universidad de Valparaíso.

## ¿Por qué SendGrid?

- ✅ **No requiere dominio propio**: Puedes enviar correos sin necesidad de tener un dominio verificado
- ✅ **100 emails gratis por día**: Plan gratuito permanente
- ✅ **Fácil configuración**: 5 minutos para estar operativo
- ✅ **Alta confiabilidad**: Excelente deliverability
- ✅ **Envío masivo personalizado**: Perfecto para notificar a múltiples alumnos

## Paso 1: Crear Cuenta en SendGrid

1. Ve a https://signup.sendgrid.com/
2. Completa el formulario de registro:
   - Email
   - Nombre completo
   - Contraseña
   - Empresa (puedes poner "Universidad de Valparaíso")
3. Verifica tu email (revisa tu bandeja de entrada)
4. Completa el onboarding:
   - **How will you send email?**: Selecciona "Web API"
   - **What language will you use?**: Selecciona "Python"
   - **Do you want to continue with one-time sender verification?**: Selecciona "Yes"

## Paso 2: Crear API Key

1. Una vez dentro del dashboard, ve a **Settings → API Keys**
2. Click en **"Create API Key"**
3. Configuración:
   - **API Key Name**: `Valparaiso Platform` (o el nombre que prefieras)
   - **API Key Permissions**: Selecciona **"Restricted Access"**
   - En la lista de permisos, busca **"Mail Send"** y selecciona **"Full Access"**
   - Los demás permisos déjalos en "No Access"
4. Click en **"Create & View"**
5. **⚠️ IMPORTANTE**: Copia la API Key que se muestra (empieza con `SG.`)
   - Solo se muestra UNA VEZ
   - Guárdala en un lugar seguro
   - La necesitarás para el archivo `.env`

## Paso 3: Verificar Single Sender (Email de Remitente)

Este es el paso más importante. Debes verificar el email desde el cual enviarás correos.

1. Ve a **Settings → Sender Authentication**
2. Click en **"Verify a Single Sender"**
3. Completa el formulario:
   - **From Name**: `Sistema Valparaíso` (o el nombre que quieras que vean los alumnos)
   - **From Email Address**: Tu email (ej: `tu@gmail.com`, `profesor@universidad.cl`, etc.)
   - **Reply To**: El mismo email que pusiste arriba
   - **Company Address**: Cualquier dirección (ej: "Errázuriz 2120")
   - **City**: "Valparaíso"
   - **State**: "Valparaíso"
   - **Zip Code**: "2340000"
   - **Country**: "Chile"
   - **Nickname**: `Valparaiso Sender` (es solo para identificarlo internamente)
4. Click en **"Create"**
5. **Verifica tu email**:
   - SendGrid te enviará un correo al email que configuraste
   - Abre el correo y haz click en el link de verificación
   - Esto puede tardar 1-2 minutos en llegar
6. Una vez verificado, verás un ✅ verde en la lista de senders

## Paso 4: Configurar Variables de Entorno

1. Copia el archivo de ejemplo:
   ```bash
   cp .env.example .env
   ```

2. Edita el archivo `.env` y configura:
   ```bash
   # SendGrid Configuration
   SENDGRID_API_KEY=SG.tu_api_key_que_copiaste_en_paso_2
   SENDGRID_FROM_EMAIL=tu_email_verificado@gmail.com
   SENDGRID_FROM_NAME=Sistema Valparaíso
   ```

3. **Ejemplo completo del `.env`**:
   ```bash
   # OpenAI
   OPENAI_API_KEY=sk-proj-tu-api-key-de-openai

   # Database
   DATABASE_URL=postgresql://usuario@localhost:5432/valparaiso_db

   # Server
   HOST=0.0.0.0
   PORT=8000

   # SendGrid
   SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   SENDGRID_FROM_EMAIL=profesor@gmail.com
   SENDGRID_FROM_NAME=Sistema Educativo UV

   # Frontend
   FRONTEND_URL=http://localhost:3000
   ```

## Paso 5: Instalar Dependencias

```bash
pip install -r requirements.txt
```

Esto instalará `sendgrid==6.11.0` junto con las demás dependencias.

## Paso 6: Probar el Envío de Correos

Crea un archivo de prueba `test_email.py`:

```python
from src.services.email_service import enviar_resultados_evaluacion

# Prueba de envío individual
resultado = enviar_resultados_evaluacion(
    correo="tu_email@gmail.com",  # Cambia por tu email para probar
    alumno_nombre="Juan Pérez",
    titulo_evaluacion="Evaluación de Prueba",
    nota=6.5,
    retroalimentacion="Excelente trabajo. Sigue así!"
)

print(f"✓ Resultado: {resultado}")
```

Ejecuta:
```bash
python test_email.py
```

Si todo está bien configurado, deberías:
- Ver en consola: `✓ Email enviado a tu_email@gmail.com`
- Recibir el correo en tu bandeja de entrada en 10-30 segundos

## Funciones Disponibles

### 1. Envío Individual de Resultados
```python
from src.services.email_service import enviar_resultados_evaluacion

resultado = enviar_resultados_evaluacion(
    correo="alumno@ejemplo.com",
    alumno_nombre="María González",
    titulo_evaluacion="Evaluación Matemáticas",
    nota=7.0,
    retroalimentacion="Perfecto dominio de todos los conceptos"
)
```

### 2. Envío Masivo de Resultados
```python
from src.services.email_service import enviar_resultados_evaluacion_masivo

alumnos = [
    {
        'email': 'juan@ejemplo.com',
        'nombre': 'Juan Pérez',
        'titulo_evaluacion': 'Evaluación Matemáticas',
        'nota': 6.5,
        'retroalimentacion': 'Buen trabajo en general...'
    },
    {
        'email': 'maria@ejemplo.com',
        'nombre': 'María González',
        'titulo_evaluacion': 'Evaluación Matemáticas',
        'nota': 7.0,
        'retroalimentacion': 'Excelente desempeño...'
    }
]

resultado = enviar_resultados_evaluacion_masivo(alumnos)
print(f"Enviados: {resultado['enviados']}/{resultado['total']}")
```

### 3. Invitaciones a Asignaturas
```python
from src.services.email_service import enviar_invitacion_asignatura

resultado = enviar_invitacion_asignatura(
    correo="nuevo.alumno@ejemplo.com",
    token="abc123xyz",
    asignatura_nombre="Cálculo I",
    profesor_nombre="Dr. Pedro Soto"
)
```

### 4. Invitaciones Masivas
```python
from src.services.email_service import enviar_invitaciones_masivas

invitaciones = [
    {'correo': 'alumno1@ejemplo.com', 'token': 'token1'},
    {'correo': 'alumno2@ejemplo.com', 'token': 'token2'},
    {'correo': 'alumno3@ejemplo.com', 'token': 'token3'}
]

resultado = enviar_invitaciones_masivas(
    invitaciones=invitaciones,
    asignatura_nombre="Cálculo I",
    profesor_nombre="Dr. Pedro Soto"
)
```

## Límites del Plan Gratuito

- **100 emails por día**: Permanente
- **Sin límite de destinatarios**: Puedes enviar a 100 personas diferentes por día
- **Sin expiración**: El plan gratuito no expira

## Configuración para Producción (Railway)

1. Ve al Dashboard de Railway
2. Selecciona tu proyecto
3. Ve a **Variables**
4. Agrega las siguientes variables:
   ```
   SENDGRID_API_KEY=SG.tu_api_key
   SENDGRID_FROM_EMAIL=tu_email_verificado@gmail.com
   SENDGRID_FROM_NAME=Sistema Valparaíso
   ```
5. Haz redeploy del proyecto

## Troubleshooting

### Error: "SendGrid no está configurado"
**Solución**: Verifica que `SENDGRID_API_KEY` esté configurada en tu `.env`

### Error: "The from email does not match a verified Sender Identity"
**Solución**:
1. Ve a Settings → Sender Authentication
2. Verifica que tu email tenga un ✅ verde
3. Si no, haz click en el link de verificación que SendGrid te envió por email
4. Asegúrate de que `SENDGRID_FROM_EMAIL` en `.env` coincida exactamente con el email verificado

### Los correos llegan a spam
**Solución**:
- Esto es normal al principio
- A medida que envíes más correos, SendGrid mejorará tu reputación
- Pide a los destinatarios que marquen como "No es spam"
- Para mejor deliverability, considera verificar un dominio propio en el futuro

### Error 429: Too Many Requests
**Solución**: Has excedido el límite de 100 emails/día. Espera hasta el día siguiente o actualiza tu plan.

## Soporte

- **Documentación oficial**: https://docs.sendgrid.com/
- **API Reference**: https://docs.sendgrid.com/api-reference/mail-send/mail-send
- **Soporte**: https://support.sendgrid.com/

## Migración desde Resend

Si anteriormente usabas Resend:

1. ✅ Ya se eliminó `resend==2.4.0` de `requirements.txt`
2. ✅ Ya se agregó `sendgrid==6.11.0`
3. ✅ Ya se actualizó `src/services/email_service.py`
4. ✅ Ya se actualizó `src/config/settings.py`
5. ⚠️ Solo debes configurar las nuevas variables de entorno (ver Paso 4)

**Diferencias clave**:
- Resend requería dominio verificado ❌
- SendGrid permite Single Sender Verification (solo email) ✅
- Resend: 3,000 emails/mes
- SendGrid: 100 emails/día (3,000/mes también)
- Ambos tienen APIs similares, pero SendGrid es más flexible
