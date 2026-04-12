from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from ..config import settings
from ..utils.jwt import get_current_user
import httpx

router = APIRouter(prefix="/n8n", tags=["n8n"], dependencies=[Depends(get_current_user)])

class ChatMessage(BaseModel):
    sessionId: str  # Formato: "asignatura_{id}__session-{timestamp}"
    chatInput: str

@router.post("/chat")
async def chat_proxy(message: ChatMessage):
    """
    Proxy endpoint para el webhook de n8n.
    Esto evita problemas de CORS haciendo el request desde el servidor.
    """
    n8n_webhook_url = settings.N8N_WEBHOOK_URL
    if not n8n_webhook_url:
        raise HTTPException(status_code=500, detail="N8N_WEBHOOK_URL no configurada")

    try:
        # Timeout aumentado para permitir respuestas más lentas de n8n
        # connect: tiempo para establecer conexión (10s)
        # read: tiempo para recibir respuesta (180s = 3 minutos)
        # write: tiempo para enviar request (10s)
        # pool: tiempo máximo esperando conexión del pool (10s)
        timeout = httpx.Timeout(10.0, read=180.0, write=10.0, pool=10.0)

        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.post(
                n8n_webhook_url,
                json={
                    "sessionId": message.sessionId,
                    "chatInput": message.chatInput
                }
            )

            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Error from n8n: {response.text}"
                )

            return response.json()

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="Timeout al comunicarse con n8n"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error al comunicarse con n8n: {str(e)}"
        )
