#!/usr/bin/env python3
"""
Script de prueba para el servicio de email con SendGrid.
Ejecutar: python3 test_sendgrid.py
"""

import sys
from src.services.email_service import (
    enviar_resultados_evaluacion,
    enviar_resultados_evaluacion_masivo
)


def test_envio_individual():
    """Prueba de envío individual de resultados."""
    print("=" * 80)
    print("PRUEBA 1: Envío Individual de Resultados de Evaluación")
    print("=" * 80)

    # CAMBIA ESTE EMAIL POR EL TUYO PARA PROBAR
    tu_email = input("\n📧 Ingresa tu email para recibir el correo de prueba: ").strip()

    if not tu_email or '@' not in tu_email:
        print("❌ Email inválido")
        return

    print(f"\n📤 Enviando correo de prueba a {tu_email}...")

    resultado = enviar_resultados_evaluacion(
        correo=tu_email,
        alumno_nombre="Alumno de Prueba",
        titulo_evaluacion="Evaluación de Matemáticas - Unidad 1",
        nota=6.5,
        retroalimentacion="Excelente trabajo en álgebra y geometría. "
                         "Se recomienda reforzar los conceptos de trigonometría. "
                         "Sigue practicando!"
    )

    print("\n" + "=" * 80)
    if resultado['success']:
        print("✅ ÉXITO: Correo enviado correctamente")
        print(f"   Email ID: {resultado.get('email_id', 'N/A')}")
        print(f"   Destinatario: {resultado['correo']}")
        print("\n💡 Revisa tu bandeja de entrada (puede tardar 10-30 segundos)")
    else:
        print("❌ ERROR: No se pudo enviar el correo")
        print(f"   Error: {resultado.get('error', 'Error desconocido')}")
    print("=" * 80)


def test_envio_masivo():
    """Prueba de envío masivo de resultados."""
    print("\n\n")
    print("=" * 80)
    print("PRUEBA 2: Envío Masivo de Resultados de Evaluación")
    print("=" * 80)

    # CAMBIA ESTOS EMAILS POR LOS TUYOS PARA PROBAR
    tu_email = input("\n📧 Ingresa tu email para recibir correos de prueba masivos: ").strip()

    if not tu_email or '@' not in tu_email:
        print("❌ Email inválido")
        return

    alumnos = [
        {
            'email': tu_email,
            'nombre': 'Juan Pérez',
            'titulo_evaluacion': 'Evaluación Matemáticas',
            'nota': 6.5,
            'retroalimentacion': 'Buen trabajo en álgebra. Revisar trigonometría.'
        },
        {
            'email': tu_email,  # Puedes cambiar por otro email si quieres
            'nombre': 'María González',
            'titulo_evaluacion': 'Evaluación Matemáticas',
            'nota': 7.0,
            'retroalimentacion': 'Perfecto dominio de todos los conceptos evaluados.'
        },
        {
            'email': tu_email,  # Puedes cambiar por otro email si quieres
            'nombre': 'Pedro Soto',
            'titulo_evaluacion': 'Evaluación Matemáticas',
            'nota': 5.5,
            'retroalimentacion': 'Necesita reforzar conceptos básicos de álgebra.'
        }
    ]

    print(f"\n📤 Enviando {len(alumnos)} correos de prueba...")

    resultado = enviar_resultados_evaluacion_masivo(alumnos)

    print("\n" + "=" * 80)
    print("📊 RESUMEN DEL ENVÍO MASIVO")
    print("=" * 80)
    print(f"   Total de correos: {resultado['total']}")
    print(f"   ✅ Enviados: {resultado['enviados']}")
    print(f"   ❌ Fallidos: {resultado['fallidos']}")

    if resultado['errores']:
        print("\n❌ Errores encontrados:")
        for error in resultado['errores']:
            print(f"   - {error['alumno']} ({error['email']}): {error['error']}")
    else:
        print("\n✅ Todos los correos fueron enviados exitosamente!")

    print("\n💡 Revisa tu bandeja de entrada (recibirás 3 correos)")
    print("=" * 80)


def verificar_configuracion():
    """Verifica que SendGrid esté configurado correctamente."""
    print("=" * 80)
    print("VERIFICACIÓN DE CONFIGURACIÓN")
    print("=" * 80)

    from src.config import settings

    print("\n📋 Variables de entorno:")
    print(f"   SENDGRID_API_KEY: {'✅ Configurada' if settings.SENDGRID_API_KEY else '❌ NO configurada'}")
    print(f"   SENDGRID_FROM_EMAIL: {settings.SENDGRID_FROM_EMAIL}")
    print(f"   SENDGRID_FROM_NAME: {settings.SENDGRID_FROM_NAME}")

    if not settings.SENDGRID_API_KEY:
        print("\n❌ ERROR: SendGrid no está configurado")
        print("\n💡 Pasos para configurar:")
        print("   1. Copia .env.example a .env")
        print("   2. Configura SENDGRID_API_KEY con tu API key de SendGrid")
        print("   3. Configura SENDGRID_FROM_EMAIL con tu email verificado")
        print("\n📖 Ver CONFIGURAR_SENDGRID.md para instrucciones detalladas")
        return False

    print("\n✅ SendGrid está configurado correctamente")
    return True


def main():
    """Función principal."""
    print("\n")
    print("╔" + "═" * 78 + "╗")
    print("║" + " " * 20 + "TEST DE SENDGRID - SERVICIO DE EMAIL" + " " * 22 + "║")
    print("╚" + "═" * 78 + "╝")

    # Verificar configuración
    if not verificar_configuracion():
        sys.exit(1)

    print("\n")
    print("Selecciona qué prueba quieres ejecutar:")
    print("  1. Envío individual")
    print("  2. Envío masivo")
    print("  3. Ambas pruebas")
    print("  0. Salir")

    opcion = input("\nOpción: ").strip()

    if opcion == '1':
        test_envio_individual()
    elif opcion == '2':
        test_envio_masivo()
    elif opcion == '3':
        test_envio_individual()
        test_envio_masivo()
    elif opcion == '0':
        print("\n👋 ¡Hasta luego!")
        sys.exit(0)
    else:
        print("\n❌ Opción inválida")
        sys.exit(1)

    print("\n\n✅ Pruebas completadas")
    print("\n💡 Si no recibes los correos:")
    print("   1. Verifica tu bandeja de spam")
    print("   2. Verifica que hayas verificado tu email en SendGrid")
    print("   3. Revisa los logs del servidor para ver errores")
    print("\n")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Prueba cancelada por el usuario")
        sys.exit(0)
    except Exception as e:
        print(f"\n\n❌ Error inesperado: {str(e)}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
