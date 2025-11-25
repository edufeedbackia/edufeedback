"use client"
import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { ArrowLeft } from "lucide-react"
import { useToast } from "@/components/toast"
import { config } from "@/lib/config"
import { GestionEstudiantes } from "@/components/gestion-estudiantes"

interface Asignatura {
  id: number
  nombre: string
  codigo: string | null
  descripcion: string | null
  seccion: string | null
  carrera: string | null
}

interface Evaluacion {
  id: number
  nombre: string
  fecha: string
  hora: string
  asignatura_id: number
}

export default function AsignaturaDetailPage() {
  const params = useParams()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)
  const { showToast } = useToast()

  const [asignatura, setAsignatura] = useState<Asignatura | null>(null)
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)
  const [activeTab, setActiveTab] = useState<"evaluaciones" | "estudiantes">("evaluaciones")

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Obtener datos de la asignatura
        const asignaturaResponse = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}`)
        if (!asignaturaResponse.ok) {
          throw new Error("Error al cargar la asignatura")
        }
        const asignaturaData = await asignaturaResponse.json()
        setAsignatura(asignaturaData)

        // Obtener evaluaciones de la asignatura
        const evaluacionesResponse = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}/evaluaciones`)
        if (!evaluacionesResponse.ok) {
          throw new Error("Error al cargar las evaluaciones")
        }
        const evaluacionesData = await evaluacionesResponse.json()
        setEvaluaciones(evaluacionesData)
      } catch (error) {
        console.error("Error al cargar datos:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [asignaturaId])

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-1 flex justify-center items-center">
          <p className="text-slate-600 text-lg">Cargando...</p>
        </main>
      </div>
    )
  }

  if (!asignatura) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-1 flex justify-center items-center">
          <p className="text-slate-600 text-lg">Asignatura no encontrada</p>
        </main>
      </div>
    )
  }

  const handleEvaluacionClick = (evaluacion: Evaluacion) => {
    router.push(`/asignaturas/${asignaturaId}/evaluaciones/${evaluacion.id}`)
  }

  const handleAgregarEvaluacion = () => {
    router.push(`/asignaturas/${asignaturaId}/agregar-evaluacion`)
  }

  const handleBack = () => {
    router.push("/asignaturas")
  }

  const handleEliminarAsignatura = async () => {
    // Confirmación antes de eliminar
    const confirmar = window.confirm(
      `¿Estás seguro que deseas eliminar la asignatura "${asignatura?.nombre}"?\n\n` +
      `Esta acción eliminará:\n` +
      `- La asignatura\n` +
      `- Todas las evaluaciones asociadas (${evaluaciones.length})\n` +
      `- Todas las relaciones con alumnos y profesores\n\n` +
      `Esta acción NO se puede deshacer.`
    )

    if (!confirmar) return

    setIsDeleting(true)

    try {
      const response = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Error al eliminar la asignatura")
      }

      showToast("Asignatura eliminada exitosamente", "success")

      // Pequeño delay para que el usuario vea la notificación antes de redirigir
      setTimeout(() => {
        router.push("/asignaturas")
      }, 500)
    } catch (error) {
      console.error("Error al eliminar asignatura:", error)
      showToast("Error al eliminar la asignatura. Por favor, intenta nuevamente.", "error")
    } finally {
      setIsDeleting(false)
    }
  }

  const formatFecha = (fecha: string) => {
    // Convertir fecha de formato YYYY-MM-DD a DD/MM/YYYY
    const [year, month, day] = fecha.split('-')
    return `${day}/${month}/${year}`
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      {/* Main Content */}
      <main className="flex-1 p-8">
        {/* Header Section */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <Button onClick={handleBack} variant="ghost" className="p-2 hover:bg-slate-100">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-4xl font-bold text-slate-800">{asignatura.nombre}</h1>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={handleEliminarAsignatura}
              disabled={isDeleting}
              variant="destructive"
              className="px-6 py-3 rounded-lg font-medium"
            >
              {isDeleting ? "Eliminando..." : "Eliminar Asignatura"}
            </Button>
            <Button
              onClick={handleAgregarEvaluacion}
              className="bg-slate-600 hover:bg-slate-700 text-white px-6 py-3 rounded-lg font-medium"
            >
              Crear Evaluación
            </Button>
          </div>
        </div>

        {/* Información de la Asignatura */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6 shadow-sm">
          <div className="space-y-3">
            {asignatura.descripcion && (
              <div>
                <h3 className="text-sm font-semibold text-slate-600 mb-1">📋 Descripción</h3>
                <p className="text-slate-700 leading-relaxed">{asignatura.descripcion}</p>
              </div>
            )}
            <div className="flex gap-8 text-sm">
              {asignatura.codigo && (
                <div>
                  <span className="font-semibold text-slate-600">Código:</span>{" "}
                  <span className="text-slate-700">{asignatura.codigo}</span>
                </div>
              )}
              {asignatura.seccion && (
                <div>
                  <span className="font-semibold text-slate-600">Sección:</span>{" "}
                  <span className="text-slate-700">{asignatura.seccion}</span>
                </div>
              )}
              {asignatura.carrera && (
                <div>
                  <span className="font-semibold text-slate-600">Carrera:</span>{" "}
                  <span className="text-slate-700">{asignatura.carrera}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200 mb-6">
          <button
            onClick={() => setActiveTab("evaluaciones")}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === "evaluaciones"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            Evaluaciones
          </button>
          <button
            onClick={() => setActiveTab("estudiantes")}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === "estudiantes"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            Estudiantes
          </button>
        </div>

        {/* Contenido según tab activo */}
        {activeTab === "evaluaciones" ? (
          /* Evaluaciones Grid */
          evaluaciones.length === 0 ? (
            <div className="flex justify-center items-center py-20">
              <p className="text-slate-600 text-lg">No hay evaluaciones creadas para esta asignatura</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {evaluaciones.map((evaluacion) => (
                <div
                  key={evaluacion.id}
                  onClick={() => handleEvaluacionClick(evaluacion)}
                  className="rounded-lg p-6 cursor-pointer hover:opacity-90 transition-opacity duration-200 relative overflow-hidden group"
                  style={{
                    backgroundImage: 'url(/images/evaluacion-background.png)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  {/* Content */}
                  <div className="relative z-10">
                    <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-gray-100">
                      {evaluacion.nombre}
                    </h3>
                    <p className="text-white/90 text-sm">{formatFecha(evaluacion.fecha)}</p>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          /* Gestión de Estudiantes */
          <GestionEstudiantes asignaturaId={asignaturaId} asignaturaNombre={asignatura.nombre} />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Universidad de Valparaíso</p>
        </div>
      </footer>
    </div>
  )
}
