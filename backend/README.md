# Backend - Sistema de Gestión Académica

API FastAPI para gestión de usuarios, profesores, alumnos, asignaturas y evaluaciones.

## 🚀 Inicio Rápido

### Requisitos Previos
- Python 3.8 o superior
- PostgreSQL (puerto 5433)
- pip (gestor de paquetes de Python)

### Instalación

1. **Instalar dependencias**:
```bash
pip3 install -r requirements.txt
```

2. **Configurar variables de entorno**:
   - Asegúrate de que el archivo `.env` existe en la raíz del backend
   - Verifica que la configuración de base de datos sea correcta

### Ejecución

#### Opción 1: Script mejorado (Recomendado)
```bash
python3 start.py
```

Este script:
- ✅ Detecta automáticamente si el puerto está en uso
- ✅ Encuentra un puerto alternativo si es necesario
- ✅ Muestra información útil de inicio
- ✅ Activa modo reload para desarrollo

#### Opción 2: Script tradicional
```bash
python3 main.py
```

#### Opción 3: Especificar puerto personalizado
```bash
PORT=9000 python3 start.py
```

### Problemas Comunes

#### ❌ Error: "Address already in use"
**Solución**: Usa `python3 start.py` que encontrará un puerto disponible automáticamente.

O mata el proceso que está usando el puerto:
```bash
# Ver qué proceso usa el puerto 8000
lsof -i :8000

# Matar el proceso (reemplaza PID con el número del proceso)
kill -9 PID
```

#### ❌ Error: "command not found: python"
**Solución**: En macOS usa `python3` en lugar de `python`:
```bash
python3 start.py
```

#### ❌ Error de conexión a base de datos
**Solución**:
1. Asegúrate de que PostgreSQL esté corriendo
2. Verifica que el puerto en `.env` coincida con tu instalación (5433 o 5432)
3. Comprueba que la base de datos `valparaiso_db` existe

### URLs Útiles

Una vez iniciado el servidor:
- **API Base**: http://localhost:8000
- **Documentación Interactiva (Swagger)**: http://localhost:8000/docs
- **Documentación Alternativa (ReDoc)**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/health

## 📁 Estructura del Proyecto

```
backend/
├── src/
│   ├── config/          # Configuración (DB, settings)
│   ├── models/          # Modelos y esquemas Pydantic
│   ├── routes/          # Endpoints de la API
│   ├── services/        # Lógica de negocio
│   └── main.py          # Aplicación FastAPI principal
├── migrations/          # Scripts de migración
├── main.py              # Script de inicio tradicional
├── start.py             # Script de inicio mejorado
├── requirements.txt     # Dependencias
└── .env                 # Variables de entorno
```

## Endpoints principales

### Usuarios
- `POST /usuarios/` - Crear usuario
- `GET /usuarios/` - Listar usuarios
- `GET /usuarios/{id}` - Obtener usuario
- `DELETE /usuarios/{id}` - Eliminar usuario

### Profesores
- `POST /profesores/` - Crear profesor
- `GET /profesores/` - Listar profesores
- `GET /profesores/{id}` - Obtener profesor
- `PUT /profesores/{id}` - Actualizar profesor
- `DELETE /profesores/{id}` - Eliminar profesor
- `GET /profesores/{id}/asignaturas` - Asignaturas del profesor

### Alumnos
- `POST /alumnos/` - Crear alumno
- `GET /alumnos/` - Listar alumnos
- `GET /alumnos/{id}` - Obtener alumno
- `PUT /alumnos/{id}` - Actualizar alumno
- `DELETE /alumnos/{id}` - Eliminar alumno
- `GET /alumnos/{id}/asignaturas` - Asignaturas del alumno
- `GET /alumnos/{id}/notas` - Notas del alumno

### Asignaturas
- `POST /asignaturas/` - Crear asignatura
- `GET /asignaturas/` - Listar asignaturas
- `GET /asignaturas/{id}` - Obtener asignatura
- `PUT /asignaturas/{id}` - Actualizar asignatura
- `DELETE /asignaturas/{id}` - Eliminar asignatura
- `POST /asignaturas/{id}/profesores` - Asignar profesor
- `POST /asignaturas/{id}/alumnos` - Matricular alumno
- `GET /asignaturas/{id}/alumnos` - Listar alumnos
- `GET /asignaturas/{id}/profesores` - Listar profesores

### Evaluaciones
- `POST /evaluaciones/` - Crear evaluación
- `GET /evaluaciones/` - Listar evaluaciones
- `GET /evaluaciones/{id}` - Obtener evaluación
- `PUT /evaluaciones/{id}` - Actualizar evaluación
- `DELETE /evaluaciones/{id}` - Eliminar evaluación
- `POST /evaluaciones/{id}/notas` - Registrar nota
- `PUT /evaluaciones/{id}/notas/{alumno_id}` - Actualizar nota
- `GET /evaluaciones/{id}/notas` - Listar notas

## 🔧 Desarrollo

### Modo Reload
Ambos scripts (`start.py` y `main.py`) ejecutan el servidor en modo reload, lo que significa que los cambios en el código se aplicarán automáticamente sin necesidad de reiniciar el servidor.

### Variables de Entorno

Principales variables en `.env`:
- `DATABASE_URL`: Conexión a PostgreSQL
- `OPENAI_API_KEY`: API key de OpenAI
- `RESEND_API_KEY`: API key para envío de emails
- `HOST`: Host del servidor (default: 0.0.0.0)
- `PORT`: Puerto del servidor (default: 8000)
- `FRONTEND_URL`: URL del frontend para CORS

## 📚 Documentación de la API

FastAPI genera documentación automática:
- Visita `/docs` para una interfaz interactiva (Swagger UI)
- Visita `/redoc` para documentación alternativa

## 🔐 Autenticación

La API utiliza autenticación basada en sesión. Ver endpoints en `/auth`.

## Base de datos

La aplicación utiliza PostgreSQL con las siguientes tablas:
- `usuario` - Autenticación y roles
- `profesor` - Información de profesores
- `alumno` - Información de alumnos
- `asignatura` - Catálogo de asignaturas
- `evaluacion` - Evaluaciones por asignatura
- `profesor_asignatura` - Relación N-M profesores-asignaturas
- `alumno_asignatura` - Relación N-M alumnos-asignaturas (matrícula)
- `alumno_evaluacion` - Notas de alumnos en evaluaciones

## 📝 Notas Adicionales

- Para producción, modifica la configuración de CORS en `src/main.py`
- Los logs del servidor se muestran en la consola
- El modo reload puede consumir más recursos en proyectos grandes
