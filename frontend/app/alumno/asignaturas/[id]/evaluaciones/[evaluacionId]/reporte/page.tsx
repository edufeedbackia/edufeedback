"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Header from "@/components/header"
import MathRenderer from "@/components/math-renderer"
import { config } from "@/lib/config"

interface Reporte {
  nota: number
  puntaje_porcentaje: number
  fortalezas: string[]
  areas_mejora: string[]
  patrones_errores: string[]
  progreso_observado: string
  recomendaciones_estudio: string[]
  ejercicios_recomendados: string[]
  retroalimentacion_general: string
}

interface ReporteData {
  evaluacion_id: number
  alumno_id: number
  evaluacion_nombre: string
  alumno_nombre: string
  fecha: string
  hora: string
  nota: number
  respuestas_alumno: string
  reporte: Reporte
}

export default function ReporteEvaluacionPage({
  params,
}: {
  params: { id: string; evaluacionId: string }
}) {
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id)
  const evaluacionId = Number.parseInt(params.evaluacionId)

  const [reporteData, setReporteData] = useState<ReporteData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchReporte = async () => {
      try {
        // Obtener el ID del alumno
        const correo = "alumno.test@estudiantes.uv.cl"
        const alumnoRes = await fetch(`${config.apiUrl}/alumnos/correo/${encodeURIComponent(correo)}`)

        if (!alumnoRes.ok) {
          throw new Error("No se pudo obtener información del alumno")
        }

        const alumnoData = await alumnoRes.json()

        // Obtener el reporte
        const reporteRes = await fetch(
          `${config.apiUrl}/evaluaciones/${evaluacionId}/reporte/${alumnoData.id}`
        )

        if (reporteRes.ok) {
          const data = await reporteRes.json()
          setReporteData(data)
        }
      } catch (error) {
        console.error("Error al cargar reporte:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchReporte()
  }, [evaluacionId])

  const formatFecha = (fecha: string) => {
    const [year, month, day] = fecha.split('-')
    return `${day}/${month}/${year}`
  }

  const getNotaColor = (nota: number) => {
    if (nota >= 6.5) return "text-green-600"
    if (nota >= 5.0) return "text-blue-600"
    if (nota >= 4.0) return "text-yellow-600"
    return "text-red-600"
  }

  const getNotaLabel = (nota: number) => {
    if (nota >= 6.5) return "Excelente"
    if (nota >= 5.0) return "Bueno"
    if (nota >= 4.0) return "Aprobado"
    return "Reprobado"
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header showUserIcon={true} />
        <div className="flex items-center justify-center h-96">
          <p className="text-slate-600">Cargando reporte...</p>
        </div>
      </div>
    )
  }

  if (!reporteData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header showUserIcon={true} />
        <div className="flex items-center justify-center h-96">
          <p className="text-slate-600">Reporte no encontrado</p>
        </div>
      </div>
    )
  }

  const { reporte } = reporteData

  return (
    <div className="min-h-screen bg-gray-50">
      <Header showUserIcon={true} />

      <div className="container mx-auto px-4 py-6 max-w-5xl">
        {/* Header del reporte */}
        <div className="mb-6">
          <button
            onClick={() => router.push(`/alumno/asignaturas/${asignaturaId}`)}
            className="text-blue-600 hover:text-blue-700 mb-4 inline-flex items-center"
          >
            ← Volver a la asignatura
          </button>

          <h1 className="text-3xl font-bold text-slate-800 mb-2">
            Reporte de Evaluación
          </h1>
          <h2 className="text-xl text-slate-600 mb-4">{reporteData.evaluacion_nombre}</h2>
          <div className="flex gap-6 text-sm text-slate-600">
            <span>
              <strong>Fecha:</strong> {formatFecha(reporteData.fecha)}
            </span>
            <span>
              <strong>Hora:</strong> {reporteData.hora}
            </span>
          </div>
        </div>

        {/* Nota principal */}
        <div className="bg-white rounded-lg border border-gray-200 p-8 mb-6 text-center">
          <p className="text-slate-600 text-lg mb-2">Tu nota final</p>
          <div className={`text-6xl font-bold mb-2 ${getNotaColor(reporteData.nota)}`}>
            {reporteData.nota}
          </div>
          <p className={`text-xl font-semibold ${getNotaColor(reporteData.nota)}`}>
            {getNotaLabel(reporteData.nota)}
          </p>
          {reporte.puntaje_porcentaje > 0 && (
            <p className="text-slate-500 mt-2">
              Puntaje: {reporte.puntaje_porcentaje}%
            </p>
          )}
        </div>

        {/* Retroalimentación general */}
        {reporte.retroalimentacion_general && (
          <div className="bg-blue-50 rounded-lg border border-blue-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-blue-900 mb-3">
              📝 Retroalimentación General
            </h3>
            <MathRenderer
              content={reporte.retroalimentacion_general}
              className="text-slate-700 leading-relaxed"
            />
          </div>
        )}

        {/* Fortalezas */}
        {reporte.fortalezas && reporte.fortalezas.length > 0 && (
          <div className="bg-green-50 rounded-lg border border-green-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-green-900 mb-3">
              ✅ Fortalezas Identificadas
            </h3>
            <ul className="space-y-2">
              {reporte.fortalezas.map((fortaleza, index) => (
                <li key={index} className="flex items-start">
                  <span className="text-green-600 mr-2">•</span>
                  <MathRenderer content={fortaleza} className="text-slate-700 flex-1" />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Áreas de mejora */}
        {reporte.areas_mejora && reporte.areas_mejora.length > 0 && (
          <div className="bg-yellow-50 rounded-lg border border-yellow-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-yellow-900 mb-3">
              📈 Áreas de Mejora
            </h3>
            <ul className="space-y-2">
              {reporte.areas_mejora.map((area, index) => (
                <li key={index} className="flex items-start">
                  <span className="text-yellow-600 mr-2">•</span>
                  <MathRenderer content={area} className="text-slate-700 flex-1" />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Patrones de errores */}
        {reporte.patrones_errores && reporte.patrones_errores.length > 0 && (
          <div className="bg-orange-50 rounded-lg border border-orange-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-orange-900 mb-3">
              🔍 Patrones de Errores Detectados
            </h3>
            <ul className="space-y-2">
              {reporte.patrones_errores.map((patron, index) => (
                <li key={index} className="flex items-start">
                  <span className="text-orange-600 mr-2">•</span>
                  <MathRenderer content={patron} className="text-slate-700 flex-1" />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Progreso observado */}
        {reporte.progreso_observado && (
          <div className="bg-purple-50 rounded-lg border border-purple-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-purple-900 mb-3">
              📊 Progreso Observado
            </h3>
            <MathRenderer
              content={reporte.progreso_observado}
              className="text-slate-700 leading-relaxed"
            />
          </div>
        )}

        {/* Recomendaciones de estudio */}
        {reporte.recomendaciones_estudio && reporte.recomendaciones_estudio.length > 0 && (
          <div className="bg-indigo-50 rounded-lg border border-indigo-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-indigo-900 mb-3">
              💡 Recomendaciones de Estudio
            </h3>
            <ul className="space-y-2">
              {reporte.recomendaciones_estudio.map((recomendacion, index) => (
                <li key={index} className="flex items-start">
                  <span className="text-indigo-600 mr-2">•</span>
                  <MathRenderer content={recomendacion} className="text-slate-700 flex-1" />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Ejercicios recomendados */}
        {reporte.ejercicios_recomendados && reporte.ejercicios_recomendados.length > 0 && (
          <div className="bg-teal-50 rounded-lg border border-teal-200 p-6 mb-6">
            <h3 className="text-lg font-semibold text-teal-900 mb-3">
              🎯 Ejercicios Prácticos Recomendados
            </h3>
            <ul className="space-y-2">
              {reporte.ejercicios_recomendados.map((ejercicio, index) => (
                <li key={index} className="flex items-start">
                  <span className="text-teal-600 mr-2">•</span>
                  <MathRenderer content={ejercicio} className="text-slate-700 flex-1" />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Botón de acción */}
        <div className="flex justify-center mt-8">
          <button
            onClick={() => router.push(`/alumno/asignaturas/${asignaturaId}`)}
            className="px-8 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
          >
            Volver a Mis Evaluaciones
          </button>
        </div>
      </div>
    </div>
  )
}
