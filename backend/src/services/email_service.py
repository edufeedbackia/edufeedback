"""
Servicio para envío de correos electrónicos usando Resend.
"""
from typing import List
import logging
import resend
from pathlib import Path
from ..config import settings

logger = logging.getLogger(__name__)

# Configurar Resend
resend.api_key = settings.RESEND_API_KEY


def cargar_template(nombre_template: str, variables: dict) -> str:
    """
    Carga un template HTML y reemplaza las variables.

    Args:
        nombre_template: Nombre del archivo template (sin extensión)
        variables: Dict con las variables a reemplazar

    Returns:
        HTML con variables reemplazadas
    """
    template_path = Path(__file__).parent.parent / "templates" / "emails" / f"{nombre_template}.html"

    try:
        with open(template_path, 'r', encoding='utf-8') as f:
            html = f.read()

        # Reemplazar variables usando formato {{variable}}
        for key, value in variables.items():
            html = html.replace(f"{{{{{key}}}}}", str(value))

        return html
    except FileNotFoundError:
        logger.error(f"Template no encontrado: {template_path}")
        raise
    except Exception as e:
        logger.error(f"Error al cargar template: {e}")
        raise


def enviar_invitacion_asignatura(
    correo: str,
    token: str,
    asignatura_nombre: str,
    profesor_nombre: str
) -> dict:
    """
    Envía invitación a un alumno para unirse a una asignatura.

    Args:
        correo: Correo electrónico del alumno
        token: Token único de invitación
        asignatura_nombre: Nombre de la asignatura
        profesor_nombre: Nombre del profesor

    Returns:
        Dict con resultado del envío
    """
    try:
        # URL de registro con token
        registro_url = f"{settings.FRONTEND_URL}/registro?token={token}"

        # Cargar y preparar template
        html = cargar_template("invitacion_asignatura", {
            "profesor_nombre": profesor_nombre,
            "asignatura_nombre": asignatura_nombre,
            "alumno_email": correo,
            "registro_url": registro_url
        })

        # Enviar correo con Resend
        params = {
            "from": settings.FROM_EMAIL,
            "to": [correo],
            "subject": f"Invitación a {asignatura_nombre} - Universidad de Valparaíso",
            "html": html
        }

        response = resend.Emails.send(params)

        logger.info(f"Correo enviado exitosamente a {correo}. ID: {response.get('id')}")

        return {
            "success": True,
            "correo": correo,
            "email_id": response.get('id'),
            "mensaje": "Invitación enviada exitosamente"
        }

    except Exception as e:
        logger.error(f"Error al enviar correo a {correo}: {str(e)}")
        return {
            "success": False,
            "correo": correo,
            "error": str(e),
            "mensaje": "Error al enviar invitación"
        }


def enviar_bienvenida(
    correo: str,
    alumno_nombre: str,
    asignatura_nombre: str
) -> dict:
    """
    Envía correo de bienvenida a un alumno recién registrado.

    Args:
        correo: Correo electrónico del alumno
        alumno_nombre: Nombre del alumno
        asignatura_nombre: Nombre de la asignatura

    Returns:
        Dict con resultado del envío
    """
    try:
        # Cargar y preparar template
        html = cargar_template("bienvenida", {
            "alumno_nombre": alumno_nombre,
            "alumno_email": correo,
            "asignatura_nombre": asignatura_nombre,
            "plataforma_url": settings.FRONTEND_URL
        })

        # Enviar correo con Resend
        params = {
            "from": settings.FROM_EMAIL,
            "to": [correo],
            "subject": "¡Bienvenido a la Plataforma! - Universidad de Valparaíso",
            "html": html
        }

        response = resend.Emails.send(params)

        logger.info(f"Correo de bienvenida enviado a {correo}. ID: {response.get('id')}")

        return {
            "success": True,
            "correo": correo,
            "email_id": response.get('id'),
            "mensaje": "Correo de bienvenida enviado"
        }

    except Exception as e:
        logger.error(f"Error al enviar bienvenida a {correo}: {str(e)}")
        return {
            "success": False,
            "correo": correo,
            "error": str(e),
            "mensaje": "Error al enviar bienvenida"
        }


def enviar_invitaciones_masivas(
    invitaciones: List[dict],
    asignatura_nombre: str,
    profesor_nombre: str
) -> dict:
    """
    Envía invitaciones a múltiples alumnos.

    Args:
        invitaciones: Lista de dicts con {correo, token}
        asignatura_nombre: Nombre de la asignatura
        profesor_nombre: Nombre del profesor

    Returns:
        Dict con resumen de envíos
    """
    exitosos = []
    fallidos = []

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
            fallidos.append({
                'correo': inv['correo'],
                'error': resultado.get('error')
            })

    return {
        "success": True,
        "total": len(invitaciones),
        "exitosos": len(exitosos),
        "fallidos": len(fallidos),
        "detalles_exitosos": exitosos,
        "detalles_fallidos": fallidos
    }
