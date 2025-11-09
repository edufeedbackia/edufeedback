"""
Servicio para envío de correos electrónicos.
Preparado para integración futura con n8n o servicios de email.
"""
from typing import List
import logging

logger = logging.getLogger(__name__)

def enviar_invitacion_asignatura(
    correos: List[str],
    asignatura_nombre: str,
    profesor_nombre: str
) -> dict:
    """
    Envía invitación a alumnos para unirse a una asignatura.

    Args:
        correos: Lista de correos electrónicos
        asignatura_nombre: Nombre de la asignatura
        profesor_nombre: Nombre del profesor

    Returns:
        Dict con resultado del envío
    """
    # TODO: Implementar integración con n8n o servicio de email
    # Por ahora solo registramos en logs

    logger.info(f"Enviando invitación a {len(correos)} alumnos para {asignatura_nombre}")
    logger.info(f"Correos: {', '.join(correos)}")

    # Simulación de envío exitoso
    # Aquí es donde se integrará con n8n mediante webhook

    return {
        "success": True,
        "enviados": len(correos),
        "correos": correos,
        "mensaje": "Invitaciones programadas para envío"
    }

def preparar_datos_webhook_n8n(
    correos: List[str],
    asignatura_nombre: str,
    asignatura_id: int,
    profesor_nombre: str,
    profesor_email: str
) -> dict:
    """
    Prepara los datos para enviar a n8n mediante webhook.

    Returns:
        Dict con los datos formateados para n8n
    """
    return {
        "event": "invitacion_asignatura",
        "asignatura": {
            "id": asignatura_id,
            "nombre": asignatura_nombre
        },
        "profesor": {
            "nombre": profesor_nombre,
            "email": profesor_email
        },
        "destinatarios": correos,
        "plantilla": "invitacion_asignatura",
        "datos_email": {
            "asignatura": asignatura_nombre,
            "profesor": profesor_nombre,
            "url_plataforma": "http://localhost:3000"  # TODO: Mover a config
        }
    }
