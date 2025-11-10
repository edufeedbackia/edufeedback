/**
 * Configuración centralizada de la aplicación
 *
 * En Next.js, las variables de entorno que comienzan con NEXT_PUBLIC_
 * están disponibles en el cliente (navegador).
 */

export const config = {
  /**
   * URL base del backend API
   * En desarrollo: http://localhost:8000
   * En producción: URL de Railway
   */
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
} as const;
