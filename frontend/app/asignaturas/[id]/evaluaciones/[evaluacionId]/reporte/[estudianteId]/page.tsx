"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import Header from "@/components/header"
import MathRenderer from "@/components/math-renderer"
import { config } from "@/lib/config"

interface DetalleCorreccion {
  numero: number
  tipo: "alternativa" | "desarrollo"
  correcta: boolean
  puntaje_parcial: number
  puntaje_maximo: number
  respuesta_alumno: string
  respuesta_correcta: string
  retroalimentacion?: string
}

interface Reporte {
  nota: number
  puntaje_porcentaje: number
  puntaje_obtenido?: number
  puntaje_maximo?: number
  fortalezas: string[]
  areas_mejora: string[]
  patrones_errores: string[]
  progreso_observado: string
  recomendaciones_estudio: string[]
  ejercicios_recomendados: string[]
  retroalimentacion_general: string
  detalles_correccion?: DetalleCorreccion[]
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

interface Pregunta {
  numero: number
  texto: string
  tipo: "alternativa" | "desarrollo"
  opciones?: string[]
  respuesta_correcta?: string
}

export default function ReporteEstudiantePage({
  params,
}: {
  params: { id: string; evaluacionId: string; estudianteId: string }
}) {
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id)
  const evaluacionId = Number.parseInt(params.evaluacionId)
  const estudianteId = Number.parseInt(params.estudianteId)

  const [reporteData, setReporteData] = useState<ReporteData | null>(null)
  const [preguntas, setPreguntas] = useState<Pregunta[]>([])
  const [loading, setLoading] = useState(true)
  const [esEstructurada, setEsEstructurada] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Obtener el reporte del estudiante
        const reporteRes = await fetch(
          `${config.apiUrl}/evaluaciones/${evaluacionId}/reporte/${estudianteId}`
        )

        if (reporteRes.ok) {
          const data = await reporteRes.json()
          setReporteData(data)
        } else {
          console.error("No se pudo cargar el reporte")
        }

        // Obtener contenido de la evaluación (preguntas y respuestas correctas)
        const contenidoRes = await fetch(`${config.apiUrl}/evaluaciones/${evaluacionId}/contenido`)

