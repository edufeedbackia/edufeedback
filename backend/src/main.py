from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes import usuarios, profesores, alumnos, asignaturas, evaluaciones, auth, n8n_proxy, invitaciones, archivos
from .config import settings  # Importar para cargar variables de entorno

app = FastAPI(
    title="Sistema de Gestión Académica",
    description="API para gestión de usuarios, profesores, alumnos, asignaturas y evaluaciones",
    version="1.0.0"
)

# Configuración CORS
# DESARROLLO LOCAL: permite todos los orígenes (*)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Para desarrollo local
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# PRODUCCIÓN: Descomenta y usa esto en producción
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[
#         "https://tu-proyecto.vercel.app",  # Tu dominio de Vercel
#         "https://tu-dominio-personalizado.com"  # Si tienes dominio propio
#     ],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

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
