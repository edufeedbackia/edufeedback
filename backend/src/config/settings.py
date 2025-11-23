"""
Configuración de variables de entorno y settings de la aplicación.
"""
import os
from dotenv import load_dotenv

# Cargar variables de entorno desde .env
load_dotenv()

# OpenAI Configuration
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")

# Database Configuration
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./database.db")

# Server Configuration
HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8000"))

# Resend Email Configuration
RESEND_API_KEY = os.getenv("RESEND_API_KEY")
FROM_EMAIL = os.getenv("FROM_EMAIL", "onboarding@resend.dev")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

# N8N Configuration (deprecado)
N8N_WEBHOOK_URL = os.getenv("N8N_WEBHOOK_URL", "")

# Validar que las variables críticas estén configuradas
def validate_settings():
    """Valida que las variables de entorno críticas estén configuradas."""
    if not OPENAI_API_KEY:
        raise ValueError(
            "OPENAI_API_KEY no está configurada. "
            "Por favor, copia .env.example a .env y configura tu API key."
        )

# Ejecutar validación al importar (solo en producción, comentar en desarrollo si es necesario)
# validate_settings()
