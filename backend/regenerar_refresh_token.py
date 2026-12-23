"""
Regenera GOOGLE_OAUTH_REFRESH_TOKEN cuando Drive falla con 'invalid_grant'.
Uso: python3 regenerar_refresh_token.py
Abre el navegador, pide login con la cuenta de Google dueña de la carpeta de Drive,
e imprime el nuevo refresh token para pegar en .env (local) y en Railway.
"""
from google_auth_oauthlib.flow import InstalledAppFlow
from src.config import settings

flow = InstalledAppFlow.from_client_config(
    {
        "installed": {
            "client_id": settings.GOOGLE_OAUTH_CLIENT_ID,
            "client_secret": settings.GOOGLE_OAUTH_CLIENT_SECRET,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
        }
    },
    scopes=["https://www.googleapis.com/auth/drive"],
)

creds = flow.run_local_server(port=0, access_type="offline", prompt="consent")
print("\nGOOGLE_OAUTH_REFRESH_TOKEN=" + creds.refresh_token)
