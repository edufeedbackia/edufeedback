# Backend - Sistema de Gestión Académica

API FastAPI para gestión de usuarios, profesores, alumnos, asignaturas y evaluaciones, con corrección asistida por OpenAI, archivos en Google Drive, indexación en Pinecone y un chatbot por asignatura vía n8n.

## Inicio rápido

### Requisitos
- Python 3.11 (ver `runtime.txt`)
- PostgreSQL

### Instalación

```bash
pip3 install -r requirements.txt
```

Luego crea `backend/.env` con las variables de la sección [Variables de entorno](#variables-de-entorno).

### Ejecución

```bash
python3 main.py
```

El servidor corre en modo reload en el puerto 8000. `HOST` y `PORT` se leen del entorno, no del `.env`:

```bash
PORT=9000 python3 main.py
```

### URLs
- **API**: http://localhost:8000
- **Swagger**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health check**: http://localhost:8000/health

## Estructura

```
backend/
├── src/
│   ├── config/          # Conexión a la base de datos y settings
│   ├── models/          # Esquemas Pydantic
│   ├── routes/          # Endpoints de la API
│   ├── services/        # Email, evaluaciones, invitaciones, Drive, OpenAI y Pinecone
│   ├── templates/       # Plantillas HTML de los correos
│   ├── utils/           # JWT y hash de contraseñas
│   ├── main.py          # Aplicación FastAPI
│   └── re_evaluar.py    # Vuelve a corregir evaluaciones ya rendidas
├── migrations/          # Migraciones SQL
├── create_admin.py      # Crea el usuario administrador
├── regenerar_refresh_token.py  # Renueva el refresh token de Google Drive
├── main.py              # Punto de entrada
├── railway.json         # Configuración de despliegue en Railway
└── requirements.txt
```

## Variables de entorno

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL |
| `SECRET_KEY` | Firma de los JWT. Definirla siempre en producción |
| `FRONTEND_URL` | Origen permitido por CORS (default: `http://localhost:3000`) |
| `OPENAI_API_KEY` | Corrección de evaluaciones y embeddings |
| `GOOGLE_OAUTH_CLIENT_ID` | Google Drive |
| `GOOGLE_OAUTH_CLIENT_SECRET` | Google Drive |
| `GOOGLE_OAUTH_REFRESH_TOKEN` | Google Drive |
| `GOOGLE_DRIVE_ROOT_FOLDER_ID` | Carpeta raíz de Drive |
| `PINECONE_API_KEY` | Índice vectorial |
| `PINECONE_INDEX_NAME` | Nombre del índice (default: `demo`) |
| `N8N_WEBHOOK_URL` | Webhook del chatbot |
| `N8N_EMAIL_WEBHOOK_URL` | Webhook que envía los correos |

Los correos se envían a través de n8n. SendGrid, Resend y Gmail ya no se usan, por lo que `CONFIGURAR_SENDGRID.md` y las variables `SENDGRID_*` de `.env.example` quedaron obsoletas.

### Error `invalid_grant` en Google Drive

El refresh token venció o fue revocado. Para generar uno nuevo:

```bash
python3 regenerar_refresh_token.py
```

Abre el navegador, pide iniciar sesión con la cuenta dueña de la carpeta de Drive e imprime el nuevo valor de `GOOGLE_OAUTH_REFRESH_TOKEN`.

## Autenticación

`POST /auth/login` devuelve un JWT (HS256, válido por 24 horas) que se envía en cada request:

```
Authorization: Bearer <token>
```

Las rutas de `/admin` exigen además el rol `admin`. En Swagger, los endpoints que requieren token aparecen con un candado.

## Endpoints

El detalle completo está en `/docs`.

| Prefijo | Contenido |
|---|---|
| `/auth` | Login, registro con token de invitación y recuperación de contraseña |
| `/usuarios` | Gestión de usuarios |
| `/profesores` | Gestión de profesores y sus asignaturas |
| `/alumnos` | Gestión de alumnos, notas, evaluaciones pendientes y reportes disponibles |
| `/asignaturas` | Gestión de asignaturas, profesores asignados y matrícula |
| `/evaluaciones` | Gestión, visibilidad, envío de respuestas, notas y reportes |
| `/invitaciones` | Envío, reenvío, cancelación y validación de invitaciones |
| `/archivos` | Subida, descarga y eliminación de archivos en Drive |
| `/n8n` | Proxy del chatbot |
| `/admin` | Panel de administración |

## Base de datos

PostgreSQL, con estas tablas:
- `usuario`: autenticación y roles
- `profesor`, `alumno`: datos de cada persona
- `asignatura`: catálogo de asignaturas
- `profesor_asignatura`, `alumno_asignatura`: asignación y matrícula
- `evaluacion`, `alumno_evaluacion`: evaluaciones, respuestas y notas
- `reporte_visualizaciones`: reportes vistos por los alumnos
- `invitaciones_pendientes`: invitaciones a asignaturas
- `password_reset_tokens`: recuperación de contraseña
- `archivo_contenido`: archivos de las asignaturas

`schema.sql` está vacío y `migrations/` solo contiene cambios incrementales, así que el repositorio no permite recrear la base desde cero. Para eso se necesita un respaldo de una base existente.
