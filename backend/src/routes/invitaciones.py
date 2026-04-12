"""
Rutas para manejar invitaciones pendientes de alumnos.
Permite invitar alumnos que no tienen cuenta y gestionar sus registros.
"""
from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from ..models.schemas import InvitacionCreate, InvitacionResponse, InvitacionesListResponse
from ..config.database import get_db
from ..services.invitacion_service import procesar_correos_alumnos, enviar_emails_invitaciones
from ..services.email_service import enviar_invitacion_asignatura
from ..utils.jwt import get_current_user

router = APIRouter(prefix="/invitaciones", tags=["invitaciones"])

@router.post("/enviar", status_code=status.HTTP_201_CREATED)
def enviar_invitaciones(invitacion: InvitacionCreate, profesor_email: str, current_user: dict = Depends(get_current_user)):
    """
    Envía invitaciones a alumnos.

    - Si el alumno ya existe: lo matricula directamente
    - Si el alumno no existe: crea invitación pendiente con token
    """
    with get_db() as conn:
        cursor = conn.cursor()

        try:
            cursor.execute("SELECT id, nombre FROM asignatura WHERE id = %s", (invitacion.asignatura_id,))
            asignatura = cursor.fetchone()
            if not asignatura:
                raise HTTPException(status_code=404, detail="Asignatura no encontrada")

            asignatura_nombre = asignatura['nombre']
            correos_raw = [c.strip() for c in invitacion.correos.split(',') if c.strip()]

            resultado = procesar_correos_alumnos(correos_raw, invitacion.asignatura_id, profesor_email, cursor)
            conn.commit()

            if resultado['invitaciones_creadas']:
                enviar_emails_invitaciones(
                    resultado['invitaciones_creadas'],
                    asignatura_nombre=asignatura_nombre,
                    profesor_nombre=profesor_email.split('@')[0]
                )

            return {
                "success": True,
                "asignatura_nombre": asignatura_nombre,
                "alumnos_matriculados": len(resultado['alumnos_matriculados']),
                "invitaciones_creadas": len(resultado['invitaciones_creadas']),
                "correos_invalidos": resultado['correos_invalidos'],
                "detalles_matriculados": resultado['alumnos_matriculados'],
                "detalles_invitaciones": resultado['invitaciones_creadas'],
                "mensaje": f"Procesado: {len(resultado['alumnos_matriculados'])} matriculados, {len(resultado['invitaciones_creadas'])} invitaciones creadas"
            }

        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al enviar invitaciones: {str(e)}")

@router.get("/asignatura/{asignatura_id}/lista")
def listar_alumnos_e_invitaciones(asignatura_id: int):
    """
    Lista todos los alumnos matriculados e invitaciones pendientes de una asignatura.
    """
    with get_db() as conn:
        cursor = conn.cursor()

        try:
            # Obtener alumnos registrados y matriculados
            cursor.execute("""
                SELECT a.id, a.nombre, a.correo,
                       aa.anio, aa.periodo
                FROM alumno a
                INNER JOIN alumno_asignatura aa ON a.id = aa.alumno_id
                WHERE aa.asignatura_id = %s
                ORDER BY a.nombre
            """, (asignatura_id,))
            alumnos_registrados = [dict(row) for row in cursor.fetchall()]

            # Obtener invitaciones pendientes (no usadas)
            cursor.execute("""
                SELECT id, correo, token, fecha_invitacion, fecha_expiracion, invitado_por
                FROM invitaciones_pendientes
                WHERE asignatura_id = %s AND usado = FALSE
                ORDER BY fecha_invitacion DESC
            """, (asignatura_id,))
            invitaciones_pendientes = [dict(row) for row in cursor.fetchall()]

            return {
                "alumnos_registrados": alumnos_registrados,
                "invitaciones_pendientes": invitaciones_pendientes,
                "total_alumnos": len(alumnos_registrados),
                "total_pendientes": len(invitaciones_pendientes)
            }

        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al listar: {str(e)}")

@router.delete("/{invitacion_id}", status_code=status.HTTP_204_NO_CONTENT)
def cancelar_invitacion(invitacion_id: int, current_user: dict = Depends(get_current_user)):
    """Cancela una invitación pendiente."""
    with get_db() as conn:
        cursor = conn.cursor()

        try:
            cursor.execute(
                "DELETE FROM invitaciones_pendientes WHERE id = %s AND usado = FALSE",
                (invitacion_id,)
            )

            if cursor.rowcount == 0:
                raise HTTPException(
                    status_code=404,
                    detail="Invitación no encontrada o ya fue usada"
                )

            conn.commit()

        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al cancelar invitación: {str(e)}")

@router.post("/{invitacion_id}/reenviar")
def reenviar_invitacion(invitacion_id: int, current_user: dict = Depends(get_current_user)):
    """Reenvía el email de una invitación pendiente."""
    with get_db() as conn:
        cursor = conn.cursor()

        try:
            # Obtener datos de la invitación
            cursor.execute("""
                SELECT ip.correo, ip.token, a.nombre as asignatura_nombre,
                       ip.usado
                FROM invitaciones_pendientes ip
                INNER JOIN asignatura a ON ip.asignatura_id = a.id
                WHERE ip.id = %s
            """, (invitacion_id,))

            invitacion = cursor.fetchone()

            if not invitacion:
                raise HTTPException(status_code=404, detail="Invitación no encontrada")

            if invitacion['usado']:
                raise HTTPException(status_code=400, detail="Esta invitación ya fue usada")

            # Enviar email con el token
            resultado_envio = enviar_invitacion_asignatura(
                correo=invitacion['correo'],
                token=invitacion['token'],
                asignatura_nombre=invitacion['asignatura_nombre'],
                profesor_nombre="Profesor"  # TODO: Obtener nombre real del profesor
            )

            if not resultado_envio['success']:
                raise HTTPException(
                    status_code=500,
                    detail=f"Error al enviar correo: {resultado_envio.get('error')}"
                )

            return {
                "success": True,
                "mensaje": "Invitación reenviada",
                "correo": invitacion['correo'],
                "email_id": resultado_envio.get('email_id')
            }

        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al reenviar: {str(e)}")

@router.get("/validar/{token}")
def validar_token(token: str):
    """
    Valida un token de invitación y devuelve información básica.
    Útil para la página de registro.
    """
    with get_db() as conn:
        cursor = conn.cursor()

        try:
            cursor.execute("""
                SELECT ip.id, ip.correo, ip.usado, ip.fecha_expiracion,
                       a.nombre as asignatura_nombre, a.id as asignatura_id
                FROM invitaciones_pendientes ip
                INNER JOIN asignatura a ON ip.asignatura_id = a.id
                WHERE ip.token = %s
            """, (token,))

            invitacion = cursor.fetchone()

            if not invitacion:
                raise HTTPException(status_code=404, detail="Token inválido")

            if invitacion['usado']:
                raise HTTPException(status_code=400, detail="Esta invitación ya fue usada")

            # Verificar expiración
            from datetime import datetime
            if invitacion['fecha_expiracion'] < datetime.utcnow():
                raise HTTPException(status_code=400, detail="Esta invitación ha expirado")

            return {
                "valido": True,
                "correo": invitacion['correo'],
                "asignatura_nombre": invitacion['asignatura_nombre'],
                "asignatura_id": invitacion['asignatura_id']
            }

        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Error al validar token: {str(e)}")
