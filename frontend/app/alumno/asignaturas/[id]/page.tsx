"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import Header from "@/components/header"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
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

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Obtener datos de la asignatura
        const asignaturaRes = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}`)
        if (asignaturaRes.ok) {
          const asignaturaData = await asignaturaRes.json()
          setAsignatura(asignaturaData)
        }

        // Obtener el alumno por correo
        const correo = "alumno.test@estudiantes.uv.cl"
        const alumnoRes = await fetch(`${config.apiUrl}/alumnos/correo/${encodeURIComponent(correo)}`)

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
  }, [asignaturaId])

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
        <h1 className="text-3xl font-bold text-slate-800 mb-8">{asignatura.nombre}</h1>

        {/* Pestañas usando componente Tabs */}
        <Tabs defaultValue="rendidas" className="w-full">
          <TabsList className="mb-0 w-full h-auto p-0 bg-transparent gap-0 rounded-none border-0 border-b border-gray-300">
            <TabsTrigger
              value="rendidas"
              className="px-8 py-4 text-lg font-semibold rounded-none border-0 bg-transparent data-[state=active]:text-slate-800 data-[state=inactive]:text-gray-500 shadow-none relative data-[state=active]:border-b-4 data-[state=active]:border-slate-700"
            >
              Rendidas
            </TabsTrigger>
            <TabsTrigger
              value="por-rendir"
              className="px-8 py-4 text-lg font-semibold rounded-none border-0 bg-transparent data-[state=active]:text-slate-800 data-[state=inactive]:text-gray-500 shadow-none relative data-[state=active]:border-b-4 data-[state=active]:border-slate-700"
            >
              Por Rendir
            </TabsTrigger>
          </TabsList>

          <TabsContent value="por-rendir">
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
          </TabsContent>

          <TabsContent value="rendidas">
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
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