        if (contenidoRes.ok) {
          const contenidoData = await contenidoRes.json()

          // Intentar parsear el contenido como JSON estructurado
          try {
            const contenidoParsed = JSON.parse(contenidoData.contenido)
            if (contenidoParsed.preguntas && Array.isArray(contenidoParsed.preguntas)) {
              setEsEstructurada(true)

              // Parsear respuestas correctas
              const respuestasCorrectasParsed = JSON.parse(contenidoData.respuestas_correctas || "{}")

              // Agregar respuesta correcta a cada pregunta
              const preguntasConRespuestas = contenidoParsed.preguntas.map((p: Pregunta) => ({
                ...p,
                respuesta_correcta: respuestasCorrectasParsed[p.numero.toString()] || ""
              }))

              setPreguntas(preguntasConRespuestas)
            }
          } catch (e) {
            // Si no es JSON válido, es evaluación en formato texto plano
            setEsEstructurada(false)
            console.error("Error al parsear contenido:", e)
          }
        }
      } catch (error) {
        console.error("Error al cargar datos:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [evaluacionId, estudianteId])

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
        <Header />
        <div className="flex items-center justify-center h-96">
          <p className="text-slate-600">Cargando reporte...</p>
        </div>
      </div>
    )
  }

  if (!reporteData) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center h-96">
          <p className="text-slate-600">Reporte no encontrado</p>
        </div>
      </div>
    )
  }

  const { reporte } = reporteData

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="container mx-auto px-4 py-6 max-w-5xl">
        {/* Header del reporte */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="text-blue-600 hover:text-blue-700 mb-4 inline-flex items-center"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver
          </button>

          <h1 className="text-3xl font-bold text-slate-800 mb-2">
            Reporte de Evaluación - {reporteData.alumno_nombre}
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
          <p className="text-slate-600 text-lg mb-2">Nota final del estudiante</p>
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
          {reporte.puntaje_obtenido !== undefined && reporte.puntaje_maximo !== undefined && (
            <p className="text-slate-600 mt-1 text-lg font-semibold">
              {reporte.puntaje_obtenido.toFixed(1)} / {reporte.puntaje_maximo.toFixed(1)} puntos
            </p>
          )}
        </div>

        {/* Comparación de Respuestas - PRIMERO */}
        {esEstructurada && preguntas.length > 0 && reporteData.respuestas_alumno && (() => {
          const respuestasAlumno = JSON.parse(reporteData.respuestas_alumno)

          return (
            <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
              <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                <span>📋</span>
                Revisión de Respuestas del Estudiante
              </h3>
              <p className="text-sm text-slate-600 mb-6">
                A continuación puedes ver las respuestas del estudiante comparadas con las respuestas correctas:
              </p>

              <div className="space-y-4">
                {preguntas.map((pregunta) => {
                  const respuestaAlumno = respuestasAlumno[pregunta.numero.toString()] || ""
                  const respuestaCorrecta = pregunta.respuesta_correcta || ""
                  const esCorrecta = pregunta.tipo === "alternativa"
                    ? respuestaAlumno.trim().toUpperCase() === respuestaCorrecta.trim().toUpperCase()
                    : null

                  const esCaso = pregunta.texto.startsWith("CASO:") || pregunta.texto.startsWith("SITUACIÓN:")
                  const etiqueta = esCaso ? pregunta.texto.split(":")[0] : `Pregunta ${pregunta.numero}`
                  const textoPregunta = esCaso
                    ? pregunta.texto.substring(pregunta.texto.indexOf(":") + 1).trim()
                    : pregunta.texto

                  // Obtener detalles de corrección si están disponibles
                  const detalleCorreccion = reporteData?.reporte.detalles_correccion?.find(
                    d => d.numero === pregunta.numero
                  )

                  return (
                    <div
                      key={pregunta.numero}
                      className={`border-l-4 ${esCorrecta === true ? 'border-green-500 bg-green-50' : esCorrecta === false ? 'border-red-500 bg-red-50' : 'border-blue-500 bg-blue-50'} rounded-lg p-5`}
                    >
                      {/* Encabezado de la pregunta */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className={`inline-block ${esCaso ? 'bg-purple-600' : 'bg-blue-600'} text-white px-3 py-1 rounded-full text-sm font-semibold`}>
                            {etiqueta}
                          </span>
                          {detalleCorreccion && detalleCorreccion.puntaje_parcial !== undefined && detalleCorreccion.puntaje_maximo !== undefined && (
                            <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-semibold border border-yellow-300">
                              {detalleCorreccion.puntaje_parcial.toFixed(1)} / {detalleCorreccion.puntaje_maximo.toFixed(1)} pts
                            </span>
                          )}
                        </div>
                        {esCorrecta !== null && (
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold ${esCorrecta ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
                            {esCorrecta ? '✓ Correcta' : '✗ Incorrecta'}
                          </span>
                        )}
                      </div>

                      {/* Texto de la pregunta */}
                      <div className="mb-4">
                        <MathRenderer content={textoPregunta} className="text-slate-700 font-medium" />
                        <p className="text-xs text-slate-500 mt-1 italic">
                          {pregunta.tipo === "alternativa" ? "Selección múltiple" : "Desarrollo"}
                        </p>
                      </div>

                      {/* Opciones (si es alternativa) */}
                      {pregunta.tipo === "alternativa" && pregunta.opciones && (
                        <div className="mb-4 ml-4">
                          {pregunta.opciones.map((opcion, idx) => {
                            const letra = String.fromCharCode(65 + idx)
                            const esRespuestaAlumno = letra === respuestaAlumno.trim().toUpperCase()
                            const esRespuestaCorrecta = letra === respuestaCorrecta.trim().toUpperCase()

                            return (
                              <div
                                key={idx}
                                className={`flex items-start gap-2 p-2 rounded mb-1 ${
                                  esRespuestaCorrecta ? 'bg-green-100 border border-green-300' :
                                  esRespuestaAlumno ? 'bg-red-100 border border-red-300' :
                                  'bg-white border border-gray-200'
                                }`}
                              >
                                <span className="font-bold text-slate-700">{letra})</span>
                                <span className="flex-1 text-slate-700">{opcion}</span>
                                {esRespuestaCorrecta && <span className="text-green-600 font-bold">✓ Correcta</span>}
                                {esRespuestaAlumno && !esRespuestaCorrecta && <span className="text-red-600 font-bold">Respuesta del estudiante</span>}
                              </div>
                            )
                          })}
                        </div>
                      )}

                      {/* Respuestas (texto) */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                        {/* Respuesta del estudiante */}
                        <div className={`p-4 rounded-lg border ${esCorrecta === false ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`}>
                          <p className="text-xs font-semibold text-slate-600 mb-2 uppercase">Respuesta del estudiante:</p>
                          {pregunta.tipo === "alternativa" ? (
                            <p className={`text-2xl font-bold ${esCorrecta ? 'text-green-600' : 'text-red-600'}`}>
                              {respuestaAlumno || "Sin respuesta"}
                            </p>
                          ) : (
                            <MathRenderer
                              content={respuestaAlumno || "Sin respuesta"}
                              className="text-slate-700 text-sm whitespace-pre-wrap"
                            />
                          )}
                        </div>

                        {/* Respuesta correcta */}
                        <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                          <p className="text-xs font-semibold text-green-800 mb-2 uppercase">Respuesta correcta:</p>
                          {pregunta.tipo === "alternativa" ? (
                            <p className="text-2xl font-bold text-green-600">
                              {respuestaCorrecta}
                            </p>
                          ) : (
                            <MathRenderer
                              content={respuestaCorrecta}
                              className="text-slate-700 text-sm whitespace-pre-wrap"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })()}

        {/* Retroalimentación general - DESPUÉS */}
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
          <Button
            onClick={() => router.back()}
            className="px-8 py-3 bg-blue-600 text-white hover:bg-blue-700"
          >
            Volver a la Evaluación
          </Button>
        </div>
      </div>
    </div>
  )
}
