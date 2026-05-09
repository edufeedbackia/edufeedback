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

# Google OAuth / Gmail API Configuration
GOOGLE_OAUTH_CLIENT_ID = os.getenv("GOOGLE_OAUTH_CLIENT_ID")
GOOGLE_OAUTH_CLIENT_SECRET = os.getenv("GOOGLE_OAUTH_CLIENT_SECRET")
GOOGLE_OAUTH_REFRESH_TOKEN = os.getenv("GOOGLE_OAUTH_REFRESH_TOKEN")
GMAIL_FROM = os.getenv("GMAIL_FROM", "")
EMAIL_FROM_NAME = os.getenv("EMAIL_FROM_NAME", "Sistema Valparaíso")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

# Google Drive Configuration
GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON = os.getenv("GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON")
GOOGLE_DRIVE_ROOT_FOLDER_ID = os.getenv("GOOGLE_DRIVE_ROOT_FOLDER_ID")
GOOGLE_OAUTH_CLIENT_ID = os.getenv("GOOGLE_OAUTH_CLIENT_ID")
GOOGLE_OAUTH_CLIENT_SECRET = os.getenv("GOOGLE_OAUTH_CLIENT_SECRET")
GOOGLE_OAUTH_REFRESH_TOKEN = os.getenv("GOOGLE_OAUTH_REFRESH_TOKEN")

# n8n Configuration
N8N_WEBHOOK_URL = os.getenv("N8N_WEBHOOK_URL")
N8N_EMAIL_WEBHOOK_URL = os.getenv("N8N_EMAIL_WEBHOOK_URL", "https://monocorp.app.n8n.cloud/webhook/enviar-email")

# JWT Configuration
SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 24

# Validar que las variables críticas estén configuradas
def validate_settings():
    """Valida que las variables de entorno críticas estén configuradas."""
    if not OPENAI_API_KEY:
        raise ValueError(
            "OPENAI_API_KEY no está configurada. "
            "Por favor, copia .env.example a .env y configura tu API key."
        )

    if not GOOGLE_OAUTH_CLIENT_ID or not GOOGLE_OAUTH_REFRESH_TOKEN:
        raise ValueError(
            "GOOGLE_OAUTH_CLIENT_ID y GOOGLE_OAUTH_REFRESH_TOKEN no están configuradas."
        )

# Ejecutar validación al importar (solo en producción, comentar en desarrollo si es necesario)
# validate_settings()
