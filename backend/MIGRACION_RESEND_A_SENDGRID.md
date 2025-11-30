# ✅ Migración Completada: Resend → SendGrid

## Cambios Realizados

### 1. ✅ Dependencias Actualizadas
- **Eliminado**: `resend==2.4.0`
- **Agregado**: `sendgrid==6.11.0`
- **Archivo**: `requirements.txt`

### 2. ✅ Servicio de Email Reescrito
- **Archivo**: `src/services/email_service.py`
- **Cambios**:
  - Eliminado todas las referencias a Resend
  - Implementado con SendGrid API
  - Agregada función nueva: `enviar_resultados_evaluacion_masivo()`
  - Mejorado logging y manejo de errores

### 3. ✅ Configuración Actualizada
- **Archivo**: `src/config/settings.py`
- **Variables nuevas**:
  - `SENDGRID_API_KEY` (reemplaza `RESEND_API_KEY`)
  - `SENDGRID_FROM_EMAIL` (reemplaza `FROM_EMAIL`)
  - `SENDGRID_FROM_NAME` (nuevo)

### 4. ✅ Archivos de Configuración
- **Actualizado**: `.env.example` con instrucciones de SendGrid
- **Creado**: `CONFIGURAR_SENDGRID.md` con guía completa paso a paso
- **Creado**: `test_sendgrid.py` para probar el servicio
- **Eliminado**: `CONFIGURAR_RESEND.md`

## 🚀 Próximos Pasos (Para ti)

### Paso 1: Instalar Nuevas Dependencias
```bash
cd backend
pip install -r requirements.txt
```

Esto instalará SendGrid y eliminará Resend si estaba instalado.

### Paso 2: Configurar SendGrid

#### Opción A: Configuración Rápida (5 minutos)
1. **Crear cuenta en SendGrid**:
   - Ve a https://signup.sendgrid.com/
   - Regístrate gratis

2. **Crear API Key**:
   - Settings → API Keys → Create API Key
   - Nombre: "Valparaiso Platform"
   - Permisos: Mail Send = Full Access
   - Copia la API Key (empieza con `SG.`)

3. **Verificar tu email**:
   - Settings → Sender Authentication → Verify a Single Sender
   - Ingresa tu email (ej: tu@gmail.com)
   - Verifica el email que te llega

4. **Configurar .env**:
   ```bash
   SENDGRID_API_KEY=SG.tu_api_key_aqui
   SENDGRID_FROM_EMAIL=tu_email_verificado@gmail.com
   SENDGRID_FROM_NAME=Sistema Valparaíso
   ```

#### Opción B: Guía Detallada
Lee el archivo `CONFIGURAR_SENDGRID.md` para instrucciones paso a paso con capturas.

### Paso 3: Probar el Servicio
```bash
python3 test_sendgrid.py
```

Este script te permitirá:
- Verificar que SendGrid está configurado
- Enviar un email de prueba individual
- Enviar emails de prueba masivos
- Ver logs en tiempo real

### Paso 4: Desplegar en Railway

Cuando depliegues en Railway, agrega estas variables de entorno:

```
SENDGRID_API_KEY=SG.tu_api_key
SENDGRID_FROM_EMAIL=tu_email_verificado@gmail.com
SENDGRID_FROM_NAME=Sistema Valparaíso
```

## 📧 Funciones Disponibles

### 1. Enviar Resultados Individual
```python
from src.services.email_service import enviar_resultados_evaluacion

resultado = enviar_resultados_evaluacion(
    correo="alumno@ejemplo.com",
    alumno_nombre="Juan Pérez",
    titulo_evaluacion="Evaluación Matemáticas",
    nota=6.5,
    retroalimentacion="Excelente trabajo..."
)
```

