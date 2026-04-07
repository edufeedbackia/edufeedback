"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Header from "@/components/header"
import { Button } from "@/components/ui/button"
import { ArrowLeft, TrendingUp, TrendingDown, Minus, AlertTriangle } from "lucide-react"
import { config } from "@/lib/config"
import { useAutoTutorial } from "@/lib/hooks/use-auto-tutorial"

interface ReporteGlobal {
  evaluacion_id: number
  evaluacion_nombre: string
  evaluacion_fecha: string
  evaluacion_hora: string
  resumen_ejecutivo: string
  promedio_curso: number
  total_alumnos: number
  alumnos_completados: number
  aprobados: number
  reprobados: number
  analisis_rendimiento: string
  comparacion_historica: string
  fortalezas_curso: string[]
  areas_oportunidad: string[]
  preguntas_dificiles: string[]
  patrones_errores_comunes: string[]
  plan_accion: {
    acciones_inmediatas: string[]
    temas_reforzar: string[]
    metodologias_sugeridas: string[]
    recursos_recomendados: string[]
  }
  recomendaciones_alumnos: string[]
  alertas: string[]
  tendencia: "mejorando" | "estable" | "preocupante"
  error?: string
}

export default function ReporteGlobalPage({
  params,
}: {
  params: { id: string; evaluacionId: string }
}) {
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id)
  const evaluacionId = Number.parseInt(params.evaluacionId)

  const [reporte, setReporte] = useState<ReporteGlobal | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchReporteGlobal = async () => {
      try {
        const response = await fetch(
          `${config.apiUrl}/evaluaciones/${evaluacionId}/reporte-global`
        )

        if (!response.ok) {
          throw new Error("Error al cargar el reporte global")
        }

        const data = await response.json()

        if (data.error) {
          setError(data.error)
        } else {
          setReporte(data)
        }
      } catch (err) {
        console.error("Error al cargar reporte global:", err)
        setError("No se pudo cargar el reporte global. Por favor, intenta nuevamente.")
      } finally {
        setLoading(false)
      }
    }

    fetchReporteGlobal()
  }, [evaluacionId])

  const handleBack = () => {
    router.push(`/asignaturas/${asignaturaId}/evaluaciones/${evaluacionId}`)
  }

  const getTendenciaIcon = (tendencia: string) => {
    switch (tendencia) {
      case "mejorando":
        return <TrendingUp className="w-5 h-5 text-green-600" />
      case "preocupante":
        return <TrendingDown className="w-5 h-5 text-red-600" />
      default:
        return <Minus className="w-5 h-5 text-yellow-600" />
    }
  }

  const getTendenciaColor = (tendencia: string) => {
    switch (tendencia) {
      case "mejorando":
        return "bg-green-50 border-green-200 text-green-800"
      case "preocupante":
        return "bg-red-50 border-red-200 text-red-800"
      default:
        return "bg-yellow-50 border-yellow-200 text-yellow-800"
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-slate-600">Generando reporte global del curso...</p>
            <p className="text-sm text-slate-500 mt-2">Esto puede tomar unos momentos</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !reporte) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <div className="flex-1 p-6">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-4 mb-6">
              <Button onClick={handleBack} variant="outline" className="p-2 text-foreground border-border hover:bg-accent">
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-3xl font-bold text-slate-700">Reporte Global del Curso</h1>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
              <p className="text-red-800">{error}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <div className="flex-1 p-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <Button onClick={handleBack} variant="outline" className="p-2 text-foreground border-border hover:bg-accent">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-slate-700">📊 Reporte Global del Curso</h1>
              <p className="text-slate-600 mt-1">{reporte.evaluacion_nombre}</p>
            </div>
          </div>

          {/* Alertas (si existen) */}
          {reporte.alertas && reporte.alertas.length > 0 && (
            <div className="bg-orange-50 border border-orange-300 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-bold text-orange-900 mb-2">Alertas</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {reporte.alertas.map((alerta, index) => (
                      <li key={index} className="text-orange-800 text-sm">{alerta}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Estadísticas principales */}
          <div id="estadisticas-section" className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-blue-500">
              <p className="text-sm text-slate-600">Promedio del Curso</p>
              <p className="text-3xl font-bold text-blue-600">{reporte.promedio_curso.toFixed(1)}</p>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-green-500">
              <p className="text-sm text-slate-600">Aprobados</p>
              <p className="text-3xl font-bold text-green-600">{reporte.aprobados}</p>
              <p className="text-xs text-slate-500">
                {((reporte.aprobados / reporte.alumnos_completados) * 100).toFixed(1)}%
              </p>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-red-500">
              <p className="text-sm text-slate-600">Reprobados</p>
              <p className="text-3xl font-bold text-red-600">{reporte.reprobados}</p>
              <p className="text-xs text-slate-500">
                {((reporte.reprobados / reporte.alumnos_completados) * 100).toFixed(1)}%
              </p>
            </div>
            <div className={`rounded-lg shadow-sm p-4 border-2 ${getTendenciaColor(reporte.tendencia)}`}>
              <p className="text-sm font-medium mb-2">Tendencia</p>
              <div className="flex items-center gap-2">
                {getTendenciaIcon(reporte.tendencia)}
                <p className="font-bold capitalize">{reporte.tendencia}</p>
              </div>
            </div>
          </div>

          {/* Resumen ejecutivo */}
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-bold text-slate-800 mb-4">Resumen Ejecutivo</h2>
            <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{reporte.resumen_ejecutivo}</p>
          </div>

          {/* Análisis de rendimiento */}
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-bold text-slate-800 mb-4">Análisis de Rendimiento</h2>
            <p className="text-slate-700 leading-relaxed mb-4 whitespace-pre-wrap">{reporte.analisis_rendimiento}</p>

            {reporte.comparacion_historica && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                <h3 className="font-semibold text-blue-900 mb-2">Comparación Histórica</h3>
                <p className="text-blue-800 text-sm whitespace-pre-wrap">{reporte.comparacion_historica}</p>
              </div>
            )}
          </div>

          {/* Dos columnas: Fortalezas y Áreas de oportunidad */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Fortalezas */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-green-700 mb-4">✓ Fortalezas del Curso</h2>
              <ul className="space-y-2">
                {reporte.fortalezas_curso.map((fortaleza, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-green-600 mt-1">•</span>
                    <span className="text-slate-700">{fortaleza}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Áreas de oportunidad */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-orange-700 mb-4">⚠ Áreas de Oportunidad</h2>
              <ul className="space-y-2">
                {reporte.areas_oportunidad.map((area, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-orange-600 mt-1">•</span>
                    <span className="text-slate-700">{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Preguntas difíciles y patrones de errores */}
          {(reporte.preguntas_dificiles.length > 0 || reporte.patrones_errores_comunes.length > 0) && (
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <h2 className="text-xl font-bold text-slate-800 mb-4">Análisis de Dificultades</h2>

              {reporte.preguntas_dificiles.length > 0 && (
                <div className="mb-4">
                  <h3 className="font-semibold text-slate-700 mb-2">Preguntas con Mayor Dificultad:</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {reporte.preguntas_dificiles.map((pregunta, index) => (
                      <li key={index} className="text-slate-600 text-sm">{pregunta}</li>
                    ))}
                  </ul>
                </div>
              )}

              {reporte.patrones_errores_comunes.length > 0 && (
                <div>
                  <h3 className="font-semibold text-slate-700 mb-2">Patrones de Errores Comunes:</h3>
                  <ul className="list-disc list-inside space-y-1">
                    {reporte.patrones_errores_comunes.map((patron, index) => (
                      <li key={index} className="text-slate-600 text-sm">{patron}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Plan de acción */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg shadow-sm p-6 mb-6 border border-blue-200">
            <h2 className="text-xl font-bold text-blue-900 mb-4">🎯 Plan de Acción Recomendado</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-blue-800 mb-3">Acciones Inmediatas:</h3>
                <ul className="space-y-2">
                  {reporte.plan_accion.acciones_inmediatas.map((accion, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">→</span>
                      <span className="text-slate-700 text-sm">{accion}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-blue-800 mb-3">Temas a Reforzar:</h3>
                <ul className="space-y-2">
                  {reporte.plan_accion.temas_reforzar.map((tema, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">→</span>
                      <span className="text-slate-700 text-sm">{tema}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-blue-800 mb-3">Metodologías Sugeridas:</h3>
                <ul className="space-y-2">
                  {reporte.plan_accion.metodologias_sugeridas.map((metodologia, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">→</span>
                      <span className="text-slate-700 text-sm">{metodologia}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-semibold text-blue-800 mb-3">Recursos Recomendados:</h3>
                <ul className="space-y-2">
                  {reporte.plan_accion.recursos_recomendados.map((recurso, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">→</span>
                      <span className="text-slate-700 text-sm">{recurso}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Recomendaciones para alumnos */}
          {reporte.recomendaciones_alumnos.length > 0 && (
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <h2 className="text-xl font-bold text-slate-800 mb-4">💡 Recomendaciones para los Alumnos</h2>
              <ul className="space-y-2">
                {reporte.recomendaciones_alumnos.map((recomendacion, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-blue-600 mt-1">•</span>
                    <span className="text-slate-700">{recomendacion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Información de participación */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="text-sm text-slate-600 text-center">
              <p>
                <strong>Participación:</strong> {reporte.alumnos_completados} de {reporte.total_alumnos} alumnos completaron la evaluación
                ({((reporte.alumnos_completados / reporte.total_alumnos) * 100).toFixed(1)}%)
              </p>
              <p className="mt-1 text-xs">
                Reporte generado el {new Date().toLocaleDateString('es-CL')} a las {new Date().toLocaleTimeString('es-CL')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
