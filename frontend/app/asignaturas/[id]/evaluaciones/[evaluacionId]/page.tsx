"use client"
import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { ArrowLeft } from "lucide-react"
import MathRenderer from "@/components/math-renderer"
import { config } from "@/lib/config"
import { useConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/components/toast"
import { useAutoTutorial } from "@/lib/hooks/use-auto-tutorial"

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
  hora_termino?: string
  contenido?: string
  respuestas_correctas?: string
}

export default function EvaluacionDetailPage() {
  const params = useParams()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)
  const evaluacionId = Number.parseInt(params.evaluacionId as string)
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  const { showToast } = useToast()

  const [asignatura, setAsignatura] = useState<Asignatura | null>(null)
  const [evaluacion, setEvaluacion] = useState<Evaluacion | null>(null)
  const [alumnos, setAlumnos] = useState<Alumno[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editedAnswers, setEditedAnswers] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isEditingInfo, setIsEditingInfo] = useState(false)
  const [editedNombre, setEditedNombre] = useState("")
  const [editedFecha, setEditedFecha] = useState("")
  const [editedHoraInicio, setEditedHoraInicio] = useState("")
  const [editedHoraTermino, setEditedHoraTermino] = useState("")

  // Activar tutorial automáticamente en la primera visita
  useAutoTutorial("reportes", {
    enabled: !loading && alumnos.length > 0,
    delay: 1500,
  })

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
          // Inicializar campos editables
          setEditedNombre(evaluacionData.nombre || "")
          setEditedFecha(evaluacionData.fecha || "")
          // Convertir HH:MM:SS a HH:MM para inputs de tipo time
          setEditedHoraInicio(evaluacionData.hora ? evaluacionData.hora.substring(0, 5) : "")
          setEditedHoraTermino(evaluacionData.hora_termino ? evaluacionData.hora_termino.substring(0, 5) : "")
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

  const handleVerReporteGlobal = () => {
    router.push(
      `/asignaturas/${asignaturaId}/evaluaciones/${evaluacionId}/reporte-global`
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
      showToast("Las respuestas no pueden estar vacías", "warning")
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

      showToast("¡Respuestas correctas actualizadas exitosamente!", "success")
      setShowEditModal(false)
    } catch (error) {
      console.error("Error al guardar respuestas:", error)
      showToast(`Error: ${error instanceof Error ? error.message : "No se pudo actualizar las respuestas"}`, "error")
    } finally {
      setIsSaving(false)
    }
  }

  const handleEliminarEvaluacion = async () => {
    if (!evaluacion) return

    // Contar cuántos alumnos han completado la evaluación
    const alumnosCompletados = alumnos.filter(a => a.completada === 1).length

    // Confirmación antes de eliminar
    const confirmar = await confirm(
      `Esta acción eliminará la evaluación "${evaluacion.nombre}", todas las notas y respuestas de ${alumnosCompletados} alumnos, y todo el contenido. Esta acción NO se puede deshacer.`,
      {
        title: '¿Eliminar Evaluación?',
        variant: 'danger',
        confirmText: 'Sí, eliminar',
        cancelText: 'Cancelar'
      }
    )

    if (!confirmar) return

    setIsDeleting(true)

    try {
      const response = await fetch(`${config.apiUrl}/evaluaciones/${evaluacionId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Error al eliminar la evaluación")
      }

      showToast("Evaluación eliminada exitosamente", "success")

      // Redirigir a la página de la asignatura
      router.push(`/asignaturas/${asignaturaId}`)
    } catch (error) {
      console.error("Error al eliminar evaluación:", error)
      showToast("Error al eliminar la evaluación. Por favor, intenta nuevamente.", "error")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleEditarInfo = () => {
    setIsEditingInfo(true)
  }

  const handleCancelarEdicionInfo = () => {
    // Restaurar valores originales
    if (evaluacion) {
      setEditedNombre(evaluacion.nombre)
      setEditedFecha(evaluacion.fecha)
      // Convertir HH:MM:SS a HH:MM
      setEditedHoraInicio(evaluacion.hora ? evaluacion.hora.substring(0, 5) : "")
      setEditedHoraTermino(evaluacion.hora_termino ? evaluacion.hora_termino.substring(0, 5) : "")
    }
    setIsEditingInfo(false)
  }

  const handleGuardarInfo = async () => {
    if (!editedNombre.trim()) {
      showToast("El nombre de la evaluación no puede estar vacío", "warning")
      return
    }

    if (!editedFecha || !editedHoraInicio || !editedHoraTermino) {
      showToast("Todos los campos de fecha y hora son obligatorios", "warning")
      return
    }

    setIsSaving(true)

    try {
      // Convertir HH:MM a HH:MM:SS para el backend
      const horaInicioConSegundos = editedHoraInicio.includes(':') && editedHoraInicio.split(':').length === 2
        ? `${editedHoraInicio}:00`
        : editedHoraInicio
      const horaTerminoConSegundos = editedHoraTermino.includes(':') && editedHoraTermino.split(':').length === 2
        ? `${editedHoraTermino}:00`
        : editedHoraTermino

      const response = await fetch(`${config.apiUrl}/evaluaciones/${evaluacionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre: editedNombre,
          fecha: editedFecha,
          hora: horaInicioConSegundos,
          hora_termino: horaTerminoConSegundos,
          asignatura_id: asignaturaId,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || "Error al actualizar evaluación")
      }

      const updatedEvaluacion = await response.json()

      // Actualizar el estado local
      setEvaluacion(updatedEvaluacion)
      setIsEditingInfo(false)
      showToast("¡Evaluación actualizada exitosamente!", "success")
    } catch (error) {
      console.error("Error al guardar información:", error)
      showToast(`Error: ${error instanceof Error ? error.message : "No se pudo actualizar la evaluación"}`, "error")
    } finally {
      setIsSaving(false)
    }
  }

  const handleDescargarPDF = () => {
    if (!evaluacion || !asignatura) return

    let contenidoHTML = ""

    // Detectar si es evaluación estructurada (JSON) o texto plano
    let esEstructurada = false
    let preguntas: any[] = []

    try {
      const contenidoParsed = JSON.parse(evaluacion.contenido || "{}")
      if (contenidoParsed.preguntas && Array.isArray(contenidoParsed.preguntas)) {
        esEstructurada = true
        preguntas = contenidoParsed.preguntas
      }
    } catch {
      esEstructurada = false
    }

    if (esEstructurada) {
      // Generar HTML para evaluación estructurada
      contenidoHTML = preguntas.map((pregunta, index) => {
        const esCaso = pregunta.texto.startsWith("CASO:") || pregunta.texto.startsWith("SITUACIÓN:")
        const etiqueta = esCaso ? pregunta.texto.split(":")[0] : `Pregunta ${pregunta.numero}`
        const textoPregunta = esCaso ? pregunta.texto.substring(pregunta.texto.indexOf(":") + 1).trim() : pregunta.texto

        let preguntaHTML = `
          <div style="margin-bottom: 24px; page-break-inside: avoid;">
            <div style="background-color: ${esCaso ? '#7c3aed' : '#2563eb'}; color: white; padding: 8px 16px; border-radius: 8px; display: inline-block; margin-bottom: 12px; font-weight: 600; font-size: 14px;">
              ${etiqueta}
            </div>
            <p style="font-size: 16px; margin-bottom: 12px; line-height: 1.6;">${textoPregunta}</p>
            <p style="font-size: 12px; color: #64748b; font-style: italic; margin-bottom: 8px;">
              ${pregunta.tipo === "alternativa" ? "Selección múltiple" : "Desarrollo"}
            </p>
        `

        if (pregunta.tipo === "alternativa" && pregunta.opciones) {
          preguntaHTML += `<div style="margin-left: 20px; margin-top: 12px;">`
          pregunta.opciones.forEach((opcion: string, idx: number) => {
            const letra = String.fromCharCode(65 + idx)
            preguntaHTML += `
              <div style="margin-bottom: 8px; padding: 8px; background-color: #f8fafc; border-radius: 4px;">
                <strong>${letra})</strong> ${opcion}
              </div>
            `
          })
          preguntaHTML += `</div>`
        } else {
          preguntaHTML += `
            <div style="margin-top: 12px; padding: 12px; background-color: #f0fdf4; border: 1px solid #86efac; border-radius: 4px; min-height: 100px;">
              <p style="font-size: 12px; color: #15803d; margin-bottom: 8px;">Espacio para respuesta:</p>
              <div style="border-bottom: 1px solid #d1d5db; margin-bottom: 8px;"></div>
              <div style="border-bottom: 1px solid #d1d5db; margin-bottom: 8px;"></div>
              <div style="border-bottom: 1px solid #d1d5db;"></div>
            </div>
          `
        }

        preguntaHTML += `</div>`
        return preguntaHTML
      }).join("")
    } else {
      // Generar HTML para evaluación en formato texto plano
      contenidoHTML = `
        <div style="white-space: pre-wrap; line-height: 1.8; font-size: 14px; padding: 16px; background-color: #f8fafc; border-radius: 8px;">
          ${evaluacion.contenido}
        </div>
      `
    }

    // Generar el HTML completo del PDF
    const pdfHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${evaluacion.nombre}</title>
          <style>
            @media print {
              body { margin: 0; }
              .no-print { display: none; }
            }
            body {
              font-family: Arial, sans-serif;
              margin: 20px;
              color: #334155;
            }
            .header {
              text-align: center;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 3px solid #2563eb;
            }
            .header h1 {
              font-size: 24px;
              margin: 0;
              color: #1e40af;
            }
            .header h2 {
              font-size: 18px;
              margin: 8px 0;
              color: #475569;
            }
            .info-section {
              display: grid;
              grid-template-columns: 1fr 1fr 1fr;
              gap: 16px;
              margin-bottom: 24px;
              padding: 16px;
              background-color: #eff6ff;
              border-radius: 8px;
            }
            .info-item {
              font-size: 14px;
            }
            .info-item strong {
              color: #1e40af;
            }
            .instrucciones {
              background-color: #2563eb;
              color: white;
              padding: 16px;
              border-radius: 8px;
              margin-bottom: 24px;
            }
            .instrucciones h3 {
              margin: 0 0 12px 0;
              font-size: 16px;
            }
            .instrucciones p {
              margin: 0;
              line-height: 1.6;
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Universidad de Valparaíso</h1>
            <h2>${asignatura.nombre}</h2>
          </div>

          <div class="info-section">
            <div class="info-item">
              <strong>Evaluación:</strong> ${evaluacion.nombre}
            </div>
            <div class="info-item">
              <strong>Fecha:</strong> ${evaluacion.fecha}
            </div>
            <div class="info-item">
              <strong>Hora:</strong> ${evaluacion.hora}${evaluacion.hora_termino ? ` - ${evaluacion.hora_termino}` : ''}
            </div>
          </div>

          <div class="info-section">
            <div class="info-item">
              <strong>Nombre:</strong> _____________________________
            </div>
            <div class="info-item">
              <strong>RUT:</strong> _____________________________
            </div>
            <div class="info-item">
              <strong>Nota:</strong> _____________________________
            </div>
          </div>

          <div class="instrucciones">
            <h3>Instrucciones</h3>
            <p>
              Lee cuidadosamente cada pregunta y proporciona tu respuesta en el espacio correspondiente.
              Asegúrate de responder todas las preguntas antes de entregar la evaluación.
              ${esEstructurada ? "Para preguntas de alternativa, marca claramente tu respuesta." : ""}
            </p>
          </div>

          <div>
            ${contenidoHTML}
          </div>

          <div class="no-print" style="margin-top: 30px; text-align: center;">
            <button onclick="window.print()" style="padding: 12px 24px; background-color: #2563eb; color: white; border: none; border-radius: 6px; font-size: 16px; cursor: pointer;">
              Imprimir / Guardar como PDF
            </button>
            <button onclick="window.close()" style="padding: 12px 24px; background-color: #64748b; color: white; border: none; border-radius: 6px; font-size: 16px; cursor: pointer; margin-left: 12px;">
              Cerrar
            </button>
          </div>
        </body>
      </html>
    `

    // Abrir en nueva ventana y mostrar
    const ventana = window.open("", "_blank")
    if (ventana) {
      ventana.document.write(pdfHTML)
      ventana.document.close()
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

          <div className="bg-white p-6 rounded-lg shadow-sm mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-slate-700">Información de la Evaluación</h2>
              {!isEditingInfo ? (
                <Button
                  onClick={handleEditarInfo}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  ✏️ Editar Fecha/Hora
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    onClick={handleCancelarEdicionInfo}
                    variant="outline"
                    className="border-gray-300"
                    disabled={isSaving}
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleGuardarInfo}
                    className="bg-green-600 hover:bg-green-700 text-white"
                    disabled={isSaving}
                  >
                    {isSaving ? "Guardando..." : "💾 Guardar Cambios"}
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Título de la evaluación:</label>
                <input
                  type="text"
                  value={isEditingInfo ? editedNombre : evaluacion.nombre}
                  onChange={(e) => setEditedNombre(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                    isEditingInfo
                      ? 'border-purple-300 focus:ring-purple-500 bg-white'
                      : 'border-blue-300 focus:ring-blue-500 bg-gray-50'
                  }`}
                  readOnly={!isEditingInfo}
                  disabled={isSaving}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Fecha de la evaluación:</label>
                <input
                  type="date"
                  value={isEditingInfo ? editedFecha : evaluacion.fecha}
                  onChange={(e) => setEditedFecha(e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                    isEditingInfo
                      ? 'border-purple-300 focus:ring-purple-500 bg-white'
                      : 'border-blue-300 focus:ring-blue-500 bg-gray-50'
                  }`}
                  readOnly={!isEditingInfo}
                  disabled={isSaving}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Hora de inicio:</label>
                  <input
                    type="time"
                    value={isEditingInfo ? editedHoraInicio : (evaluacion.hora ? evaluacion.hora.substring(0, 5) : "")}
                    onChange={(e) => setEditedHoraInicio(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                      isEditingInfo
                        ? 'border-purple-300 focus:ring-purple-500 bg-white'
                        : 'border-blue-300 focus:ring-blue-500 bg-gray-50'
                    }`}
                    readOnly={!isEditingInfo}
                    disabled={isSaving}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Hora de término:</label>
                  <input
                    type="time"
                    value={isEditingInfo ? editedHoraTermino : (evaluacion.hora_termino ? evaluacion.hora_termino.substring(0, 5) : "")}
                    onChange={(e) => setEditedHoraTermino(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 ${
                      isEditingInfo
                        ? 'border-purple-300 focus:ring-purple-500 bg-white'
                        : 'border-blue-300 focus:ring-blue-500 bg-gray-50'
                    }`}
                    readOnly={!isEditingInfo}
                    disabled={isSaving}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Botones para editar pauta y descargar PDF */}
          <div className="mb-6 flex justify-between items-center">
            <Button
              onClick={handleEliminarEvaluacion}
              disabled={isDeleting}
              variant="destructive"
              className="px-6 py-3 rounded-lg font-medium"
            >
              {isDeleting ? "Eliminando..." : "🗑️ Eliminar Evaluación"}
            </Button>
            <div className="flex gap-3">
              <Button
                onClick={handleDescargarPDF}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                📄 Descargar PDF
              </Button>
              <Button
                onClick={handleEditarPauta}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                📝 Editar Pauta de Corrección
              </Button>
            </div>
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
                <>
                  {/* Fila de Evaluación Global */}
                  <div className="px-6 py-4 bg-blue-50 border-b-2 border-blue-300">
                    <div className="grid grid-cols-3 gap-4 items-center">
                      <div className="text-blue-900 font-bold flex items-center gap-2">
                        📊 Evaluación Global del Curso
                      </div>
                      <div className="text-center font-medium text-blue-700">
                        {alumnos.filter(a => a.completada === 1).length} de {alumnos.length} completadas
                      </div>
                      <div className="text-center">
                        <Button
                          onClick={handleVerReporteGlobal}
                          variant="outline"
                          size="sm"
                          className="border-blue-600 text-blue-700 hover:bg-blue-100 font-medium"
                          disabled={alumnos.filter(a => a.completada === 1).length === 0}
                        >
                          Ver Reporte Global
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Lista de alumnos */}
                  <div id="lista-estudiantes">
                    {alumnos.map((alumno) => {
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
                    })}
                  </div>
                </>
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

      {/* Dialog de confirmación */}
      {ConfirmDialogComponent}
    </div>
  )
}
