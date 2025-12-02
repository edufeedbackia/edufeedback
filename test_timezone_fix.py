#!/usr/bin/env python3
"""
Script de prueba para verificar la corrección de zonas horarias
"""

from datetime import datetime
from zoneinfo import ZoneInfo

# Zona horaria de Chile
CHILE_TZ = ZoneInfo("America/Santiago")

def get_chile_time():
    """Obtiene la hora actual en zona horaria de Chile."""
    return datetime.now(CHILE_TZ)

def test_evaluacion_fecha():
    """Simula la validación de una evaluación programada para mañana a las 23:00"""

    # Hora actual en Chile
    ahora_chile = get_chile_time()
    print(f"Hora actual en Chile: {ahora_chile}")
    print(f"Offset UTC: {ahora_chile.strftime('%z')} ({ahora_chile.tzname()})")
    print()

    # Ejemplo 1: Evaluación para hoy lunes 1 de diciembre a las 23:00
    fecha_eval_str = "2025-12-01"
    hora_eval_str = "23:00:00"

    # Crear datetime en zona horaria de Chile
    fecha_eval = datetime.strptime(fecha_eval_str, "%Y-%m-%d").date()
    hora_eval = datetime.strptime(hora_eval_str, "%H:%M:%S").time()

    momento_eval = datetime.combine(fecha_eval, hora_eval)
    momento_eval = momento_eval.replace(tzinfo=CHILE_TZ)

    print(f"Evaluación programada: {momento_eval}")
    print(f"  Fecha: {fecha_eval_str}")
    print(f"  Hora: {hora_eval_str}")
    print()

    # Validar
    if momento_eval > ahora_chile:
        print("✓ VÁLIDO: La evaluación está en el futuro")
        diff = momento_eval - ahora_chile
        minutos = int(diff.total_seconds() / 60)
        print(f"  Tiempo hasta la evaluación: {minutos} minutos ({diff.total_seconds():.0f} segundos)")
    else:
        print("✗ INVÁLIDO: La evaluación está en el pasado")
    print()

    # Ejemplo 2: Evaluación para mañana martes 2 de diciembre a las 23:00
    fecha_eval_str = "2025-12-02"
    hora_eval_str = "23:00:00"

    fecha_eval = datetime.strptime(fecha_eval_str, "%Y-%m-%d").date()
    hora_eval = datetime.strptime(hora_eval_str, "%H:%M:%S").time()

    momento_eval = datetime.combine(fecha_eval, hora_eval)
    momento_eval = momento_eval.replace(tzinfo=CHILE_TZ)

    print(f"Evaluación programada: {momento_eval}")
    print(f"  Fecha: {fecha_eval_str}")
    print(f"  Hora: {hora_eval_str}")
    print()

    if momento_eval > ahora_chile:
        print("✓ VÁLIDO: La evaluación está en el futuro")
        diff = momento_eval - ahora_chile
        horas = int(diff.total_seconds() / 3600)
        minutos = int((diff.total_seconds() % 3600) / 60)
        print(f"  Tiempo hasta la evaluación: {horas}h {minutos}m")
    else:
        print("✗ INVÁLIDO: La evaluación está en el pasado")
    print()

    # Test de timestamp (para el frontend)
    print("=" * 60)
    print("TEST DE TIMESTAMPS PARA FRONTEND")
    print("=" * 60)

    # Timestamp de la evaluación
    timestamp_eval = int(momento_eval.timestamp() * 1000)
    timestamp_ahora = int(ahora_chile.timestamp() * 1000)

    print(f"Timestamp evaluación: {timestamp_eval}")
    print(f"Timestamp ahora: {timestamp_ahora}")
    print(f"Diferencia (ms): {timestamp_eval - timestamp_ahora}")
    print()

    # Simular lo que haría el frontend
    if timestamp_ahora < timestamp_eval:
        diff_ms = timestamp_eval - timestamp_ahora
        diff_minutos = diff_ms // (1000 * 60)
        print(f"✓ Frontend mostraría: Disponible en {diff_minutos} minutos")
    else:
        print("✗ Frontend mostraría: Evaluación ya disponible")

if __name__ == "__main__":
    test_evaluacion_fecha()
