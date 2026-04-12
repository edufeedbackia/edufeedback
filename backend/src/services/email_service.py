"""
Servicio para envío de correos electrónicos usando Gmail API.
"""
import base64
import logging
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import List, Dict
from pathlib import Path
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from ..config import settings

logger = logging.getLogger(__name__)


def _get_gmail_service():
    creds = Credentials(
        token=None,
        refresh_token=settings.GOOGLE_OAUTH_REFRESH_TOKEN,
        client_id=settings.GOOGLE_OAUTH_CLIENT_ID,
        client_secret=settings.GOOGLE_OAUTH_CLIENT_SECRET,
        token_uri="https://oauth2.googleapis.com/token",
        scopes=["https://www.googleapis.com/auth/gmail.send"]
    )
    return build("gmail", "v1", credentials=creds)


def cargar_template(nombre_template: str, variables: dict) -> str:
    template_path = Path(__file__).parent.parent / "templates" / "emails" / f"{nombre_template}.html"

    try:
        with open(template_path, 'r', encoding='utf-8') as f:
            html = f.read()
        for key, value in variables.items():
            html = html.replace(f"{{{{{key}}}}}", str(value))
        return html
    except FileNotFoundError:
        logger.error(f"Template no encontrado: {template_path}")
        raise
    except Exception as e:
        logger.error(f"Error al cargar template: {e}")
        raise


def _enviar_email(
    destinatario: str,
    asunto: str,
    html_content: str,
) -> dict:
    if not settings.GOOGLE_OAUTH_CLIENT_ID or not settings.GOOGLE_OAUTH_REFRESH_TOKEN:
        logger.error("Gmail API no está configurado")
        return {"success": False, "error": "Gmail API no está configurado"}

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = asunto
        msg["From"] = f"{settings.EMAIL_FROM_NAME} <{settings.GMAIL_FROM}>"
        msg["To"] = destinatario
        msg.attach(MIMEText(html_content, "html", "utf-8"))

        raw = base64.urlsafe_b64encode(msg.as_bytes()).decode()
        service = _get_gmail_service()
        result = service.users().messages().send(userId="me", body={"raw": raw}).execute()

        logger.info(f"✓ Email enviado a {destinatario} - ID: {result.get('id')}")
        return {"success": True, "email_id": result.get("id")}

    except Exception as e:
        logger.error(f"✗ Error al enviar email a {destinatario}: {str(e)}")
        return {"success": False, "error": str(e)}


def enviar_invitacion_asignatura(
    correo: str,
    token: str,
    asignatura_nombre: str,
    profesor_nombre: str
) -> dict:
    try:
        registro_url = f"{settings.FRONTEND_URL}/registro?token={token}"
        html = cargar_template("invitacion_asignatura", {
            "profesor_nombre": profesor_nombre,
            "asignatura_nombre": asignatura_nombre,
            "alumno_email": correo,
            "registro_url": registro_url
        })
        resultado = _enviar_email(
            destinatario=correo,
            asunto=f"Invitación a {asignatura_nombre} - Universidad de Valparaíso",
            html_content=html
        )
        if resultado['success']:
            return {"success": True, "correo": correo, "email_id": resultado.get('email_id'), "mensaje": "Invitación enviada exitosamente"}
        else:
            return {"success": False, "correo": correo, "error": resultado.get('error'), "mensaje": "Error al enviar invitación"}
    except Exception as e:
        logger.error(f"Error al enviar invitación a {correo}: {str(e)}")
        return {"success": False, "correo": correo, "error": str(e), "mensaje": "Error al enviar invitación"}


def enviar_bienvenida(
    correo: str,
    alumno_nombre: str,
    asignatura_nombre: str
) -> dict:
    try:
        html = cargar_template("bienvenida", {
            "alumno_nombre": alumno_nombre,
            "alumno_email": correo,
            "asignatura_nombre": asignatura_nombre,
            "plataforma_url": settings.FRONTEND_URL
        })
        resultado = _enviar_email(
            destinatario=correo,
            asunto="¡Bienvenido a la Plataforma! - Universidad de Valparaíso",
            html_content=html
        )
        if resultado['success']:
            return {"success": True, "correo": correo, "email_id": resultado.get('email_id'), "mensaje": "Correo de bienvenida enviado"}
        else:
            return {"success": False, "correo": correo, "error": resultado.get('error'), "mensaje": "Error al enviar bienvenida"}
    except Exception as e:
        logger.error(f"Error al enviar bienvenida a {correo}: {str(e)}")
        return {"success": False, "correo": correo, "error": str(e), "mensaje": "Error al enviar bienvenida"}


