"use client"

import React, { createContext, useContext, useEffect, useState, useCallback } from "react"
import { tours, driverConfig, TourType } from "@/lib/tutorial-config"

// Tipos de Driver.js
type Driver = any
type DriveStep = any

interface TutorialContextType {
  startTour: (tourType: TourType) => void
  isActive: boolean
  currentTour: TourType | null
}

const TutorialContext = createContext<TutorialContextType | undefined>(undefined)

export function TutorialProvider({ children }: { children: React.ReactNode }) {
  const [driverObj, setDriverObj] = useState<Driver | null>(null)
  const [isActive, setIsActive] = useState(false)
  const [currentTour, setCurrentTour] = useState<TourType | null>(null)
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    // Marcar que estamos en el cliente
    setIsClient(true)

    // Importar y inicializar driver solo en el cliente
    const initDriver = async () => {
      try {
        // Importación dinámica para evitar problemas con SSR
        const { driver } = await import("driver.js")
        await import("driver.js/dist/driver.css")

        const driverInstance = driver({
          ...driverConfig,
          onDestroyed: () => {
            setIsActive(false)
            setCurrentTour(null)
          },
          onDestroyStarted: () => {
            setIsActive(false)
          },
        })
        setDriverObj(driverInstance)
      } catch (error) {
        console.error("Error loading driver.js:", error)
      }
    }

    initDriver()

    return () => {
      if (driverObj) {
        driverObj.destroy()
      }
    }
  }, [])

  const startTour = useCallback(
    (tourType: TourType) => {
      // Solo ejecutar en el cliente y cuando driver esté listo
      if (!isClient || !driverObj) {
        console.warn("Driver.js not ready yet")
        return
      }

      const tourSteps = tours[tourType]
      if (!tourSteps || tourSteps.length === 0) {
        console.warn(`No tour found for type: ${tourType}`)
        return
      }

      // Destruir tour anterior si existe
      if (isActive) {
        driverObj.destroy()
      }

      setCurrentTour(tourType)
      setIsActive(true)

      // Pequeño delay para asegurar que los elementos están en el DOM
      setTimeout(() => {
        driverObj.setConfig({
          ...driverConfig,
          steps: tourSteps as DriveStep[],
        })
        driverObj.drive()
      }, 100)
    },
    [driverObj, isActive, isClient]
  )

  return (
    <TutorialContext.Provider value={{ startTour, isActive, currentTour }}>
      {children}
    </TutorialContext.Provider>
  )
}

export function useTutorial() {
  const context = useContext(TutorialContext)
  if (context === undefined) {
    throw new Error("useTutorial must be used within a TutorialProvider")
  }
  return context
}
