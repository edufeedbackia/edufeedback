"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import Header from "@/components/header"
import { useToast } from "@/components/toast"
import { config } from "@/lib/config"

interface Evaluacion {
  id: number
  nombre: string
  fecha: string
  hora: string
  hora_termino?: string
  contenido: string
  asignatura_id: number
  timestamp_inicio?: number
  timestamp_termino?: number
}

interface Asignatura {
  id: number
  nombre: string
}

interface Pregunta {
  numero: number
  texto: string
  tipo: "alternativa" | "desarrollo"
  opciones?: string[]
}

export default function TomarEvaluacionPage({
  params,
}: {
  params: { id: string; evaluacionId: string }
}) {
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id)
  const evaluacionId = Number.parseInt(params.evaluacionId)
  const { showToast } = useToast()

  const [evaluacion, setEvaluacion] = useState<Evaluacion | null>(null)
  const [asignatura, setAsignatura] = useState<Asignatura | null>(null)
  const [respuestas, setRespuestas] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [preguntas, setPreguntas] = useState<Pregunta[]>([])
  const [esEstructurada, setEsEstructurada] = useState(false)
  const [tiempoRestante, setTiempoRestante] = useState<string>("")
  const [evaluacionDisponible, setEvaluacionDisponible] = useState<boolean>(false)
  const [evaluacionExpirada, setEvaluacionExpirada] = useState<boolean>(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Obtener datos de la asignatura
        const asignaturaRes = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}`)
        if (asignaturaRes.ok) {
          const asignaturaData = await asignaturaRes.json()
          setAsignatura(asignaturaData)
        }

        // Obtener contenido de la evaluación
        const evaluacionRes = await fetch(`${config.apiUrl}/evaluaciones/${evaluacionId}/contenido`)
        if (evaluacionRes.ok) {
          const evaluacionData = await evaluacionRes.json()
          setEvaluacion(evaluacionData)

          // Intentar parsear el contenido como JSON estructurado
          try {
            const contenidoParsed = JSON.parse(evaluacionData.contenido)
            if (contenidoParsed.preguntas && Array.isArray(contenidoParsed.preguntas)) {
              setPreguntas(contenidoParsed.preguntas)
              setEsEstructurada(true)
            }
          } catch {
            // Si no es JSON válido, es evaluación en formato texto plano (antigua)
            setEsEstructurada(false)
          }
        }
      } catch (error) {
        console.error("Error al cargar datos:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [asignaturaId, evaluacionId])

  // Efecto para verificar disponibilidad y tiempo restante
  useEffect(() => {
    if (!evaluacion) return

    let autoEnviado = false

    const verificarDisponibilidad = () => {
      // Obtener hora actual del navegador (en milisegundos)
      const ahora = Date.now()

      // Usar timestamps del servidor (en hora de Chile) si están disponibles
      // Esto garantiza sincronización correcta independiente de la zona horaria del cliente
      let timestampInicio: number
      let timestampTermino: number | null = null

      if (evaluacion.timestamp_inicio) {
        // Usar timestamps del servidor (preferido)
        timestampInicio = evaluacion.timestamp_inicio
        timestampTermino = evaluacion.timestamp_termino || null
      } else {
        // Fallback: construir desde fecha/hora (interpretando como hora local)
        const fechaHoraInicio = new Date(evaluacion.fecha + 'T' + evaluacion.hora)
        timestampInicio = fechaHoraInicio.getTime()

        if (evaluacion.hora_termino) {
          const fechaHoraTermino = new Date(evaluacion.fecha + 'T' + evaluacion.hora_termino)
          timestampTermino = fechaHoraTermino.getTime()
        }
      }

      // Verificar si la evaluación está disponible
      if (ahora < timestampInicio) {
        setEvaluacionDisponible(false)
        setEvaluacionExpirada(false)

        // Calcular tiempo hasta el inicio
        const diffMs = timestampInicio - ahora
        const diffHoras = Math.floor(diffMs / (1000 * 60 * 60))
        const diffMinutos = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
        const diffSegundos = Math.floor((diffMs % (1000 * 60)) / 1000)

        setTiempoRestante(`Disponible en: ${diffHoras}h ${diffMinutos}m ${diffSegundos}s`)
      } else if (timestampTermino && ahora >= timestampTermino) {
        setEvaluacionDisponible(false)
        setEvaluacionExpirada(true)
        setTiempoRestante("Evaluación finalizada")

        // Si el usuario está tomando la evaluación y se acabó el tiempo, enviar automáticamente
        if (!submitting && !autoEnviado) {
          autoEnviado = true
          showToast("El tiempo de la evaluación ha finalizado. Enviando respuestas...", "warning")
          handleEnviar()
        }
      } else {
        setEvaluacionDisponible(true)
        setEvaluacionExpirada(false)

        // Calcular tiempo restante
        if (timestampTermino) {
          const diffMs = timestampTermino - ahora
          const diffHoras = Math.floor(diffMs / (1000 * 60 * 60))
          const diffMinutos = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
          const diffSegundos = Math.floor((diffMs % (1000 * 60)) / 1000)

          setTiempoRestante(`Tiempo restante: ${diffHoras}h ${diffMinutos}m ${diffSegundos}s`)
        } else {
          setTiempoRestante("Sin límite de tiempo")
        }
      }
    }

    // Verificar inmediatamente
    verificarDisponibilidad()

    // Actualizar cada segundo
    intervalRef.current = setInterval(verificarDisponibilidad, 1000)

    // Limpiar intervalo al desmontar
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [evaluacion, submitting, showToast])

  const handleRespuestaMultiple = (pregunta: string, opcion: string) => {
    setRespuestas((prev) => ({
      ...prev,
      [pregunta]: opcion,
    }))
  }

  const handleRespuestaAbierta = (pregunta: string, texto: string) => {
    setRespuestas((prev) => ({
      ...prev,
      [pregunta]: texto,
    }))
  }

  const handleEnviar = async () => {
    if (submitting) return

    // Validar según el tipo de evaluación
    if (esEstructurada) {
      // Validar que todas las preguntas hayan sido respondidas
      const preguntasSinResponder = preguntas.filter(p => !respuestas[p.numero.toString()] || !respuestas[p.numero.toString()].trim())

      if (preguntasSinResponder.length > 0) {
        showToast(
          `Por favor responde todas las preguntas. Faltan: ${preguntasSinResponder.map(p => p.numero).join(", ")}`,
          "warning"
        )
        return
      }
    } else {
      // Validación para evaluaciones en formato texto plano (antiguas)
      const respuestaCompleta = respuestas["respuesta_completa"] || ""
      if (!respuestaCompleta.trim()) {
        showToast("Por favor escribe tus respuestas antes de enviar", "warning")
        return
      }
    }

    setSubmitting(true)

    try {
      // Obtener el ID del alumno desde localStorage
      const correo = localStorage.getItem("userEmail")

      if (!correo) {
        showToast("No se encontró el email del usuario", "error")
        setSubmitting(false)
        return
      }

      const alumnoRes = await fetch(`${config.apiUrl}/alumnos/correo/${encodeURIComponent(correo)}`)

      if (!alumnoRes.ok) {
        throw new Error("No se pudo obtener información del alumno")
      }

      const alumnoData = await alumnoRes.json()

      // Enviar respuestas al backend
      const response = await fetch(`${config.apiUrl}/evaluaciones/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          alumno_id: alumnoData.id,
          evaluacion_id: evaluacionId,
          respuestas: JSON.stringify(respuestas),
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || "Error al enviar evaluación")
      }

      const data = await response.json()

      // Mostrar mensaje de éxito con la nota
      showToast(`¡Evaluación enviada! Tu nota es: ${data.nota}`, "success")

      // Pequeño delay antes de redirigir al reporte
      setTimeout(() => {
        router.push(`/alumno/asignaturas/${asignaturaId}/evaluaciones/${evaluacionId}/reporte`)
      }, 1000)
    } catch (error) {
      console.error("Error al enviar evaluación:", error)
      showToast(`Error: ${error instanceof Error ? error.message : "No se pudo enviar la evaluación"}`, "error")
    } finally {
      setSubmitting(false)
    }
  }

  const formatFecha = (fecha: string) => {
    const [year, month, day] = fecha.split('-')
    return `${day}/${month}/${year}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header showUserIcon={true} />
        <div className="flex items-center justify-center h-96">
          <p className="text-slate-600">Cargando evaluación...</p>
        </div>
      </div>
    )
  }

  if (!evaluacion || !asignatura) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header showUserIcon={true} />
        <div className="flex items-center justify-center h-96">
          <p className="text-slate-600">Evaluación no encontrada</p>
        </div>
      </div>
    )
  }

  // Si la evaluación no está disponible o expiró
  if (!evaluacionDisponible) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header showUserIcon={true} />
        <div className="container mx-auto px-4 py-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-700 mb-2">
              {asignatura.nombre} {">"} {evaluacion.nombre}
            </h1>
            <div className="flex gap-6 text-sm text-slate-600">
              <span>
                <strong>Fecha:</strong> {formatFecha(evaluacion.fecha)}
              </span>
              <span>
                <strong>Hora de inicio:</strong> {evaluacion.hora}
              </span>
              {evaluacion.hora_termino && (
                <span>
                  <strong>Hora de término:</strong> {evaluacion.hora_termino}
                </span>
              )}
            </div>
          </div>

          <div className={`${evaluacionExpirada ? 'bg-red-100 border-red-300' : 'bg-yellow-100 border-yellow-300'} border-2 rounded-lg p-8 text-center`}>
            <div className="text-6xl mb-4">
              {evaluacionExpirada ? '⏱️' : '🕐'}
            </div>
            <h2 className={`text-2xl font-bold mb-4 ${evaluacionExpirada ? 'text-red-700' : 'text-yellow-700'}`}>
              {evaluacionExpirada ? 'Evaluación Finalizada' : 'Evaluación No Disponible'}
            </h2>
            <p className={`text-lg mb-4 ${evaluacionExpirada ? 'text-red-600' : 'text-yellow-600'}`}>
              {tiempoRestante}
            </p>
            {evaluacionExpirada && (
              <p className="text-slate-600">
                El tiempo límite para esta evaluación ha expirado.
              </p>
            )}
            <button
              onClick={() => router.push(`/alumno/asignaturas/${asignaturaId}`)}
              className="mt-6 px-6 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-colors"
            >
              Volver a la asignatura
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header showUserIcon={true} />

      <div className="container mx-auto px-4 py-6">
        {/* Breadcrumb */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-700 mb-2">
            {asignatura.nombre} {">"} {evaluacion.nombre}
          </h1>
          <div className="flex gap-6 text-sm text-slate-600">
            <span>
              <strong>Fecha:</strong> {formatFecha(evaluacion.fecha)}
            </span>
            <span>
              <strong>Hora de inicio:</strong> {evaluacion.hora}
            </span>
            {evaluacion.hora_termino && (
              <span>
                <strong>Hora de término:</strong> {evaluacion.hora_termino}
              </span>
            )}
          </div>
        </div>

        {/* Temporizador */}
        {tiempoRestante && (
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-4 rounded-lg mb-6 text-center shadow-lg">
            <div className="flex items-center justify-center gap-3">
              <span className="text-2xl">⏰</span>
              <span className="text-xl font-bold">{tiempoRestante}</span>
            </div>
          </div>
        )}

        {/* Instrucciones */}
        <div className="bg-primary text-primary-foreground p-6 rounded-lg mb-6">
          <h2 className="text-lg font-semibold mb-3">Instrucciones</h2>
          <p className="leading-relaxed">
            Lee cuidadosamente cada pregunta y proporciona tu respuesta en el campo de texto correspondiente.
            Asegúrate de responder todas las preguntas antes de enviar la evaluación. Una vez enviada, no podrás modificar tus respuestas.
          </p>
        </div>

        {/* Formulario de evaluación */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          {esEstructurada ? (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-800 mb-6">Preguntas de la Evaluación</h2>
              {preguntas.map((pregunta) => {
                const esCaso = pregunta.texto.startsWith("CASO:") || pregunta.texto.startsWith("SITUACIÓN:")
                const etiquetaPregunta = esCaso ? pregunta.texto.split(":")[0] : `Pregunta ${pregunta.numero}`
                const textoPregunta = esCaso ? pregunta.texto.substring(pregunta.texto.indexOf(":") + 1).trim() : pregunta.texto

                return (
                <div key={pregunta.numero} className="border border-gray-300 rounded-lg p-5 bg-gray-50">
                  <div className="mb-4">
                    <span className={`inline-block ${esCaso ? 'bg-purple-600' : 'bg-primary'} text-white px-3 py-1 rounded-full text-sm font-semibold mb-2`}>
                      {etiquetaPregunta}
                    </span>
                    <p className="text-slate-700 text-lg mt-2">{textoPregunta}</p>
                    <span className="inline-block mt-2 text-xs text-slate-500 italic">
                      {pregunta.tipo === "alternativa" ? "Selección múltiple" : "Desarrollo"}
                    </span>
                  </div>

                  {pregunta.tipo === "alternativa" ? (
                    <div className="space-y-2 bg-white p-4 rounded border border-blue-200">
                      <p className="text-sm font-medium text-slate-700 mb-3">Selecciona la opción correcta:</p>
                      {pregunta.opciones?.map((opcion, opcionIndex) => (
                        <label
                          key={opcionIndex}
                          className="flex items-start cursor-pointer p-3 rounded hover:bg-blue-50 transition-colors border border-transparent hover:border-blue-300"
                        >
                          <input
                            type="radio"
                            name={`pregunta-${pregunta.numero}`}
                            value={String.fromCharCode(65 + opcionIndex)}
                            checked={respuestas[pregunta.numero.toString()] === String.fromCharCode(65 + opcionIndex)}
                            onChange={(e) => handleRespuestaMultiple(pregunta.numero.toString(), e.target.value)}
                            className="mt-1 mr-3 flex-shrink-0"
                          />
                          <span className="text-slate-700">
                            <strong className="mr-2">{String.fromCharCode(65 + opcionIndex)})</strong>
                            {opcion}
                          </span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white p-4 rounded border border-green-200">
                      <p className="text-sm font-medium text-slate-700 mb-3">Escribe tu respuesta:</p>
                      <textarea
                        placeholder="Desarrolla tu respuesta aquí..."
                        value={respuestas[pregunta.numero.toString()] || ""}
                        onChange={(e) => handleRespuestaAbierta(pregunta.numero.toString(), e.target.value)}
                        className="w-full h-32 p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500 resize-none"
                      />
                    </div>
                  )}
                </div>
                )
              })}
            </div>
          ) : (
            <div className="space-y-8">
              <div className="whitespace-pre-wrap text-slate-700 leading-relaxed mb-6">
                <strong className="block mb-4 text-lg">Contenido de la Evaluación:</strong>
                {evaluacion.contenido}
              </div>

              <div className="border-t border-gray-200 pt-6">
                <h3 className="font-semibold text-slate-800 mb-4">Tus Respuestas:</h3>
                <textarea
                  placeholder="Escribe todas tus respuestas aquí (indica el número de pregunta antes de cada respuesta)..."
                  value={respuestas["respuesta_completa"] || ""}
                  onChange={(e) => handleRespuestaAbierta("respuesta_completa", e.target.value)}
                  className="w-full h-64 p-4 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none font-mono text-sm"
                />
              </div>
            </div>
          )}

          {/* Botones de acción */}
          <div className="flex justify-center gap-4 mt-8 pt-6 border-t border-gray-100">
            <button
              onClick={() => router.back()}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              disabled={submitting}
            >
              Cancelar
            </button>
            <button
              onClick={handleEnviar}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
              disabled={submitting}
            >
              {submitting ? "Enviando..." : "Enviar Evaluación"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
