"use client"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Header } from "@/components/header"
import { Card, CardContent } from "@/components/ui/card"
import { config } from "@/lib/config"
import { useAutoTutorial } from "@/lib/hooks/use-auto-tutorial"
import { AlumnoDashboardSkeleton } from "@/components/loading-skeletons"
import { EmptyState } from "@/components/empty-state"
import { GraduationCap } from "lucide-react"

interface Asignatura {
  id: number
  nombre: string
  codigo: string | null
  descripcion: string | null
  seccion: string | null
  carrera: string | null
}

interface EvaluacionPendiente {
  evaluacion_id: number
  evaluacion_nombre: string
  fecha: string
  hora: string
  asignatura_id: number
  asignatura_nombre: string
}

interface NotificacionReporte {
  evaluacion_id: number
  evaluacion_nombre: string
  asignatura_id: number
  asignatura_nombre: string
  nota: number
  fecha_entrega: string
  hora_entrega: string
  veces_visto: number
}

export default function AlumnoPage() {
  const router = useRouter()
  const [asignaturas, setAsignaturas] = useState<Asignatura[]>([])
  const [evaluacionesPendientes, setEvaluacionesPendientes] = useState<EvaluacionPendiente[]>([])
  const [notificaciones, setNotificaciones] = useState<NotificacionReporte[]>([])
  const [loading, setLoading] = useState(true)

  // Activar tutorial automáticamente en la primera visita
  useAutoTutorial("alumno-dashboard", {
    enabled: !loading,
    delay: 1500,
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Obtener el correo del alumno desde localStorage
        const correo = localStorage.getItem("userEmail")

        if (!correo) {
          console.error("No se encontró el email del usuario")
          router.push("/")
          return
        }

        // Primero obtenemos el ID del alumno por correo
        const alumnoRes = await fetch(`${config.apiUrl}/alumnos/correo/${encodeURIComponent(correo)}`)

        if (alumnoRes.ok) {
          const alumnoData = await alumnoRes.json()

          // Obtenemos las asignaturas del alumno
          const asignaturasRes = await fetch(`${config.apiUrl}/alumnos/${alumnoData.id}/asignaturas`)
          if (asignaturasRes.ok) {
            const asignaturasData = await asignaturasRes.json()
            setAsignaturas(asignaturasData)
          }

          // Obtenemos las evaluaciones pendientes
          const evaluacionesRes = await fetch(`${config.apiUrl}/alumnos/${alumnoData.id}/evaluaciones/pendientes`)
          if (evaluacionesRes.ok) {
            const evaluacionesData = await evaluacionesRes.json()
            setEvaluacionesPendientes(evaluacionesData)
          }

          // Obtenemos las notificaciones de reportes disponibles
          const notificacionesRes = await fetch(`${config.apiUrl}/alumnos/${alumnoData.id}/notificaciones/reportes-disponibles`)
          if (notificacionesRes.ok) {
            const notificacionesData = await notificacionesRes.json()
            setNotificaciones(notificacionesData)
          }
        }
      } catch (error) {
        console.error("Error al cargar datos:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [router])

  const calcularTiempoRestante = (fecha: string, hora: string): string => {
    try {
      // Parsear la fecha en formato YYYY-MM-DD y hora en formato HH:MM
      const [year, month, day] = fecha.split('-').map(Number)
      const [hours, minutes] = hora.split(':').map(Number)

      // Crear fecha de la evaluación
      const fechaEvaluacion = new Date(year, month - 1, day, hours, minutes)
      const ahora = new Date()

      // Calcular diferencia en milisegundos
      const diff = fechaEvaluacion.getTime() - ahora.getTime()

      // Si ya pasó
      if (diff < 0) {
        return "En curso"
      }

      // Calcular días, horas y minutos restantes
      const dias = Math.floor(diff / (1000 * 60 * 60 * 24))
      const horas = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

      if (dias > 0) {
        return `En ${dias} día${dias > 1 ? 's' : ''}`
      } else if (horas > 0) {
        return `En ${horas} hora${horas > 1 ? 's' : ''}`
      } else if (mins > 0) {
        return `En ${mins} minuto${mins > 1 ? 's' : ''}`
      } else {
        return "Inminente"
      }
    } catch (error) {
      return ""
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <div className="flex-1 p-8">
          <AlumnoDashboardSkeleton />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <div className="flex-1 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-3">
              <h1 className="text-3xl font-bold text-slate-700 mb-6">Asignaturas</h1>

              {asignaturas.length === 0 ? (
                <EmptyState
                  icon={GraduationCap}
                  title="Sin asignaturas inscritas"
                  description="Aún no estás inscrito en ninguna asignatura. Contacta a tu profesor para recibir una invitación."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {asignaturas.map((asignatura) => (
                    <Card
                      key={asignatura.id}
                      className="text-white border-0 hover:opacity-90 transition-opacity cursor-pointer overflow-hidden"
                      onClick={() => router.push(`/alumno/asignaturas/${asignatura.id}`)}
                      style={{
                        backgroundImage: 'url(/images/card-background.png)',
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    >
                      <CardContent className="p-6 relative">
                        <div className="relative z-10">
                          <h3 className="text-lg font-semibold mb-2">{asignatura.nombre}</h3>
                          <p className="text-sm opacity-90 mb-1">Sección: {asignatura.seccion || 'N/A'}</p>
                          <p className="text-sm opacity-90">{asignatura.carrera || 'N/A'}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-1 space-y-6">
              <h1 className="text-3xl font-bold text-slate-700">Alertas</h1>

              <Card
                className="text-white border-0 overflow-hidden"
                style={{
                  backgroundImage: 'url(/images/card-background.png)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <CardContent className="p-4 relative">
                  <div className="relative z-10">
                    <h3 className="text-lg font-semibold mb-4">Próximas Evaluaciones</h3>
                    <div className="space-y-2">
                      {evaluacionesPendientes.length === 0 ? (
                        <div className="text-sm opacity-90 py-1">
                          No hay evaluaciones pendientes
                        </div>
                      ) : (
                        evaluacionesPendientes.map((evaluacion) => {
                          const tiempoRestante = calcularTiempoRestante(evaluacion.fecha, evaluacion.hora)
                          return (
                            <div key={evaluacion.evaluacion_id} className="text-sm opacity-90 py-2 border-b border-white/20 last:border-0">
                              <div className="font-medium">{evaluacion.asignatura_nombre}</div>
                              <div>{evaluacion.evaluacion_nombre}</div>
                              <div className="flex justify-between items-center mt-1.5">
                                <span className="text-xs opacity-75">
                                  {evaluacion.fecha} • {evaluacion.hora}
                                </span>
                                {tiempoRestante && (
                                  <span className="text-xs font-semibold bg-white/20 px-2 py-0.5 rounded-full">
                                    {tiempoRestante}
                                  </span>
                                )}
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card
                className="text-white border-0 overflow-hidden"
                style={{
                  backgroundImage: 'url(/images/card-background.png)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <CardContent className="p-4 relative">
                  <div className="relative z-10">
                    <h3 className="text-lg font-semibold mb-4">Notificaciones</h3>
                    <div className="space-y-2">
                      {notificaciones.length === 0 ? (
                        <div className="text-sm opacity-90 py-1">
                          No hay notificaciones nuevas
                        </div>
                      ) : (
                        notificaciones.map((notificacion) => (
                          <div
                            key={notificacion.evaluacion_id}
                            className="text-sm opacity-90 py-2 border-b border-white/20 last:border-0 cursor-pointer hover:opacity-100 transition-opacity"
                            onClick={() => router.push(`/alumno/asignaturas/${notificacion.asignatura_id}/evaluaciones/${notificacion.evaluacion_id}/reporte`)}
                          >
                            <div className="font-medium">{notificacion.asignatura_nombre}</div>
                            <div className="text-xs mt-0.5">Reporte de {notificacion.evaluacion_nombre} disponible</div>
                            <div className="text-xs opacity-75 mt-1">Nota: {notificacion.nota}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