### 2. Enviar Resultados Masivos (NUEVO ⭐)
```python
from src.services.email_service import enviar_resultados_evaluacion_masivo

alumnos = [
    {
        'email': 'alumno1@ejemplo.com',
        'nombre': 'Juan Pérez',
        'titulo_evaluacion': 'Evaluación Matemáticas',
        'nota': 6.5,
        'retroalimentacion': 'Buen trabajo...'
    },
    {
        'email': 'alumno2@ejemplo.com',
        'nombre': 'María González',
        'titulo_evaluacion': 'Evaluación Matemáticas',
        'nota': 7.0,
        'retroalimentacion': 'Excelente...'
    }
]

resultado = enviar_resultados_evaluacion_masivo(alumnos)
print(f"Enviados: {resultado['enviados']}/{resultado['total']}")
```

### 3. Invitaciones (Sin cambios)
```python
from src.services.email_service import (
    enviar_invitacion_asignatura,
    enviar_invitaciones_masivas,
    enviar_bienvenida
)

# Funcionan igual que antes
```

## 🎯 Ventajas de SendGrid vs Resend

| Característica | Resend | SendGrid |
|---------------|--------|----------|
| **Requiere dominio** | ✅ SÍ | ❌ NO |
| **Verificación** | Dominio completo | Solo email |
| **Emails gratis** | 3,000/mes | 100/día (3,000/mes) |
| **Configuración** | Compleja | 5 minutos |
| **Envío masivo** | Sí | Sí |
| **Personalización** | Sí | Sí |

## ❓ Preguntas Frecuentes

### ¿Necesito un dominio?
**No**. SendGrid permite verificar solo un email (Single Sender Verification).

### ¿Cuántos emails puedo enviar?
100 por día en el plan gratuito (permanente).

### ¿Funcionan todas las funciones anteriores?
Sí, todas las funciones que usabas con Resend siguen funcionando igual:
- `enviar_invitacion_asignatura()`
- `enviar_invitaciones_masivas()`
- `enviar_bienvenida()`

Además, se agregó:
- `enviar_resultados_evaluacion()` (nuevo)
- `enviar_resultados_evaluacion_masivo()` (nuevo)

### ¿Qué pasa si no configuro SendGrid?
El servidor seguirá funcionando, pero el envío de emails fallará con un mensaje de error en los logs.

### ¿Los correos llegan a spam?
Al principio puede pasar. SendGrid mejora tu reputación automáticamente con el tiempo. Pide a los destinatarios que marquen como "No es spam".

## 🐛 Troubleshooting

### Error: "SendGrid no está configurado"
```bash
# Verifica que tengas la API key en .env
cat .env | grep SENDGRID_API_KEY

# Si no está, agrégala
echo "SENDGRID_API_KEY=SG.tu_api_key" >> .env
```

### Error: "The from email does not match a verified Sender Identity"
1. Ve a SendGrid → Settings → Sender Authentication
2. Verifica que tu email tenga un ✅ verde
3. Si no, haz click en el link de verificación que te enviaron
4. Asegúrate de que `SENDGRID_FROM_EMAIL` coincida con el email verificado

### Los correos no llegan
1. Revisa spam/correo no deseado
2. Verifica los logs del servidor: `python3 start.py`
3. Ejecuta el test: `python3 test_sendgrid.py`

## 📚 Documentación

- **Guía de configuración**: `CONFIGURAR_SENDGRID.md`
- **Script de prueba**: `test_sendgrid.py`
- **Documentación oficial**: https://docs.sendgrid.com/

## ✅ Checklist de Migración

- [x] Dependencias actualizadas
- [x] Código migrado a SendGrid
- [x] Variables de entorno configuradas
- [ ] **Instalar nuevas dependencias** (`pip install -r requirements.txt`)
- [ ] **Configurar SendGrid** (crear cuenta, API key, verificar email)
- [ ] **Actualizar .env** (agregar variables de SendGrid)
- [ ] **Probar el servicio** (`python3 test_sendgrid.py`)
- [ ] **Desplegar en Railway** (agregar variables de entorno)

---

**¿Necesitas ayuda?** Revisa `CONFIGURAR_SENDGRID.md` o ejecuta `python3 test_sendgrid.py` para verificar tu configuración.
