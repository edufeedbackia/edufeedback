"use client"
import { useParams, useRouter } from "next/navigation"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Header } from "@/components/header"
import { ArrowLeft, FileSpreadsheet, FileText, Send, Loader2 } from "lucide-react"
import { config } from "@/lib/config"

interface Asignatura {
  id: number
  nombre: string
  codigo: string | null
  descripcion: string | null
  seccion: string | null
  carrera: string | null
}

type Message = {
  role: "user" | "assistant"
  content: string
}

export default function AgregarEvaluacionPage() {
  const params = useParams()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)

  const [asignatura, setAsignatura] = useState<Asignatura | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputMessage, setInputMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isEnabling, setIsEnabling] = useState(false)
  const [isGeneratingAnswers, setIsGeneratingAnswers] = useState(false)
  const [generatedQuestions, setGeneratedQuestions] = useState("")
  const [generatedAnswers, setGeneratedAnswers] = useState("")
  const [evaluacionNombre, setEvaluacionNombre] = useState("Evaluación 1")
  const [fecha, setFecha] = useState("")
  const [hora, setHora] = useState("")
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Cargar datos de la asignatura desde el backend
  useEffect(() => {
    const fetchAsignatura = async () => {
      try {
        const response = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}`)
        if (response.ok) {
          const data = await response.json()
          setAsignatura(data)
        } else {
          console.error("Error al cargar asignatura")
        }
      } catch (error) {
        console.error("Error al cargar asignatura:", error)
      }
    }

    fetchAsignatura()
  }, [asignaturaId])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  if (!asignatura) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-slate-600">Cargando asignatura...</p>
      </div>
    )
  }

  const handleBack = () => {
    router.push(`/asignaturas/${asignaturaId}`)
  }

  const handleCancel = () => {
    router.push(`/asignaturas/${asignaturaId}`)
  }

  // Función para extraer solo la evaluación del texto completo
  const extractEvaluation = (text: string): string => {
    // Patrones que indican el inicio de una evaluación
    const patterns = [
      /(?:^|\n)(?:Evaluación|EVALUACIÓN|Evaluacion)[:\s]/i,
      /(?:^|\n)(?:Pregunta|PREGUNTA)\s*[1I][\s:.)/]/i,
      /(?:^|\n)(?:1\s*[.:\-)\]])/,
      /(?:^|\n)(?:I\s*[.:\-)\]])/,
      /(?:^|\n)(?:Ítem|ÍTEM|Item|ITEM)\s*[1I][\s:.)/]/i,
    ]

    // Frases conversacionales comunes del RAG que queremos eliminar del inicio
    const conversationalPhrases = [
      /^(?:Claro|Por supuesto|Entendido|Perfecto|Muy bien|De acuerdo)[,\s]/i,
      /^(?:He generado|Aquí está|A continuación|Te presento)[,\s]/i,
      /^(?:Basándome en|Según|De acuerdo a|Considerando)[,\s]/i,
    ]

    // Patrones que indican el final de la evaluación (inicio de sugerencias/comentarios)
    const endPatterns = [
      /\n{2,}(?:Si necesitas|Si deseas|Si quieres|¿Necesitas|¿Deseas|¿Quieres)/i,
      /\n{2,}(?:Puedo|Podemos|Puedes)/i,
      /\n{2,}(?:¿Te gustaría|¿Quieres que|¿Necesitas que)/i,
      /\n{2,}(?:Nota:|NOTA:|Notas:|NOTAS:)/i,
      /\n{2,}(?:Sugerencias:|SUGERENCIAS:|Recomendaciones:|RECOMENDACIONES:)/i,
      /\n{2,}(?:Avísame|Dime|Indícame|Házmelo saber)/i,
      /\n{2,}(?:Esta evaluación|Este examen|Estas preguntas)/i,
    ]

    let cleanedText = text

    // Buscar el patrón de inicio de evaluación
    for (const pattern of patterns) {
      const match = cleanedText.match(pattern)
      if (match && match.index !== undefined) {
        // Extraer desde donde comienza el patrón
        cleanedText = cleanedText.substring(match.index).trim()
        break
      }
    }

    // Eliminar frases conversacionales del inicio
    for (const phrase of conversationalPhrases) {
      cleanedText = cleanedText.replace(phrase, '').trim()
    }

    // Buscar y eliminar texto después de las sugerencias/comentarios finales
    for (const endPattern of endPatterns) {
      const match = cleanedText.match(endPattern)
      if (match && match.index !== undefined) {
        // Cortar el texto hasta donde comienzan las sugerencias
        cleanedText = cleanedText.substring(0, match.index).trim()
        break
      }
    }

    return cleanedText
  }

  const handleHabilitarEvaluacion = async () => {
    if (!generatedQuestions) {
      alert("No hay evaluación generada para habilitar")
      return
    }

    if (!generatedAnswers) {
      alert("Por favor espera a que se generen las respuestas correctas o agrégalas manualmente")
      return
    }

    if (!evaluacionNombre || !fecha || !hora) {
      alert("Por favor completa todos los campos: título, fecha y hora")
      return
    }

    setIsEnabling(true)

    try {
      const response = await fetch(`${config.apiUrl}/evaluaciones/habilitar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre: evaluacionNombre,
          fecha: fecha,
          hora: hora,
          asignatura_id: asignaturaId,
          contenido: generatedQuestions,
          respuestas_correctas: generatedAnswers,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || "Error al habilitar evaluación")
      }

      const data = await response.json()
      console.log("Evaluación habilitada:", data)

      // Mostrar mensaje de éxito
      alert(`¡Evaluación habilitada exitosamente!\n\nAsignada a ${data.alumnos_asignados} estudiantes`)

      // Redirigir de vuelta a la página de la asignatura
      router.push(`/asignaturas/${asignaturaId}`)
    } catch (error) {
      console.error("Error al habilitar evaluación:", error)
      alert(`Error: ${error instanceof Error ? error.message : "No se pudo habilitar la evaluación"}`)
    } finally {
      setIsEnabling(false)
    }
  }

  const handleDownloadPDF = () => {
    if (!generatedQuestions) return

    // Crear un elemento temporal para imprimir
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    // HTML del documento PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Evaluación - ${asignatura?.nombre}</title>
          <style>
            @page {
              margin: 2cm;
            }
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              padding: 20px;
            }
            .header {
              border-bottom: 2px solid #2563eb;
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
            .evaluation-title {
              font-size: 18px;
              font-weight: bold;
              color: #1e40af;
              margin: 20px 0 15px 0;
            }
            .content {
              white-space: pre-wrap;
              font-size: 12px;
              line-height: 1.8;
            }
            @media print {
              body {
                padding: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${asignatura?.nombre} - ${asignatura?.seccion}</h1>
            <p><strong>Carrera:</strong> ${asignatura?.carrera}</p>
            <p><strong>Fecha:</strong> ${new Date().toLocaleDateString('es-CL')}</p>
          </div>
          <div class="evaluation-title">Evaluación Generada</div>
          <div class="content">${generatedQuestions.replace(/\n/g, '<br>')}</div>
        </body>
      </html>
    `

    // Escribir el contenido en la nueva ventana
    printWindow.document.write(htmlContent)
    printWindow.document.close()

    // Esperar a que cargue y luego imprimir
    printWindow.onload = () => {
      printWindow.print()
      // Cerrar la ventana después de imprimir (opcional)
      // printWindow.close()
    }
  }

  const sendMessageToN8N = async (message: string) => {
    setIsLoading(true)
    setMessages((prev) => [...prev, { role: "user", content: message }])
    setInputMessage("")

    try {
      // Usar el proxy del backend para evitar problemas de CORS
      const response = await fetch(`${config.apiUrl}/n8n/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId: sessionId,
          chatInput: message,
        }),
      })

      if (!response.ok) {
        throw new Error(`Error al comunicarse con n8n: ${response.status}`)
      }

      const data = await response.json()
      console.log("Respuesta de n8n:", data)

      // Extraer la respuesta del asistente - n8n chatTrigger devuelve el output en diferentes formatos
      const assistantMessage = data.output || data.response || data.text || data.message || JSON.stringify(data)

      setMessages((prev) => [...prev, { role: "assistant", content: assistantMessage }])

      // Actualizar las preguntas generadas en el preview
      // Aplicar filtro para extraer solo la evaluación (sin texto conversacional)
      const cleanedEvaluation = extractEvaluation(assistantMessage)
      setGeneratedQuestions(cleanedEvaluation)

      // Automáticamente generar respuestas correctas
      if (cleanedEvaluation) {
        await generateCorrectAnswers(cleanedEvaluation)
      }
    } catch (error) {
      console.error("Error:", error)
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Error al comunicarse con el servidor. Por favor intenta nuevamente." },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const generateCorrectAnswers = async (questions: string) => {
    setIsGeneratingAnswers(true)
    try {
      const response = await fetch(`${config.apiUrl}/n8n/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId: sessionId,
          chatInput: `Ahora genera las respuestas correctas para la evaluación anterior. Sigue el mismo formato de numeración y proporciona las respuestas completas y detalladas.`,
        }),
      })

      if (!response.ok) {
        throw new Error(`Error al generar respuestas: ${response.status}`)
      }

      const data = await response.json()
      const answersMessage = data.output || data.response || data.text || data.message || JSON.stringify(data)

      // Agregar mensaje del asistente con las respuestas
      setMessages((prev) => [...prev,
        { role: "user", content: "Genera las respuestas correctas" },
        { role: "assistant", content: answersMessage }
      ])

      // Limpiar y guardar las respuestas
      const cleanedAnswers = extractEvaluation(answersMessage)
      setGeneratedAnswers(cleanedAnswers)
    } catch (error) {
      console.error("Error al generar respuestas:", error)
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Error al generar las respuestas. Por favor inténtalo manualmente." },
      ])
    } finally {
      setIsGeneratingAnswers(false)
    }
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputMessage.trim() && !isLoading) {
      sendMessageToN8N(inputMessage.trim())
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <main className="flex-1 p-8">
        <div className="flex items-center gap-4 mb-8">
          <Button onClick={handleBack} variant="ghost" className="p-2 hover:bg-slate-100">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-4xl font-bold text-slate-800">{asignatura.nombre} &gt; Crear Evaluación</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Columna izquierda - Formulario */}
          <div className="bg-white rounded-lg border-2 border-blue-200 p-6">
            <div className="space-y-6">
              {/* Título de la evaluación */}
              <div>
                <label className="block text-slate-700 font-medium mb-2">Título de la evaluación:</label>
                <Input
                  value={evaluacionNombre}
                  onChange={(e) => setEvaluacionNombre(e.target.value)}
                  className="w-full"
                  autoComplete="off"
                />
              </div>

              {/* Fecha y Hora */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium mb-2">Fecha de la evaluación:</label>
                  <Input
                    type="date"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full"
                    autoComplete="off"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-2">Hora de la evaluación:</label>
                  <Input
                    type="time"
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                    className="w-full"
                    autoComplete="off"
                  />
                </div>
              </div>

              {/* ChatBot Section */}
              <div>
                <label className="block text-slate-700 font-medium mb-4">ChatBot:</label>
                <div className="bg-gray-50 rounded-lg p-4 mb-4 h-96 overflow-y-auto flex flex-col">
                  {messages.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center space-y-4">
                        <p className="text-lg font-medium text-slate-800 italic">
                          ¡Bienvenido al ChatBot para crear evaluaciones!
                        </p>
                        <p className="text-slate-600 italic">
                          Comienza la conversación para generar una evaluación.
                          <br />
                          Puedes darme instrucciones sobre el tipo de preguntas,
                          <br />
                          cantidad, temas específicos, etc.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-lg px-4 py-2 ${
                              msg.role === "user"
                                ? "bg-blue-600 text-white"
                                : "bg-white text-slate-800 border border-slate-200"
                            }`}
                          >
                            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                          </div>
                        </div>
                      ))}
                      {isLoading && (
                        <div className="flex justify-start">
                          <div className="bg-white text-slate-800 border border-slate-200 rounded-lg px-4 py-2">
                            <Loader2 className="w-5 h-5 animate-spin" />
                          </div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>
                  )}
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <Input
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Escribe tu mensaje aquí..."
                    className="flex-1"
                    disabled={isLoading}
                  />
                  <Button type="submit" disabled={isLoading || !inputMessage.trim()} className="bg-blue-600 hover:bg-blue-700">
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            </div>
          </div>

          {/* Columna derecha - Preview con dos columnas */}
          <div className="bg-white rounded-lg border-2 border-blue-200 p-6 relative">
            <div className="absolute top-4 right-4 flex gap-2">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" disabled={!generatedQuestions}>
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Exportar a Excel
              </Button>
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
                disabled={!generatedQuestions}
                onClick={handleDownloadPDF}
              >
                <FileText className="w-4 h-4 mr-2" />
                Descargar PDF
              </Button>
            </div>

            <div className="mt-12 h-full min-h-[400px] overflow-y-auto">
              {generatedQuestions ? (
                <div className="grid grid-cols-2 gap-4">
                  {/* Columna de Preguntas */}
                  <div className="border-r border-gray-200 pr-4">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 sticky top-0 bg-white pb-2">
                      📝 Preguntas de la Evaluación
                    </h3>
                    <div className="whitespace-pre-wrap text-slate-700 leading-relaxed text-sm">
                      {generatedQuestions}
                    </div>
                  </div>

                  {/* Columna de Respuestas */}
                  <div className="pl-4">
                    <h3 className="text-lg font-bold text-blue-800 mb-4 sticky top-0 bg-white pb-2">
                      ✅ Respuestas Correctas (Pauta)
                    </h3>
                    {isGeneratingAnswers ? (
                      <div className="flex items-center justify-center h-32">
                        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                        <span className="ml-2 text-slate-600">Generando respuestas...</span>
                      </div>
                    ) : generatedAnswers ? (
                      <textarea
                        value={generatedAnswers}
                        onChange={(e) => setGeneratedAnswers(e.target.value)}
                        className="w-full h-full min-h-[300px] p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm whitespace-pre-wrap font-mono"
                        placeholder="Las respuestas correctas aparecerán aquí. Puedes editarlas si es necesario."
                      />
                    ) : (
                      <div className="text-slate-500 italic text-sm">
                        Las respuestas correctas se generarán automáticamente...
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="transform rotate-12 text-6xl font-bold text-gray-300 text-center leading-tight">
                    PREVIEW DE LA
                    <br />
                    EVALUACIÓN
                    <br />
                    GENERADA
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-4">
          <Button
            onClick={handleCancel}
            variant="outline"
            className="border-red-500 text-red-500 hover:bg-red-50 bg-transparent"
          >
            Cancelar
          </Button>
          <Button
            onClick={handleHabilitarEvaluacion}
            className="bg-blue-600 hover:bg-blue-700 text-white"
            disabled={!generatedQuestions || isEnabling}
          >
            {isEnabling ? "Habilitando..." : "Habilitar Evaluación"}
          </Button>
        </div>
      </main>

      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Universidad de Valparaíso</p>
        </div>
      </footer>
    </div>
  )
}
