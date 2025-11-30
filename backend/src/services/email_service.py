"""
Servicio para envío de correos electrónicos usando SendGrid.
Permite envío individual y masivo de emails con personalización.
"""
from typing import List, Dict
import logging
from sendgrid import SendGridAPIClient
from sendgrid.helpers.mail import Mail, Email, To, Content
from pathlib import Path
from ..config import settings

logger = logging.getLogger(__name__)

# Inicializar cliente de SendGrid
sg_client = SendGridAPIClient(settings.SENDGRID_API_KEY) if settings.SENDGRID_API_KEY else None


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


def _enviar_email(
    destinatario: str,
    asunto: str,
    html_content: str,
    from_email: str = None,
    from_name: str = None
) -> dict:
    """
    Función interna para enviar un email usando SendGrid.

    Args:
        destinatario: Email del destinatario
        asunto: Asunto del correo
        html_content: Contenido HTML del correo
        from_email: Email del remitente (opcional, usa el configurado por defecto)
        from_name: Nombre del remitente (opcional)

    Returns:
        dict con {success: bool, email_id: str, error: str}
    """
    if not sg_client:
        logger.error("SendGrid no está configurado. Falta SENDGRID_API_KEY")
        return {
            "success": False,
            "error": "SendGrid no está configurado"
        }

    try:
        # Configurar remitente
        from_email_obj = Email(
            email=from_email or settings.SENDGRID_FROM_EMAIL,
            name=from_name or settings.SENDGRID_FROM_NAME
        )

        # Configurar destinatario
        to_email_obj = To(destinatario)

        # Crear mensaje
        message = Mail(
            from_email=from_email_obj,
            to_emails=to_email_obj,
            subject=asunto,
            html_content=html_content
        )

        # Enviar
        response = sg_client.send(message)

        # SendGrid retorna el ID del mensaje en el header X-Message-Id
        message_id = response.headers.get('X-Message-Id', '')

        logger.info(f"✓ Email enviado a {destinatario} - Status: {response.status_code} - ID: {message_id}")

        return {
            "success": True,
            "status_code": response.status_code,
            "email_id": message_id
        }

    except Exception as e:
        logger.error(f"✗ Error al enviar email a {destinatario}: {str(e)}")
        return {
            "success": False,
            "error": str(e)
        }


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

        # Enviar correo con SendGrid
        resultado = _enviar_email(
            destinatario=correo,
            asunto=f"Invitación a {asignatura_nombre} - Universidad de Valparaíso",
            html_content=html
        )

        if resultado['success']:
            return {
                "success": True,
                "correo": correo,
                "email_id": resultado.get('email_id'),
                "mensaje": "Invitación enviada exitosamente"
            }
        else:
            return {
                "success": False,
                "correo": correo,
                "error": resultado.get('error'),
                "mensaje": "Error al enviar invitación"
            }

    except Exception as e:
        logger.error(f"Error al enviar invitación a {correo}: {str(e)}")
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

        # Enviar correo con SendGrid
        resultado = _enviar_email(
            destinatario=correo,
            asunto="¡Bienvenido a la Plataforma! - Universidad de Valparaíso",
            html_content=html
        )

        if resultado['success']:
            return {
                "success": True,
                "correo": correo,
                "email_id": resultado.get('email_id'),
                "mensaje": "Correo de bienvenida enviado"
            }
        else:
            return {
                "success": False,
                "correo": correo,
                "error": resultado.get('error'),
                "mensaje": "Error al enviar bienvenida"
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
            fallidos.append({
                'correo': inv['correo'],
                'error': resultado.get('error')
            })

    logger.info(f"✓ Envío masivo completado: {len(exitosos)} exitosos, {len(fallidos)} fallidos")

    return {
        "success": True,
        "total": len(invitaciones),
        "exitosos": len(exitosos),
        "fallidos": len(fallidos),
        "detalles_exitosos": exitosos,
        "detalles_fallidos": fallidos
    }


def enviar_resultados_evaluacion(
    correo: str,
    alumno_nombre: str,
    titulo_evaluacion: str,
    nota: float,
    retroalimentacion: str
) -> dict:
    """
    Envía los resultados de una evaluación a un alumno.

    Args:
        correo: Email del alumno
        alumno_nombre: Nombre del alumno
        titulo_evaluacion: Título de la evaluación
        nota: Nota obtenida (1.0-7.0)
        retroalimentacion: Retroalimentación detallada

    Returns:
        Dict con resultado del envío
    """
    try:
        # Generar HTML personalizado
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
                body {{
                    font-family: Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    background-color: #f4f4f4;
                    margin: 0;
                    padding: 0;
                }}
                .container {{
                    max-width: 600px;
                    margin: 20px auto;
                    background-color: white;
                    border-radius: 8px;
                    overflow: hidden;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                }}
                .header {{
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    padding: 30px 20px;
                    text-align: center;
                }}
                .header h1 {{
                    margin: 0;
                    font-size: 24px;
                }}
                .content {{
                    padding: 30px 20px;
                }}
                .greeting {{
                    font-size: 16px;
                    margin-bottom: 20px;
                }}
                .evaluacion-info {{
                    background-color: #f9f9f9;
                    border-left: 4px solid #667eea;
                    padding: 15px;
                    margin: 20px 0;
                }}
                .nota-container {{
                    text-align: center;
                    padding: 30px;
                    background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
                    border-radius: 8px;
                    margin: 20px 0;
                }}
                .nota {{
                    font-size: 72px;
                    font-weight: bold;
                    color: #667eea;
                    margin: 0;
                    text-shadow: 2px 2px 4px rgba(0,0,0,0.1);
                }}
                .nota-label {{
                    font-size: 14px;
                    color: #666;
                    text-transform: uppercase;
                    letter-spacing: 1px;
                    margin-bottom: 10px;
                }}
                .retroalimentacion {{
                    background-color: #f0f7ff;
                    border-radius: 8px;
                    padding: 20px;
                    margin: 20px 0;
                }}
                .retroalimentacion h3 {{
                    margin-top: 0;
                    color: #667eea;
                }}
                .footer {{
                    background-color: #f4f4f4;
                    text-align: center;
                    padding: 20px;
                    font-size: 12px;
                    color: #666;
                }}
                .button {{
                    display: inline-block;
                    padding: 12px 24px;
                    background-color: #667eea;
                    color: white;
                    text-decoration: none;
                    border-radius: 5px;
                    margin-top: 20px;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>📊 Resultados de Evaluación</h1>
                </div>
                <div class="content">
                    <p class="greeting">Hola <strong>{alumno_nombre}</strong>,</p>

                    <div class="evaluacion-info">
                        <p style="margin: 0;"><strong>Evaluación:</strong> {titulo_evaluacion}</p>
                    </div>

                    <p>Tu evaluación ha sido corregida y calificada. A continuación encontrarás tu nota y la retroalimentación detallada:</p>

                    <div class="nota-container">
                        <p class="nota-label">Tu Nota Final</p>
                        <p class="nota">{nota}</p>
                    </div>

                    <div class="retroalimentacion">
                        <h3>📝 Retroalimentación Detallada</h3>
                        <p>{retroalimentacion}</p>
                    </div>

                    <p>Sigue esforzándote y mejorando cada día. ¡Mucho éxito!</p>

                    <center>
                        <a href="{settings.FRONTEND_URL}" class="button">Ir a la Plataforma</a>
                    </center>
                </div>
                <div class="footer">
                    <p><strong>Sistema Educativo - Universidad de Valparaíso</strong></p>
                    <p>Este es un correo automático. Por favor no responder a este mensaje.</p>
                </div>
            </div>
        </body>
        </html>
        """

        # Enviar email
        resultado = _enviar_email(
            destinatario=correo,
            asunto=f"Resultados: {titulo_evaluacion}",
            html_content=html_content
        )

        if resultado['success']:
            logger.info(f"✓ Resultados enviados a {alumno_nombre} ({correo})")
            return {
                "success": True,
                "correo": correo,
                "email_id": resultado.get('email_id'),
                "mensaje": "Resultados enviados exitosamente"
            }
        else:
            logger.error(f"✗ Error al enviar resultados a {correo}: {resultado.get('error')}")
            return {
                "success": False,
                "correo": correo,
                "error": resultado.get('error'),
                "mensaje": "Error al enviar resultados"
            }

    except Exception as e:
        logger.error(f"Excepción al enviar resultados a {correo}: {str(e)}")
        return {
            "success": False,
            "correo": correo,
            "error": str(e),
            "mensaje": "Error al enviar resultados"
        }


def enviar_resultados_evaluacion_masivo(
    alumnos: List[Dict]
) -> Dict:
    """
    Envía resultados de evaluación a múltiples alumnos de forma personalizada.

    Args:
        alumnos: Lista de dicts con {
            'email': str,
            'nombre': str,
            'titulo_evaluacion': str,
            'nota': float,
            'retroalimentacion': str
        }

    Returns:
        dict con {
            'total': int,
            'enviados': int,
            'fallidos': int,
            'errores': list
        }
    """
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
            errores.append({
                'alumno': alumno['nombre'],
                'email': alumno['email'],
                'error': resultado.get('error', 'Error desconocido')
            })

    logger.info(f"✓ Envío masivo completado: {enviados} exitosos, {fallidos} fallidos")

    return {
        'total': len(alumnos),
        'enviados': enviados,
        'fallidos': fallidos,
        'errores': errores
    }