def enviar_invitaciones_masivas(
    invitaciones: List[dict],
    asignatura_nombre: str,
    profesor_nombre: str
) -> dict:
    exitosos = []
    fallidos = []
    logger.info(f"📧 Iniciando envío masivo de {len(invitaciones)} invitaciones para {asignatura_nombre}")

    for inv in invitaciones:
        resultado = enviar_invitacion_asignatura(
            correo=inv['correo'],
            token=inv['token'],
            asignatura_nombre=asignatura_nombre,
            profesor_nombre=profesor_nombre
        )
        if resultado['success']:
            exitosos.append(inv['correo'])
        else:
            fallidos.append({'correo': inv['correo'], 'error': resultado.get('error')})

    logger.info(f"✓ Envío masivo completado: {len(exitosos)} exitosos, {len(fallidos)} fallidos")
    return {"success": True, "total": len(invitaciones), "exitosos": len(exitosos), "fallidos": len(fallidos), "detalles_exitosos": exitosos, "detalles_fallidos": fallidos}


def enviar_resultados_evaluacion(
    correo: str,
    alumno_nombre: str,
    titulo_evaluacion: str,
    nota: float,
    retroalimentacion: str
) -> dict:
    try:
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f4f4f4; margin: 0; padding: 0; }}
                .container {{ max-width: 600px; margin: 20px auto; background-color: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }}
                .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px 20px; text-align: center; }}
                .content {{ padding: 30px 20px; }}
                .nota-container {{ text-align: center; padding: 30px; background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); border-radius: 8px; margin: 20px 0; }}
                .nota {{ font-size: 72px; font-weight: bold; color: #667eea; margin: 0; }}
                .retroalimentacion {{ background-color: #f0f7ff; border-radius: 8px; padding: 20px; margin: 20px 0; }}
                .footer {{ background-color: #f4f4f4; text-align: center; padding: 20px; font-size: 12px; color: #666; }}
                .button {{ display: inline-block; padding: 12px 24px; background-color: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header"><h1>Resultados de Evaluación</h1></div>
                <div class="content">
                    <p>Hola <strong>{alumno_nombre}</strong>,</p>
                    <p><strong>Evaluación:</strong> {titulo_evaluacion}</p>
                    <div class="nota-container">
                        <p style="font-size:14px;color:#666;text-transform:uppercase;">Tu Nota Final</p>
                        <p class="nota">{nota}</p>
                    </div>
                    <div class="retroalimentacion">
                        <h3 style="color:#667eea;">Retroalimentación</h3>
                        <p>{retroalimentacion}</p>
                    </div>
                    <center><a href="{settings.FRONTEND_URL}" class="button">Ir a la Plataforma</a></center>
                </div>
                <div class="footer"><p><strong>Sistema Educativo - Universidad de Valparaíso</strong></p></div>
            </div>
        </body>
        </html>
        """
        resultado = _enviar_email(
            destinatario=correo,
            asunto=f"Resultados: {titulo_evaluacion}",
            html_content=html_content
        )
        if resultado['success']:
            return {"success": True, "correo": correo, "email_id": resultado.get('email_id'), "mensaje": "Resultados enviados exitosamente"}
        else:
            return {"success": False, "correo": correo, "error": resultado.get('error'), "mensaje": "Error al enviar resultados"}
    except Exception as e:
        logger.error(f"Excepción al enviar resultados a {correo}: {str(e)}")
        return {"success": False, "correo": correo, "error": str(e), "mensaje": "Error al enviar resultados"}


def enviar_resultados_evaluacion_masivo(alumnos: List[Dict]) -> Dict:
    enviados = 0
    fallidos = 0
    errores = []
    logger.info(f"📧 Iniciando envío masivo de resultados a {len(alumnos)} alumnos")

    for alumno in alumnos:
        resultado = enviar_resultados_evaluacion(
            correo=alumno['email'],
            alumno_nombre=alumno['nombre'],
            titulo_evaluacion=alumno['titulo_evaluacion'],
            nota=alumno['nota'],
            retroalimentacion=alumno['retroalimentacion']
        )
        if resultado['success']:
            enviados += 1
        else:
            fallidos += 1
            errores.append({'alumno': alumno['nombre'], 'email': alumno['email'], 'error': resultado.get('error', 'Error desconocido')})

    logger.info(f"✓ Envío masivo completado: {enviados} exitosos, {fallidos} fallidos")
    return {'total': len(alumnos), 'enviados': enviados, 'fallidos': fallidos, 'errores': errores}
