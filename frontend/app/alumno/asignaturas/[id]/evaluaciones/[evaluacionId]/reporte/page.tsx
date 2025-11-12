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
        // Obtener el ID del alumno desde localStorage
        const correo = localStorage.getItem("userEmail")

        if (!correo) {
          console.error("No se encontró el email del usuario")
          setLoading(false)
          return
        }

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

  const handleDownloadPDF = () => {
    if (!reporteData) return

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const { reporte } = reporteData

    // Helper para convertir arrays en HTML con viñetas
    const arrayToHTML = (items: string[]) => {
      if (!items || items.length === 0) return ''
      return `<ul style="margin: 10px 0; padding-left: 20px;">
        ${items.map(item => `<li style="margin: 8px 0;">${item}</li>`).join('')}
      </ul>`
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Reporte de Evaluación - ${reporteData.alumno_nombre}</title>
          <style>
            @page {
              margin: 2cm;
            }
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              padding: 20px;
              max-width: 800px;
              margin: 0 auto;
            }
            .header {
              border-bottom: 3px solid #2563eb;
              padding-bottom: 15px;
              margin-bottom: 25px;
            }
            .header h1 {
              color: #1e40af;
              font-size: 24px;
              margin: 0 0 10px 0;
            }
            .header p {
              margin: 5px 0;
              color: #64748b;
              font-size: 14px;
            }
            .nota-principal {
              text-align: center;
              margin: 30px 0;
              padding: 30px;
              background: #f8fafc;
              border-radius: 8px;
              border: 2px solid #e2e8f0;
            }
            .nota-valor {
              font-size: 48px;
              font-weight: bold;
              color: ${reporteData.nota >= 6.5 ? '#16a34a' : reporteData.nota >= 5.0 ? '#2563eb' : reporteData.nota >= 4.0 ? '#eab308' : '#dc2626'};
              margin: 10px 0;
            }
            .nota-label {
              font-size: 18px;
              font-weight: 600;
              color: ${reporteData.nota >= 6.5 ? '#16a34a' : reporteData.nota >= 5.0 ? '#2563eb' : reporteData.nota >= 4.0 ? '#eab308' : '#dc2626'};
            }
            .section {
              margin: 25px 0;
              padding: 20px;
              border-radius: 8px;
              page-break-inside: avoid;
            }
            .section-title {
              font-size: 16px;
              font-weight: bold;
              margin-bottom: 12px;
            }
            .section-content {
              font-size: 13px;
              line-height: 1.8;
            }
            .bg-blue { background: #dbeafe; border-left: 4px solid #2563eb; }
            .bg-green { background: #dcfce7; border-left: 4px solid #16a34a; }
            .bg-yellow { background: #fef9c3; border-left: 4px solid #eab308; }
            .bg-orange { background: #fed7aa; border-left: 4px solid #f97316; }
            .bg-purple { background: #e9d5ff; border-left: 4px solid #9333ea; }
            .bg-indigo { background: #ddd6fe; border-left: 4px solid #6366f1; }
            .bg-teal { background: #ccfbf1; border-left: 4px solid #14b8a6; }
            ul {
              margin: 10px 0;
              padding-left: 20px;
            }
            li {
              margin: 8px 0;
            }
            @media print {
              body {
                padding: 0;
              }
              .section {
                page-break-inside: avoid;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Reporte de Evaluación</h1>
            <p><strong>Estudiante:</strong> ${reporteData.alumno_nombre}</p>
            <p><strong>Evaluación:</strong> ${reporteData.evaluacion_nombre}</p>
            <p><strong>Fecha:</strong> ${formatFecha(reporteData.fecha)} - ${reporteData.hora}</p>
          </div>

          <div class="nota-principal">
            <p style="margin: 0; color: #64748b;">Tu nota final</p>
            <div class="nota-valor">${reporteData.nota}</div>
            <div class="nota-label">${getNotaLabel(reporteData.nota)}</div>
            ${reporte.puntaje_porcentaje > 0 ? `<p style="margin-top: 10px; color: #64748b;">Puntaje: ${reporte.puntaje_porcentaje}%</p>` : ''}
          </div>

          ${reporte.retroalimentacion_general ? `
            <div class="section bg-blue">
              <div class="section-title">📝 Retroalimentación General</div>
              <div class="section-content">${reporte.retroalimentacion_general.replace(/\n/g, '<br>')}</div>
            </div>
          ` : ''}

          ${reporte.fortalezas && reporte.fortalezas.length > 0 ? `
            <div class="section bg-green">
              <div class="section-title">✅ Fortalezas Identificadas</div>
              <div class="section-content">${arrayToHTML(reporte.fortalezas)}</div>
            </div>
          ` : ''}

          ${reporte.areas_mejora && reporte.areas_mejora.length > 0 ? `
            <div class="section bg-yellow">
              <div class="section-title">📈 Áreas de Mejora</div>
              <div class="section-content">${arrayToHTML(reporte.areas_mejora)}</div>
            </div>
          ` : ''}

          ${reporte.patrones_errores && reporte.patrones_errores.length > 0 ? `
            <div class="section bg-orange">
              <div class="section-title">🔍 Patrones de Errores Detectados</div>
              <div class="section-content">${arrayToHTML(reporte.patrones_errores)}</div>
            </div>
          ` : ''}

          ${reporte.progreso_observado ? `
            <div class="section bg-purple">
              <div class="section-title">📊 Progreso Observado</div>
              <div class="section-content">${reporte.progreso_observado.replace(/\n/g, '<br>')}</div>
            </div>
          ` : ''}

          ${reporte.recomendaciones_estudio && reporte.recomendaciones_estudio.length > 0 ? `
            <div class="section bg-indigo">
              <div class="section-title">💡 Recomendaciones de Estudio</div>
              <div class="section-content">${arrayToHTML(reporte.recomendaciones_estudio)}</div>
            </div>
          ` : ''}

          ${reporte.ejercicios_recomendados && reporte.ejercicios_recomendados.length > 0 ? `
            <div class="section bg-teal">
              <div class="section-title">🎯 Ejercicios Prácticos Recomendados</div>
              <div class="section-content">${arrayToHTML(reporte.ejercicios_recomendados)}</div>
            </div>
          ` : ''}

          <div style="margin-top: 40px; padding-top: 20px; border-top: 2px solid #e2e8f0; text-align: center; color: #94a3b8; font-size: 12px;">
            <p>Universidad de Valparaíso - Sistema de Evaluaciones</p>
            <p>Generado el ${new Date().toLocaleDateString('es-CL')} a las ${new Date().toLocaleTimeString('es-CL')}</p>
          </div>
        </body>
      </html>
    `

    printWindow.document.write(htmlContent)
    printWindow.document.close()

    printWindow.onload = () => {
      printWindow.print()
    }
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

        {/* Botones de acción */}
        <div className="flex justify-center gap-4 mt-8">
          <button
            onClick={handleDownloadPDF}
            className="px-8 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Descargar PDF
          </button>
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
