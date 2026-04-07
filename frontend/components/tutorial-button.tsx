"use client"

import React, { useState, useEffect } from "react"
import { HelpCircle, X, BookOpen, GraduationCap, ClipboardList, BarChart, RotateCcw, Home, FileText, Bell } from "lucide-react"
import { useTutorial } from "./tutorial-provider"
import { TourType } from "@/lib/tutorial-config"
import { resetTutorials } from "@/lib/hooks/use-auto-tutorial"
import { Button } from "./ui/button"

interface TutorialOption {
  type: TourType
  label: string
  description: string
  icon: React.ReactNode
  role: "profesor" | "alumno" | "both"
}

const tutorialOptions: TutorialOption[] = [
  {
    type: "alumno-dashboard",
    label: "Dashboard del Alumno",
    description: "Conoce tu espacio personal y cómo navegar por tus asignaturas",
    icon: <Home className="w-5 h-5" />,
    role: "alumno",
  },
  {
    type: "tomar-evaluacion",
    label: "Realizar Evaluaciones",
    description: "Aprende cómo responder evaluaciones en la plataforma",
    icon: <FileText className="w-5 h-5" />,
    role: "alumno",
  },
  {
    type: "asignaturas",
    label: "Gestión de Asignaturas",
    description: "Aprende a crear y gestionar tus asignaturas",
    icon: <BookOpen className="w-5 h-5" />,
    role: "profesor",
  },
  {
    type: "asignatura-detalle",
    label: "Detalle de Asignatura",
    description: "Explora las opciones de una asignatura",
    icon: <GraduationCap className="w-5 h-5" />,
    role: "profesor",
  },
  {
    type: "crear-evaluacion",
    label: "Crear Evaluaciones",
    description: "Guía para crear evaluaciones con IA",
    icon: <ClipboardList className="w-5 h-5" />,
    role: "profesor",
  },
  {
    type: "reportes",
    label: "Ver Reportes",
    description: "Analiza el desempeño de tus estudiantes",
    icon: <BarChart className="w-5 h-5" />,
    role: "profesor",
  },
]

export function TutorialButton() {
  const [isOpen, setIsOpen] = useState(false)
  const [shouldShow, setShouldShow] = useState(false)
  const [userRole, setUserRole] = useState<"profesor" | "alumno" | null>(null)
  const { startTour } = useTutorial()

  useEffect(() => {
    // Mostrar el botón solo si el usuario está logueado
    const checkAuth = () => {
      const userEmail = localStorage.getItem("userEmail")
      const role = localStorage.getItem("userRole") as "profesor" | "alumno" | null
      setShouldShow(!!userEmail)
      setUserRole(role)
    }

    checkAuth()
    // Revisar cada vez que cambia el localStorage
    window.addEventListener("storage", checkAuth)
    return () => window.removeEventListener("storage", checkAuth)
  }, [])

  // No mostrar si no está autenticado
  if (!shouldShow) return null

  // Filtrar opciones según el rol del usuario
  const filteredOptions = tutorialOptions.filter(
    (option) => option.role === "both" || option.role === userRole
  )

  const handleStartTour = (tourType: TourType) => {
    setIsOpen(false)
    startTour(tourType)
  }

  const handleResetTutorials = () => {
    if (window.confirm("¿Estás seguro de que quieres resetear todos los tutoriales? Volverán a mostrarse automáticamente en tu próxima visita.")) {
      resetTutorials()
      setIsOpen(false)
      window.location.reload()
    }
  }

  return (
    <>
      {/* Botón flotante */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 bg-primary hover:opacity-90 text-primary-foreground rounded-full p-4 shadow-lg transition-all duration-300 hover:scale-110 group"
        aria-label="Abrir tutorial"
        title="Tutorial de ayuda"
      >
        <HelpCircle className="w-6 h-6" />
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold animate-pulse">
          ?
        </span>
      </button>

      {/* Modal de opciones */}
      {isOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                  <HelpCircle className="w-7 h-7 text-primary" />
                  Tutorial de la Plataforma
                </h2>
                <p className="text-slate-600 text-sm mt-1">
                  Selecciona un tutorial para comenzar
                </p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-500 hover:text-slate-700 transition-colors"
                aria-label="Cerrar"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Contenido */}
            <div className="p-6">
              <div className="space-y-3">
                {filteredOptions.map((option) => (
                  <button
                    key={option.type}
                    onClick={() => handleStartTour(option.type)}
                    className="w-full text-left p-4 rounded-lg border-2 border-gray-200 hover:border-primary/50 hover:bg-primary/5 transition-all duration-200 group"
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-3 bg-primary/10 rounded-lg text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        {option.icon}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-800 group-hover:text-primary transition-colors">
                          {option.label}
                        </h3>
                        <p className="text-sm text-slate-600 mt-1">
                          {option.description}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Información adicional */}
              <div className="mt-6 p-4 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-600">
                  <strong>Consejo:</strong> Los tutoriales te guiarán paso a paso por las diferentes funcionalidades de la plataforma. Puedes cerrar el tutorial en cualquier momento haciendo clic fuera del área resaltada o presionando ESC.
                </p>
              </div>

              {/* Botón para resetear tutoriales */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <button
                  onClick={handleResetTutorials}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Resetear todos los tutoriales
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
