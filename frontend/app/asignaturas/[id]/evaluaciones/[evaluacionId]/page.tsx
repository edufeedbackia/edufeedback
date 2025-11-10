"use client"
import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { ArrowLeft } from "lucide-react"
import MathRenderer from "@/components/math-renderer"
import { config } from "@/lib/config"

interface Alumno {
  id: number
  nombre: string
  correo: string
  nota: number | null
  completada: number
}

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
  asignatura_id: number
  nombre: string
  fecha: string
  hora: string
  contenido?: string
  respuestas_correctas?: string
}

export default function EvaluacionDetailPage() {
  const params = useParams()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)
  const evaluacionId = Number.parseInt(params.evaluacionId as string)

  const [asignatura, setAsignatura] = useState<Asignatura | null>(null)
  const [evaluacion, setEvaluacion] = useState<Evaluacion | null>(null)
  const [alumnos, setAlumnos] = useState<Alumno[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editedAnswers, setEditedAnswers] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Obtener datos de la asignatura
        const asignaturaRes = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}`)
        if (asignaturaRes.ok) {
          const asignaturaData = await asignaturaRes.json()
          setAsignatura(asignaturaData)
        }

        // Obtener datos de la evaluación con contenido completo
        const evaluacionRes = await fetch(`${config.apiUrl}/evaluaciones/${evaluacionId}/contenido`)
        if (evaluacionRes.ok) {
          const evaluacionData = await evaluacionRes.json()
          setEvaluacion(evaluacionData)
          setEditedAnswers(evaluacionData.respuestas_correctas || "")
        }

        // Obtener alumnos con su estado en la evaluación
        const alumnosRes = await fetch(`${config.apiUrl}/evaluaciones/${evaluacionId}/alumnos`)
        if (alumnosRes.ok) {
          const alumnosData = await alumnosRes.json()
          setAlumnos(alumnosData)
        }
      } catch (error) {
        console.error("Error al cargar datos:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [asignaturaId, evaluacionId])

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-600">Cargando...</p>
        </div>
      </div>
    )
  }

  if (!asignatura || !evaluacion) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-slate-600">No se encontró la asignatura o evaluación</p>
        </div>
      </div>
    )
  }

  const handleBack = () => {
    router.push(`/asignaturas/${asignaturaId}`)
  }

  const handleVerReporte = (alumnoId: number, alumnoNombre: string, nota: number | null) => {
    router.push(
      `/asignaturas/${asignaturaId}/evaluaciones/${evaluacionId}/reporte/${alumnoId}?nota=${nota ?? 'N/A'}&nombre=${encodeURIComponent(alumnoNombre)}`,
    )
  }

  const getNotaDisplay = (alumno: Alumno) => {
    if (alumno.completada === 0) {
      return { text: "Por rendir", color: "text-gray-500" }
    }
    if (alumno.nota === null) {
      return { text: "N/A", color: "text-gray-500" }
    }
    const nota = alumno.nota
    if (nota >= 4.0) {
      return { text: nota.toFixed(1), color: "text-blue-600" }
    } else {
      return { text: nota.toFixed(1), color: "text-red-600" }
    }
  }

  const handleEditarPauta = () => {
    setShowEditModal(true)
  }

  const handleCerrarModal = () => {
    setShowEditModal(false)
    setEditedAnswers(evaluacion?.respuestas_correctas || "")
  }

  const handleGuardarRespuestas = async () => {
    if (!editedAnswers.trim()) {
      alert("Las respuestas no pueden estar vacías")
      return
    }

    setIsSaving(true)

    try {
      const response = await fetch(`${config.apiUrl}/evaluaciones/${evaluacionId}/respuestas`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          respuestas_correctas: editedAnswers,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || "Error al actualizar respuestas")
      }

      // Actualizar el estado local
      if (evaluacion) {
        setEvaluacion({ ...evaluacion, respuestas_correctas: editedAnswers })
      }

      alert("¡Respuestas correctas actualizadas exitosamente!")
      setShowEditModal(false)
    } catch (error) {
      console.error("Error al guardar respuestas:", error)
      alert(`Error: ${error instanceof Error ? error.message : "No se pudo actualizar las respuestas"}`)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <div className="flex-1 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button onClick={handleBack} variant="ghost" className="p-2 hover:bg-slate-100">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-3xl font-bold text-slate-700">
              {asignatura.nombre} &gt; {evaluacion.nombre}
            </h1>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Título de la evaluación:</label>
              <input
                type="text"
                value={evaluacion.nombre}
                className="w-full px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                readOnly
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Fecha de la evaluación:</label>
              <input
                type="text"
                value={evaluacion.fecha}
                className="w-full px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                readOnly
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Hora de la evaluación:</label>
              <input
                type="text"
                value={evaluacion.hora}
                className="w-full px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                readOnly
              />
            </div>
          </div>

          {/* Botón para editar pauta de corrección */}
          <div className="mb-6 flex justify-end">
            <Button
              onClick={handleEditarPauta}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              📝 Editar Pauta de Corrección
            </Button>
          </div>

          <div className="bg-white rounded-lg shadow-sm overflow-hidden">
            <div className="bg-slate-600 text-white px-6 py-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="font-medium">Nombre de Alumno(a)</div>
                <div className="font-medium text-center">Nota</div>
                <div className="font-medium text-center">Reporte Asociado</div>
              </div>
            </div>
            <div className="divide-y divide-gray-200">
              {alumnos.length === 0 ? (
                <div className="px-6 py-8 text-center text-slate-500">
                  No hay alumnos inscritos en esta asignatura
                </div>
              ) : (
                alumnos.map((alumno) => {
                  const notaDisplay = getNotaDisplay(alumno)
                  return (
                    <div key={alumno.id} className="px-6 py-4 hover:bg-gray-50">
                      <div className="grid grid-cols-3 gap-4 items-center">
                        <div className="text-slate-700">{alumno.nombre}</div>
                        <div className={`text-center font-medium ${notaDisplay.color}`}>
                          {notaDisplay.text}
                        </div>
                        <div className="text-center">
                          <Button
                            onClick={() => handleVerReporte(alumno.id, alumno.nombre, alumno.nota)}
                            variant="outline"
                            size="sm"
                            className="border-blue-500 text-blue-600 hover:bg-blue-50"
                            disabled={alumno.completada === 0}
                          >
                            Ver Reporte
                          </Button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal para editar respuestas correctas */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header del modal */}
            <div className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold">Editar Pauta de Corrección</h2>
              <button
                onClick={handleCerrarModal}
                className="text-white hover:text-gray-200 text-2xl font-bold"
                disabled={isSaving}
              >
                ×
              </button>
            </div>

            {/* Contenido del modal */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-2 gap-6">
                {/* Columna de preguntas (solo lectura) */}
                <div className="border-r border-gray-200 pr-6">
                  <h3 className="text-lg font-bold text-slate-800 mb-4">📝 Preguntas de la Evaluación</h3>
                  <div className="bg-gray-50 p-4 rounded-md border border-gray-200 max-h-[500px] overflow-y-auto">
                    <MathRenderer
                      content={evaluacion?.contenido || "No hay preguntas disponibles"}
                      className="text-sm text-slate-700"
                    />
                  </div>
                </div>

                {/* Columna de respuestas (editable) */}
                <div className="pl-6">
                  <h3 className="text-lg font-bold text-blue-800 mb-4">✅ Respuestas Correctas (Pauta)</h3>
                  <div className="space-y-4">
                    {/* Textarea editable */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Editor:</label>
                      <textarea
                        value={editedAnswers}
                        onChange={(e) => setEditedAnswers(e.target.value)}
                        className="w-full h-[240px] p-4 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm font-mono"
                        placeholder="Escribe o edita las respuestas correctas aquí..."
                        disabled={isSaving}
                      />
                    </div>

                    {/* Vista previa con fórmulas renderizadas */}
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Vista previa (con fórmulas):</label>
                      <div className="bg-blue-50 p-4 rounded-md border border-blue-200 max-h-[240px] overflow-y-auto">
                        <MathRenderer
                          content={editedAnswers || "La vista previa aparecerá aquí..."}
                          className="text-sm text-slate-700"
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Estas respuestas se usarán como referencia para la corrección automática.
                  </p>
                </div>
              </div>
            </div>

            {/* Footer del modal */}
            <div className="bg-gray-50 px-6 py-4 flex justify-end gap-3 border-t border-gray-200">
              <Button
                onClick={handleCerrarModal}
                variant="outline"
                className="border-gray-300"
                disabled={isSaving}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleGuardarRespuestas}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                disabled={isSaving}
              >
                {isSaving ? "Guardando..." : "Guardar Cambios"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
