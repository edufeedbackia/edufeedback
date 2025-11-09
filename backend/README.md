# Backend - Sistema de Gestión Académica

API RESTful construida con FastAPI para gestionar usuarios, profesores, alumnos, asignaturas y evaluaciones.

## Estructura del proyecto

```
backend/
├── src/
│   ├── config/
│   │   └── database.py      # Configuración de conexión a SQLite
│   ├── models/
│   │   └── schemas.py       # Modelos Pydantic
│   ├── routes/
│   │   ├── usuarios.py      # Endpoints de usuarios
│   │   ├── profesores.py    # Endpoints de profesores
│   │   ├── alumnos.py       # Endpoints de alumnos
│   │   ├── asignaturas.py   # Endpoints de asignaturas
│   │   └── evaluaciones.py  # Endpoints de evaluaciones
│   └── main.py              # Aplicación principal
├── database.db              # Base de datos SQLite
└── requirements.txt         # Dependencias
```

## Instalación

1. Crear un entorno virtual:
```bash
python -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate
```

2. Instalar dependencias:
```bash
pip install -r requirements.txt
```

## Ejecutar la aplicación

```bash
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

La API estará disponible en:
- **Documentación interactiva (Swagger)**: http://localhost:8000/docs
- **Documentación alternativa (ReDoc)**: http://localhost:8000/redoc
- **API**: http://localhost:8000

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

## Base de datos

La aplicación utiliza SQLite3 con las siguientes tablas:
- `usuario` - Autenticación y roles
- `profesor` - Información de profesores
- `alumno` - Información de alumnos
- `asignatura` - Catálogo de asignaturas
- `evaluacion` - Evaluaciones por asignatura
- `profesor_asignatura` - Relación N-M profesores-asignaturas
- `alumno_asignatura` - Relación N-M alumnos-asignaturas (matrícula)
- `alumno_evaluacion` - Notas de alumnos en evaluaciones
