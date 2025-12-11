"use client"

import { useEffect } from "react"
import { useTutorial } from "@/components/tutorial-provider"
import { TourType } from "@/lib/tutorial-config"

/**
 * Hook para mostrar automáticamente el tutorial la primera vez que un usuario visita una página
 * @param tourType - Tipo de tour a mostrar
 * @param enabled - Si el auto-tutorial está habilitado (default: true)
 * @param delay - Delay en ms antes de mostrar el tutorial (default: 1000ms)
 */
export function useAutoTutorial(
  tourType: TourType,
  options: {
    enabled?: boolean
    delay?: number
  } = {}
) {
  const { enabled = true, delay = 1000 } = options
  const { startTour } = useTutorial()

  useEffect(() => {
    if (!enabled) return

    // Verificar si el usuario ya vio este tutorial
    const storageKey = `tutorial-seen-${tourType}`
    const hasSeenTutorial = localStorage.getItem(storageKey)

    if (!hasSeenTutorial) {
      // Esperar un momento para que la página cargue completamente
      const timer = setTimeout(() => {
        startTour(tourType)
        // Marcar como visto
        localStorage.setItem(storageKey, "true")
      }, delay)

      return () => clearTimeout(timer)
    }
  }, [tourType, enabled, delay, startTour])
}

/**
 * Función para resetear el estado de tutoriales vistos
 * Útil para testing o para usuarios que quieren volver a ver los tutoriales
 */
export function resetTutorials(tourType?: TourType) {
  if (tourType) {
    localStorage.removeItem(`tutorial-seen-${tourType}`)
  } else {
    // Resetear todos los tutoriales
    const keys = Object.keys(localStorage).filter((key) => key.startsWith("tutorial-seen-"))
    keys.forEach((key) => localStorage.removeItem(key))
  }
}
