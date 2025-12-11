#!/usr/bin/env python3
"""
Script para re-evaluar evaluaciones existentes con el nuevo sistema de puntajes.
Esto actualizará los reportes para incluir puntaje_maximo y puntaje_parcial en detalles_correccion.
"""

import sys
import os
import json

# Agregar el directorio src al path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

from config.database import get_db
from services.openai_service import corregir_evaluacion


def re_evaluar_alumno_evaluacion(evaluacion_id: int, alumno_id: int):
    """
    Re-evaluar una evaluación específica de un alumno.
    """
    with get_db() as conn:
        cursor = conn.cursor()

        # Obtener datos de la evaluación
        cursor.execute("""
            SELECT
                e.contenido,
                e.respuestas_correctas,
                ae.respuestas,
                ae.nota as nota_actual
            FROM alumno_evaluacion ae
            INNER JOIN evaluacion e ON ae.evaluacion_id = e.id
            WHERE ae.evaluacion_id = %s AND ae.alumno_id = %s AND ae.completada = 1
        """, (evaluacion_id, alumno_id))

        row = cursor.fetchone()

        if not row:
            print(f"❌ No se encontró evaluación completada para alumno {alumno_id} en evaluación {evaluacion_id}")
            return False

        contenido = row['contenido']
        respuestas_correctas = row['respuestas_correctas']
        respuestas_alumno = row['respuestas']
        nota_actual = row['nota']

        print(f"\n📝 Re-evaluando alumno {alumno_id} en evaluación {evaluacion_id}")
        print(f"   Nota actual: {nota_actual}")

        try:
            # Re-corregir con el nuevo sistema
            resultado_correccion = corregir_evaluacion(
                contenido_evaluacion=contenido,
                respuestas_correctas=respuestas_correctas,
                respuestas_alumno=respuestas_alumno
            )

            nueva_nota = resultado_correccion["nota"]
            reporte_completo = json.dumps(resultado_correccion, ensure_ascii=False)

            # Verificar si tiene detalles_correccion con puntaje_maximo
            if 'detalles_correccion' in resultado_correccion and resultado_correccion['detalles_correccion']:
                primer_detalle = resultado_correccion['detalles_correccion'][0]
                if 'puntaje_maximo' in primer_detalle:
                    print(f"   ✅ Nueva nota: {nueva_nota}")
                    print(f"   ✅ Detalles incluyen puntaje_maximo: {primer_detalle.get('puntaje_maximo')}")
                    print(f"   ✅ Puntaje total: {resultado_correccion.get('puntaje_obtenido')} / {resultado_correccion.get('puntaje_maximo')}")
                else:
                    print(f"   ⚠️  Detalles NO incluyen puntaje_maximo")
                    return False
            else:
                print(f"   ⚠️  No hay detalles_correccion en el resultado")
                return False

            # Actualizar en la base de datos
            cursor.execute("""
                UPDATE alumno_evaluacion
                SET nota = %s, retroalimentacion = %s
                WHERE alumno_id = %s AND evaluacion_id = %s
            """, (nueva_nota, reporte_completo, alumno_id, evaluacion_id))

            conn.commit()

            print(f"   ✅ Evaluación actualizada exitosamente")
            return True

        except Exception as e:
            print(f"   ❌ Error al re-evaluar: {str(e)}")
            import traceback
            traceback.print_exc()
            return False


def re_evaluar_toda_evaluacion(evaluacion_id: int):
    """
    Re-evaluar todos los alumnos de una evaluación.
    """
    with get_db() as conn:
        cursor = conn.cursor()

        # Obtener todos los alumnos que completaron esta evaluación
        cursor.execute("""
            SELECT alumno_id, a.nombre
            FROM alumno_evaluacion ae
            INNER JOIN alumno a ON ae.alumno_id = a.id
            WHERE ae.evaluacion_id = %s AND ae.completada = 1
        """, (evaluacion_id,))

        alumnos = cursor.fetchall()

        if not alumnos:
            print(f"❌ No hay alumnos que hayan completado la evaluación {evaluacion_id}")
            return

        print(f"\n🔄 Re-evaluando {len(alumnos)} alumnos de la evaluación {evaluacion_id}\n")

        exitosos = 0
        fallidos = 0

        for alumno in alumnos:
            alumno_id = alumno['alumno_id']
            nombre = alumno['nombre']

            print(f"Procesando: {nombre} (ID: {alumno_id})")

            if re_evaluar_alumno_evaluacion(evaluacion_id, alumno_id):
                exitosos += 1
            else:
                fallidos += 1

        print(f"\n📊 Resumen:")
        print(f"   ✅ Exitosos: {exitosos}")
        print(f"   ❌ Fallidos: {fallidos}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Uso:")
        print("  Re-evaluar toda una evaluación:")
        print(f"    python {sys.argv[0]} <evaluacion_id>")
        print()
        print("  Re-evaluar un alumno específico:")
        print(f"    python {sys.argv[0]} <evaluacion_id> <alumno_id>")
        sys.exit(1)

    evaluacion_id = int(sys.argv[1])

    if len(sys.argv) == 3:
        # Re-evaluar alumno específico
        alumno_id = int(sys.argv[2])
        re_evaluar_alumno_evaluacion(evaluacion_id, alumno_id)
    else:
        # Re-evaluar toda la evaluación
        re_evaluar_toda_evaluacion(evaluacion_id)
