"""
Lógica de negocio para invitaciones y matriculación de alumnos.
Centraliza la lógica duplicada entre invitaciones.py y asignaturas.py.
"""
import uuid
import re
import psycopg2.errors
from .email_service import enviar_invitacion_asignatura

EMAIL_REGEX = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'


def procesar_correos_alumnos(correos_raw: list[str], asignatura_id: int, profesor_email: str, cursor) -> dict:
    """
    Procesa una lista de correos para una asignatura:
    - Si el alumno existe: lo matricula directamente
    - Si no existe: crea invitación pendiente con token
    - Si el formato es inválido o ya está matriculado: lo agrega a correos_invalidos

    Retorna dict con listas: alumnos_matriculados, invitaciones_creadas, correos_invalidos
    """
    alumnos_matriculados = []
    invitaciones_creadas = []
    correos_invalidos = []

    for correo in correos_raw:
        correo = correo.lower().strip()

        if not re.match(EMAIL_REGEX, correo):
            correos_invalidos.append(f"{correo} (formato inválido)")
            continue

        cursor.execute("SELECT id, nombre FROM alumno WHERE correo = %s", (correo,))
        alumno = cursor.fetchone()

        if alumno:
            try:
                cursor.execute(
                    "INSERT INTO alumno_asignatura (alumno_id, asignatura_id) VALUES (%s, %s)",
                    (alumno['id'], asignatura_id)
                )
                alumnos_matriculados.append({"correo": correo, "nombre": alumno['nombre']})
            except psycopg2.errors.UniqueViolation:
                correos_invalidos.append(f"{correo} (ya matriculado)")
            except Exception as e:
                correos_invalidos.append(f"{correo} (error al matricular: {str(e)})")
        else:
            try:
                cursor.execute(
                    "SELECT id, usado FROM invitaciones_pendientes WHERE correo = %s AND asignatura_id = %s",
                    (correo, asignatura_id)
                )
                existente = cursor.fetchone()

                if existente:
                    estado = "invitación ya usada" if existente['usado'] else "invitación pendiente existente"
                    correos_invalidos.append(f"{correo} ({estado})")
                    continue

                token = str(uuid.uuid4())
                cursor.execute(
                    """INSERT INTO invitaciones_pendientes
                       (correo, asignatura_id, token, invitado_por)
                       VALUES (%s, %s, %s, %s) RETURNING id""",
                    (correo, asignatura_id, token, profesor_email)
                )
                invitaciones_creadas.append({"correo": correo, "token": token})

            except psycopg2.errors.UniqueViolation:
                correos_invalidos.append(f"{correo} (invitación duplicada)")
            except Exception as e:
                correos_invalidos.append(f"{correo} (error: {str(e)})")

    return {
        "alumnos_matriculados": alumnos_matriculados,
        "invitaciones_creadas": invitaciones_creadas,
        "correos_invalidos": correos_invalidos
    }


def enviar_emails_invitaciones(invitaciones: list[dict], asignatura_nombre: str, profesor_nombre: str):
    """
    Envía emails a una lista de invitaciones creadas.
    Fallas individuales no detienen el proceso.
    """
    for inv in invitaciones:
        try:
            enviar_invitacion_asignatura(
                correo=inv['correo'],
                token=inv['token'],
                asignatura_nombre=asignatura_nombre,
                profesor_nombre=profesor_nombre
            )
        except Exception as e:
            print(f"⚠ No se pudo enviar email a {inv['correo']}: {str(e)}")
