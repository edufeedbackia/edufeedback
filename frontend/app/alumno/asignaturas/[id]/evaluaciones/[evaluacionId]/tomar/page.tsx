"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Header from "@/components/header"
import { useToast } from "@/components/toast"
import { config } from "@/lib/config"

interface Evaluacion {
  id: number
  nombre: string
  fecha: string
  hora: string
  contenido: string
  asignatura_id: number
}

interface Asignatura {
  id: number
  nombre: string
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
        }
      } catch (error) {
        console.error("Error al cargar datos:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [asignaturaId, evaluacionId])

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

    // Validar que se haya escrito algo en las respuestas
    const respuestaCompleta = respuestas["respuesta_completa"] || ""

    if (!respuestaCompleta.trim()) {
      showToast("Por favor escribe tus respuestas antes de enviar", "warning")
      return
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
              <strong>Hora:</strong> {evaluacion.hora}
            </span>
          </div>
        </div>

        {/* Instrucciones */}
        <div className="bg-blue-600 text-white p-6 rounded-lg mb-6">
          <h2 className="text-lg font-semibold mb-3">Instrucciones</h2>
          <p className="leading-relaxed">
            Lee cuidadosamente cada pregunta y proporciona tu respuesta en el campo de texto correspondiente.
            Asegúrate de responder todas las preguntas antes de enviar la evaluación. Una vez enviada, no podrás modificar tus respuestas.
          </p>
        </div>

        {/* Formulario de evaluación */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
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
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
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
