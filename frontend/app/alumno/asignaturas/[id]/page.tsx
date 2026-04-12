"use client"
import { apiFetch } from "@/lib/api"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Header from "@/components/header"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import { config } from "@/lib/config"

interface Asignatura {
  id: number
  nombre: string
  codigo: string | null
  descripcion: string | null
  seccion: string | null
  carrera: string | null
}

interface Evaluacion {
  evaluacion_id: number
  evaluacion_nombre: string
  fecha: string
  hora: string
  nota: number | null
  completada: number
}

export default function AsignaturaAlumnoPage() {
  const params = useParams()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)

  const [asignatura, setAsignatura] = useState<Asignatura | null>(null)
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<"rendidas" | "por-rendir">("rendidas")

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Obtener datos de la asignatura
        const asignaturaRes = await apiFetch(`/asignaturas/${asignaturaId}`)
        if (asignaturaRes.ok) {
          const asignaturaData = await asignaturaRes.json()
          setAsignatura(asignaturaData)
        }

        // Obtener el alumno por correo desde localStorage
        const correo = localStorage.getItem("userEmail")

        if (!correo) {
          console.error("No se encontró el email del usuario")
          router.push("/")
          return
        }

        const alumnoRes = await apiFetch(`/alumnos/correo/${encodeURIComponent(correo)}`)

        if (alumnoRes.ok) {
          const alumnoData = await alumnoRes.json()

          // Obtener evaluaciones de la asignatura para este alumno
          const evaluacionesRes = await fetch(
            `${config.apiUrl}/alumnos/${alumnoData.id}/asignaturas/${asignaturaId}/evaluaciones`
          )
          if (evaluacionesRes.ok) {
            const evaluacionesData = await evaluacionesRes.json()
            setEvaluaciones(evaluacionesData)
          }
        }
      } catch (error) {
        console.error("Error al cargar datos:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [asignaturaId, router])

  // Filtrar evaluaciones por estado
  const evaluacionesRendidas = evaluaciones.filter(e => e.completada === 1)
  const evaluacionesPorRendir = evaluaciones.filter(e => e.completada === 0)

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header showUserIcon={true} />
        <div className="flex items-center justify-center h-96">
          <p className="text-slate-600">Cargando...</p>
        </div>
      </div>
    )
  }

  if (!asignatura) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header showUserIcon={true} />
        <div className="flex items-center justify-center h-96">
          <p className="text-slate-600">Asignatura no encontrada</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header showUserIcon={true} />

      <div className="container mx-auto px-4 py-8">
        {/* Navegación de regreso */}
        <Button
          variant="ghost"
          onClick={() => router.push("/alumno")}
          className="mb-6 text-slate-600 hover:text-slate-800"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver al Dashboard
        </Button>

        {/* Título */}
        <h1 className="text-3xl font-bold text-slate-800 mb-6">{asignatura.nombre}</h1>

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
            onClick={() => setActiveTab("rendidas")}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === "rendidas"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            Rendidas
          </button>
          <button
            onClick={() => setActiveTab("por-rendir")}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === "por-rendir"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            Por Rendir
          </button>
        </div>

        {/* Contenido según tab activo */}
        {activeTab === "rendidas" ? (
          /* Evaluaciones Rendidas */
          <div className="bg-white rounded-lg border border-gray-200 p-8">
            {evaluacionesRendidas.length === 0 ? (
              <div className="text-center py-12 text-slate-600">
                No hay evaluaciones rendidas
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {evaluacionesRendidas.map((evaluacion) => (
                  <div
                    key={evaluacion.evaluacion_id}
                    className="text-white p-6 rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
                    style={{
                      backgroundImage: 'url(/images/evaluacion-rendida.png)',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                    onClick={() => router.push(`/alumno/asignaturas/${params.id}/evaluaciones/${evaluacion.evaluacion_id}/reporte`)}
                  >
                    <h3 className="text-lg font-semibold mb-2">{evaluacion.evaluacion_nombre}</h3>
                    <p className="text-white/90 text-sm mb-3">{evaluacion.fecha}</p>
                    <div className="bg-slate-700 text-white px-3 py-1 rounded text-sm font-medium">
                      Reporte Disponible
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Evaluaciones Por Rendir */
          <div className="bg-white rounded-lg border border-gray-200 p-8">
            {evaluacionesPorRendir.length === 0 ? (
              <div className="text-center py-12 text-slate-600">
                No hay evaluaciones por rendir
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {evaluacionesPorRendir.map((evaluacion) => (
                  <div
                    key={evaluacion.evaluacion_id}
                    className="text-white p-6 rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
                    style={{
                      backgroundImage: 'url(/images/evaluacion-por-rendir.png)',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }}
                    onClick={() => router.push(`/alumno/asignaturas/${params.id}/evaluaciones/${evaluacion.evaluacion_id}/tomar`)}
                  >
                    <h3 className="text-lg font-semibold mb-2">{evaluacion.evaluacion_nombre}</h3>
                    <p className="text-white/90 text-sm mb-1">{evaluacion.fecha}</p>
                    <p className="text-white/90 text-sm">{evaluacion.hora}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
