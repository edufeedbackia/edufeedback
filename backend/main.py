"""
Punto de entrada para ejecutar el servidor FastAPI.
Ejecutar con: python main.py o python3 main.py
"""

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "src.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
