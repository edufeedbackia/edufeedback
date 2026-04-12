from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes import usuarios, profesores, alumnos, asignaturas, evaluaciones, auth, n8n_proxy, invitaciones, archivos
from .config import settings  # Importar para cargar variables de entorno

app = FastAPI(
    title="Sistema de Gestión Académica",
    description="API para gestión de usuarios, profesores, alumnos, asignaturas y evaluaciones",
    version="1.0.0"
)

# Configuración CORS — orígenes permitidos desde variable de entorno
allowed_origins = [settings.FRONTEND_URL] if settings.FRONTEND_URL else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluir routers
app.include_router(auth.router)
app.include_router(usuarios.router)
app.include_router(profesores.router)
app.include_router(alumnos.router)
app.include_router(asignaturas.router)
app.include_router(evaluaciones.router)
app.include_router(n8n_proxy.router)
app.include_router(invitaciones.router)
app.include_router(archivos.router)

@app.get("/")
def root():
    """Endpoint raíz."""
    return {
        "message": "API Sistema de Gestión Académica",
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc"
    }

@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "ok"}
