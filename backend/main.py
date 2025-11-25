"""
Punto de entrada para ejecutar el servidor FastAPI.
Ejecutar con: python main.py o python3 main.py
"""
import os

if __name__ == "__main__":
    import uvicorn

    # Obtener el puerto y host de las variables de entorno
    # Si no existen, usar valores por defecto para desarrollo local
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))

    uvicorn.run(
        "src.main:app",
        host=host,
        port=port,
        reload=True,
        timeout_keep_alive=300  # 5 minutos para mantener conexiones vivas
    )
