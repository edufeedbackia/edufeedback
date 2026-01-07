#!/usr/bin/env python3
"""Re-evaluar evaluaciones con sistema de puntajes"""
import sys
import json
from .config.database import get_db
from .services.openai_service import corregir_evaluacion


def re_evaluar_evaluacion(evaluacion_id: int):
    with get_db() as conn:
        cursor = conn.cursor()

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

            cursor.execute("""
                SELECT e.contenido, e.respuestas_correctas, ae.respuestas, ae.nota as nota_actual, e.asignatura_id
                FROM alumno_evaluacion ae
                INNER JOIN evaluacion e ON ae.evaluacion_id = e.id
                WHERE ae.evaluacion_id = %s AND ae.alumno_id = %s AND ae.completada = 1
            """, (evaluacion_id, alumno_id))

            row = cursor.fetchone()
            if not row:
                print(f"  ❌ No se encontró\n")
                fallidos += 1
                continue

            print(f"  📝 Nota actual: {row['nota_actual']}")

            # Obtener porcentaje de aprobación de la asignatura
            cursor.execute("SELECT porcentaje_aprobacion FROM asignatura WHERE id = %s", (row['asignatura_id'],))
            asignatura_data = cursor.fetchone()
            porcentaje_aprobacion = float(asignatura_data['porcentaje_aprobacion']) if asignatura_data else 55.0

            try:
                resultado = corregir_evaluacion(
                    contenido_evaluacion=row['contenido'],
                    respuestas_correctas=row['respuestas_correctas'],
                    respuestas_alumno=row['respuestas'],
                    porcentaje_aprobacion=porcentaje_aprobacion
                )

                nueva_nota = resultado['nota']
                reporte = json.dumps(resultado, ensure_ascii=False)

                # Verificar que tiene puntajes
                if 'detalles_correccion' in resultado and resultado['detalles_correccion']:
                    primer_detalle = resultado['detalles_correccion'][0]
                    if 'puntaje_maximo' in primer_detalle:
                        print(f"  ✅ Nueva nota: {nueva_nota}")
                        print(f"  ✅ Puntaje: {resultado.get('puntaje_obtenido', 0):.1f} / {resultado.get('puntaje_maximo', 0):.1f}")
                    else:
                        print(f"  ⚠️  Sin puntaje_maximo en detalles")

                cursor.execute("""
                    UPDATE alumno_evaluacion
                    SET nota = %s, retroalimentacion = %s
                    WHERE alumno_id = %s AND evaluacion_id = %s
                """, (nueva_nota, reporte, alumno_id, evaluacion_id))

                conn.commit()

                print(f"  ✅ Actualizado exitosamente\n")
                exitosos += 1

            except Exception as e:
                print(f"  ❌ Error: {str(e)}\n")
                import traceback
                traceback.print_exc()
                fallidos += 1

        print(f"\n📊 Resumen:")
        print(f"   ✅ Exitosos: {exitosos}")
        print(f"   ❌ Fallidos: {fallidos}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Uso: python3 re_evaluar.py <evaluacion_id>")
        sys.exit(1)

    evaluacion_id = int(sys.argv[1])
    re_evaluar_evaluacion(evaluacion_id)
