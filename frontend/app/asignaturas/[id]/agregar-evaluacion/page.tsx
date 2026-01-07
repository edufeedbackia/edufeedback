"use client"
import { useParams, useRouter } from "next/navigation"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Header } from "@/components/header"
import { ArrowLeft, FileSpreadsheet, FileText, Send, Loader2, ArrowRight, RefreshCw } from "lucide-react"
import { config } from "@/lib/config"
import { useToast } from "@/components/toast"
import { useAutoTutorial } from "@/lib/hooks/use-auto-tutorial"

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

type TipoPregunta = "alternativa" | "desarrollo"

interface Pregunta {
  numero: number
  texto: string
  tipo: TipoPregunta
  opciones?: string[]
  respuesta_correcta?: string
  puntaje?: number
}

export default function AgregarEvaluacionPage() {
  const params = useParams()
  const { showToast } = useToast()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)

  const [asignatura, setAsignatura] = useState<Asignatura | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputMessage, setInputMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isEnabling, setIsEnabling] = useState(false)
  const [isGeneratingAnswers, setIsGeneratingAnswers] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [lastPreviewContent, setLastPreviewContent] = useState<string>("")
  const [generatedQuestions, setGeneratedQuestions] = useState("")
  const [evaluacionNombre, setEvaluacionNombre] = useState("Evaluación 1")
  const [fecha, setFecha] = useState("")
  const [hora, setHora] = useState("")
  const [horaTermino, setHoraTermino] = useState("")
  const [sessionId] = useState(() => `session-${Date.now()}`)
  const [preguntas, setPreguntas] = useState<Pregunta[]>([])
  const [showConfiguracion, setShowConfiguracion] = useState(false)
  const [parseExitoso, setParseExitoso] = useState(false)
  const [mostrarEdicionManual, setMostrarEdicionManual] = useState(false)
  const [textoEvaluacionReferencia, setTextoEvaluacionReferencia] = useState("")
  const [jsonGenerado, setJsonGenerado] = useState("")
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Activar tutorial automáticamente en la primera visita
  useAutoTutorial("crear-evaluacion", {
    enabled: !!asignatura && showConfiguracion,
    delay: 1500,
  })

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

  const handleHabilitarEvaluacion = async () => {
    if (!generatedQuestions) {
      showToast("No hay evaluación generada para habilitar", "warning")
      return
    }

    if (!evaluacionNombre || !fecha || !hora || !horaTermino) {
      showToast("Por favor completa todos los campos: título, fecha, hora de inicio y hora de término", "warning")
      return
    }

    // Validar que la hora de término sea posterior a la hora de inicio (solo validación de formato)
    const [horaInicioH, horaInicioM] = hora.split(':').map(Number)
    const [horaTerminoH, horaTerminoM] = horaTermino.split(':').map(Number)
    const minutosInicio = horaInicioH * 60 + horaInicioM
    const minutosTermino = horaTerminoH * 60 + horaTerminoM

    if (minutosTermino <= minutosInicio) {
      showToast("La hora de término debe ser posterior a la hora de inicio", "error")
      return
    }

    // Validar que haya al menos una pregunta
    if (preguntas.length === 0) {
      showToast("Debes agregar al menos una pregunta antes de habilitar la evaluación", "warning")
      return
    }

    // Validar que todas las preguntas estén completas
    const preguntasIncompletas = preguntas.filter(p => {
      // Validar que tenga texto
      if (!p.texto || !p.texto.trim()) {
        return true
      }

      // Validar que tenga un puntaje válido
      if (!p.puntaje || p.puntaje <= 0) {
        return true
      }

      // Validar según tipo
      if (p.tipo === "alternativa") {
        // Las de alternativa deben tener opciones válidas y respuesta correcta
        const opcionesValidas = p.opciones && p.opciones.length >= 2 && p.opciones.every(o => o.trim())
        return !opcionesValidas || !p.respuesta_correcta || !p.respuesta_correcta.trim()
      } else {
        // Las de desarrollo deben tener respuesta correcta
        return !p.respuesta_correcta || !p.respuesta_correcta.trim()
      }
    })

    if (preguntasIncompletas.length > 0) {
      showToast(
        `Por favor completa las preguntas ${preguntasIncompletas.map(p => p.numero).join(", ")}. Verifica que tengan texto, puntaje válido, opciones (si es alternativa) y respuesta correcta.`,
        "warning"
      )
      return
    }

    // Validar que el puntaje total sea mayor a 0
    const puntajeTotal = preguntas.reduce((sum, p) => sum + (p.puntaje ?? 0), 0)
    if (puntajeTotal <= 0) {
      showToast("El puntaje total de la evaluación debe ser mayor a 0", "warning")
      return
    }

    setIsEnabling(true)

    try {
      // Construir JSON estructurado
      const contenidoEstructurado = {
        preguntas: preguntas
      }

      // Construir respuestas correctas estructuradas
      const respuestasCorrectas: Record<string, string> = {}
      preguntas.forEach(p => {
        if (p.respuesta_correcta) {
          respuestasCorrectas[p.numero.toString()] = p.respuesta_correcta
        }
      })

      const response = await fetch(`${config.apiUrl}/evaluaciones/habilitar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre: evaluacionNombre,
          fecha: fecha,
          hora: hora + ":00",
          hora_termino: horaTermino + ":00",
          asignatura_id: asignaturaId,
          contenido: JSON.stringify(contenidoEstructurado),
          respuestas_correctas: JSON.stringify(respuestasCorrectas),
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || "Error al habilitar evaluación")
      }

      const data = await response.json()
      console.log("Evaluación habilitada:", data)

      // Mostrar mensaje de éxito
      showToast("¡Evaluación creada exitosamente! La evaluación está OCULTA para los estudiantes. Usa el toggle de visibilidad en la lista para hacerla visible y asignarla.", "success")

      // Redirigir de vuelta a la página de la asignatura
      router.push(`/asignaturas/${asignaturaId}`)
    } catch (error) {
      console.error("Error al habilitar evaluación:", error)
      showToast(`Error: ${error instanceof Error ? error.message : "No se pudo habilitar la evaluación"}`, "error")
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

      // NO actualizar el preview automáticamente - el profesor debe presionar el botón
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

  // Las funciones de parseo antiguas fueron removidas.
  // Ahora el chatbot genera directamente JSON estructurado con preguntas y respuestas.

  const handleSendToPreview = async () => {
    // Obtener el último mensaje del asistente
    const lastAssistantMessage = messages.filter(m => m.role === "assistant").pop()

    if (!lastAssistantMessage) {
      showToast("No hay evaluación generada para enviar al preview", "warning")
      return
    }

    // Guardar el texto de referencia
    setTextoEvaluacionReferencia(lastAssistantMessage.content)
    setGeneratedQuestions(lastAssistantMessage.content)
    setLastPreviewContent(lastAssistantMessage.content)

    setShowPreview(true)
    setShowConfiguracion(true)
    setIsGeneratingAnswers(true)

    try {
      // Pedir al chatbot que estructure la evaluación en JSON
      const response = await fetch(`${config.apiUrl}/n8n/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId: sessionId,
          chatInput: `Convierte EXACTAMENTE la evaluación anterior a formato JSON. Responde SOLAMENTE el JSON, sin markdown, sin backticks, sin explicaciones.

REGLAS CRÍTICAS:
1. Cada pregunta, caso o situación numerada (1., 2., Caso 1, Caso 2, etc.) es UNA pregunta separada - NO las combines
2. Para preguntas de DESARROLLO/CASOS: el campo "texto" debe contener TODO el enunciado del caso/pregunta, y "respuesta_correcta" debe contener la SOLUCIÓN o respuesta esperada
3. Respeta el orden y la numeración original

Estructura JSON requerida:

{
  "preguntas": [
    {
      "numero": 1,
      "texto": "texto EXACTO de la primera pregunta, SIN el número, SIN las opciones",
      "tipo": "alternativa",
      "opciones": ["opción a sin letra", "opción b sin letra", "opción c sin letra", "opción d sin letra"],
      "respuesta_correcta": "A"
    },
    {
      "numero": 2,
      "texto": "ENUNCIADO COMPLETO del caso/pregunta de desarrollo",
      "tipo": "desarrollo",
      "respuesta_correcta": "SOLUCIÓN o respuesta esperada del estudiante"
    }
  ]
}

INSTRUCCIONES POR TIPO:

ALTERNATIVA (a, b, c, d):
- tipo: "alternativa"
- texto: La pregunta SIN las opciones
- opciones: array con SOLO el texto de cada opción (sin a), b), c), d))
- respuesta_correcta: SOLO la letra mayúscula (A, B, C, D, etc.)

DESARROLLO (sin opciones, casos, situaciones):
- tipo: "desarrollo"
- texto: El ENUNCIADO COMPLETO del caso/pregunta (todo lo que el estudiante debe leer para responder)
- NO incluir campo "opciones"
- respuesta_correcta: La SOLUCIÓN o respuesta que se espera del estudiante (NO el enunciado nuevamente)

EJEMPLOS:

Ejemplo 1 - Pregunta simple:
Texto original: "1. ¿Qué es X?
a) Respuesta A
b) Respuesta B"

JSON:
{
  "numero": 1,
  "texto": "¿Qué es X?",
  "tipo": "alternativa",
  "opciones": ["Respuesta A", "Respuesta B"],
  "respuesta_correcta": "A"
}

Ejemplo 2 - Caso de desarrollo:
Texto original: "Caso 1: La empresa ABC compra una máquina por $10.000. Calcule la depreciación."

JSON:
{
  "numero": 1,
  "texto": "La empresa ABC compra una máquina por $10.000. Calcule la depreciación.",
  "tipo": "desarrollo",
  "respuesta_correcta": "Depreciación = ($10.000 - valor residual) / vida útil. Se debe calcular considerando método lineal, saldos decrecientes o unidades producidas según corresponda."
}

IMPORTANTE para DESARROLLO:
- "texto" = TODO el enunciado/caso que lee el estudiante
- "respuesta_correcta" = La solución/respuesta que debe dar el estudiante, NO el enunciado

NO HAGAS:
❌ Combinar múltiples preguntas en una
❌ Poner el enunciado en "respuesta_correcta"
❌ Poner la respuesta en "texto"
❌ Cambiar la numeración
❌ Incluir el número en el campo "texto"

Genera el JSON ahora:`,
        }),
      })

      if (!response.ok) {
        throw new Error("Error al obtener estructura JSON del chatbot")
      }

      const data = await response.json()
      let jsonText = data.output || data.response || data.text || data.message || ""

      console.log("Respuesta del chatbot:", jsonText)

      // Limpiar markdown si existe
      jsonText = jsonText.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim()

      // Guardar el JSON generado para debugging
      setJsonGenerado(jsonText)

      // Parsear el JSON
      const evaluacionEstructurada = JSON.parse(jsonText)

      // Validar estructura
      if (!evaluacionEstructurada.preguntas || !Array.isArray(evaluacionEstructurada.preguntas)) {
        throw new Error("El JSON no tiene el formato esperado (falta array 'preguntas')")
      }

      if (evaluacionEstructurada.preguntas.length === 0) {
        throw new Error("No se encontraron preguntas en el JSON")
      }

      // Validar cada pregunta
      const preguntasValidas = evaluacionEstructurada.preguntas.every((p: any) =>
        p.numero && p.texto && p.tipo && p.respuesta_correcta &&
        (p.tipo === "alternativa" || p.tipo === "desarrollo") &&
        (p.tipo === "desarrollo" || (p.opciones && Array.isArray(p.opciones)))
      )

      if (!preguntasValidas) {
        throw new Error("Algunas preguntas no tienen el formato correcto")
      }

      // Detectar posibles problemas: preguntas muy largas que podrían ser múltiples preguntas combinadas
      const preguntasSospechosas = evaluacionEstructurada.preguntas.filter((p: any) => {
        // Si una pregunta de desarrollo tiene más de 500 caracteres, podría estar combinando múltiples casos
        if (p.tipo === "desarrollo" && p.texto.length > 500) {
          // Buscar patrones que sugieren múltiples preguntas combinadas
          const tieneMultiplesCasos = (p.texto.match(/Caso \d+/gi) || []).length > 1
          const tieneMultiplesSituaciones = (p.texto.match(/Situación \d+/gi) || []).length > 1
          return tieneMultiplesCasos || tieneMultiplesSituaciones
        }
        return false
      })

      if (preguntasSospechosas.length > 0) {
        console.warn("⚠️ Preguntas sospechosas detectadas (podrían estar combinadas):", preguntasSospechosas)

        // Mostrar advertencia pero continuar
        const confirmar = confirm(
          `⚠️ ADVERTENCIA: Se detectaron ${preguntasSospechosas.length} pregunta(s) que parecen contener múltiples casos combinados.\n\n` +
          `Pregunta(s): ${preguntasSospechosas.map((p: any) => p.numero).join(", ")}\n\n` +
          `¿Deseas continuar de todas formas?\n\n` +
          `- SÍ: Continuar y revisar/editar manualmente\n` +
          `- NO: Cancelar y agregar preguntas manualmente`
        )

        if (!confirmar) {
          setParseExitoso(false)
          setMostrarEdicionManual(true)
          setPreguntas([])
          setIsGeneratingAnswers(false)
          return
        }
      }

      // Todo OK - usar las preguntas estructuradas
      // Agregar puntaje por defecto de 1 a cada pregunta si no viene definido
      const preguntasConPuntaje = evaluacionEstructurada.preguntas.map((p: Pregunta) => ({
        ...p,
        puntaje: p.puntaje ?? 1
      }))
      setPreguntas(preguntasConPuntaje)
      setParseExitoso(true)
      setMostrarEdicionManual(false)

      console.log("✅ Evaluación estructurada correctamente:", evaluacionEstructurada.preguntas)

      // Enviar mensaje de reset al chatbot para volver al modo conversación normal
      await fetch(`${config.apiUrl}/n8n/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId: sessionId,
          chatInput: "Perfecto. Ahora volvamos al modo de conversación normal. Si te hago más preguntas o modificaciones, responde en lenguaje natural, no en JSON. ¿Entendido?",
        }),
      }).catch(err => console.warn("No se pudo enviar mensaje de reset:", err))

    } catch (error) {
      console.error("❌ Error al estructurar evaluación:", error)

      // Fallback: modo de edición manual
      setParseExitoso(false)
      setMostrarEdicionManual(true)
      setPreguntas([]) // Limpiar preguntas para empezar desde cero

      showToast(
        `No se pudo estructurar automáticamente la evaluación. Error: ${error instanceof Error ? error.message : "Formato inválido"}. Puedes agregar las preguntas manualmente.`,
        "error"
      )

      // Enviar mensaje de reset incluso si hubo error
      await fetch(`${config.apiUrl}/n8n/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId: sessionId,
          chatInput: "Volvamos al modo de conversación normal. Responde en lenguaje natural, no en JSON.",
        }),
      }).catch(err => console.warn("No se pudo enviar mensaje de reset:", err))
    } finally {
      setIsGeneratingAnswers(false)
    }
  }

  const actualizarTipoPregunta = (numero: number, tipo: TipoPregunta) => {
    setPreguntas(prev => prev.map(p => {
      if (p.numero === numero) {
        if (tipo === "alternativa") {
          // Si ya tiene opciones, preservarlas; si no, crear 4 vacías
          return { ...p, tipo, opciones: p.opciones && p.opciones.length > 0 ? p.opciones : ["", "", "", ""] }
        } else {
          // Si cambia a desarrollo, quitar opciones
          return { ...p, tipo, opciones: undefined }
        }
      }
      return p
    }))
  }

  const actualizarOpcion = (numero: number, indexOpcion: number, valor: string) => {
    setPreguntas(prev => prev.map(p => {
      if (p.numero === numero && p.opciones) {
        const nuevasOpciones = [...p.opciones]
        nuevasOpciones[indexOpcion] = valor
        return { ...p, opciones: nuevasOpciones }
      }
      return p
    }))
  }

  const agregarOpcion = (numero: number) => {
    setPreguntas(prev => prev.map(p => {
      if (p.numero === numero && p.opciones) {
        return { ...p, opciones: [...p.opciones, ""] }
      }
      return p
    }))
  }

  const eliminarOpcion = (numero: number, indexOpcion: number) => {
    setPreguntas(prev => prev.map(p => {
      if (p.numero === numero && p.opciones && p.opciones.length > 2) {
        const nuevasOpciones = p.opciones.filter((_, i) => i !== indexOpcion)
        return { ...p, opciones: nuevasOpciones }
      }
      return p
    }))
  }

  const actualizarRespuestaCorrecta = (numero: number, respuesta: string) => {
    setPreguntas(prev => prev.map(p =>
      p.numero === numero ? { ...p, respuesta_correcta: respuesta } : p
    ))
  }

  const agregarPreguntaAlternativa = () => {
    const nuevoNumero = preguntas.length > 0 ? Math.max(...preguntas.map(p => p.numero)) + 1 : 1
    const nuevaPregunta: Pregunta = {
      numero: nuevoNumero,
      texto: "",
      tipo: "alternativa",
      opciones: ["", "", "", ""],
      respuesta_correcta: "",
      puntaje: 1
    }
    setPreguntas(prev => [...prev, nuevaPregunta])
  }

  const agregarPreguntaDesarrollo = () => {
    const nuevoNumero = preguntas.length > 0 ? Math.max(...preguntas.map(p => p.numero)) + 1 : 1
    const nuevaPregunta: Pregunta = {
      numero: nuevoNumero,
      texto: "",
      tipo: "desarrollo",
      respuesta_correcta: "",
      puntaje: 1
    }
    setPreguntas(prev => [...prev, nuevaPregunta])
  }

  const eliminarPregunta = (numero: number) => {
    setPreguntas(prev => prev.filter(p => p.numero !== numero))
  }

  const actualizarTextoPregunta = (numero: number, texto: string) => {
    setPreguntas(prev => prev.map(p =>
      p.numero === numero ? { ...p, texto } : p
    ))
  }

  const actualizarPuntajePregunta = (numero: number, puntaje: number) => {
    setPreguntas(prev => prev.map(p =>
      p.numero === numero ? { ...p, puntaje } : p
    ))
  }

  const reintentarAutoEstructurar = async () => {
    setMostrarEdicionManual(false)
    await handleSendToPreview()
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputMessage.trim() && !isLoading) {
      sendMessageToN8N(inputMessage.trim())
    }
  }

  // Verificar si hay un mensaje del asistente sin enviar al preview
  // O si hay un mensaje nuevo diferente al último enviado
  const lastAssistantMessage = messages.filter(m => m.role === "assistant").pop()
  const hasUnsentAssistantMessage = lastAssistantMessage &&
    lastAssistantMessage.content !== lastPreviewContent

  // Determinar el texto del botón
  const isUpdatingPreview = showPreview && hasUnsentAssistantMessage
  const buttonText = isUpdatingPreview
    ? "Actualizar Preview con Nueva Evaluación"
    : "Enviar al Preview y Generar Respuestas"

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
                  id="evaluacion-titulo"
                  value={evaluacionNombre}
                  onChange={(e) => setEvaluacionNombre(e.target.value)}
                  className="w-full"
                  autoComplete="off"
                />
              </div>

              {/* Fecha y Hora */}
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-700 font-medium mb-2">Fecha de la evaluación:</label>
                  <Input
                    type="date"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full"
                    autoComplete="off"
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 font-medium mb-2">Hora de inicio:</label>
                    <Input
                      type="time"
                      value={hora}
                      onChange={(e) => setHora(e.target.value)}
                      className="w-full"
                      autoComplete="off"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-medium mb-2">Hora de término:</label>
                    <Input
                      type="time"
                      value={horaTermino}
                      onChange={(e) => setHoraTermino(e.target.value)}
                      className="w-full"
                      autoComplete="off"
                    />
                  </div>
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

                {/* Botón para enviar al preview */}
                {hasUnsentAssistantMessage && (
                  <div className="mb-4">
                    <Button
                      onClick={handleSendToPreview}
                      className="w-full bg-green-600 hover:bg-green-700 text-white"
                      disabled={isGeneratingAnswers}
                    >
                      {isUpdatingPreview ? (
                        <RefreshCw className="w-4 h-4 mr-2" />
                      ) : (
                        <ArrowRight className="w-4 h-4 mr-2" />
                      )}
                      {buttonText}
                    </Button>
                  </div>
                )}

                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <Textarea
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Escribe tu mensaje aquí..."
                    className="flex-1 resize-y min-h-[50px] max-h-[200px]"
                    disabled={isLoading}
                    rows={2}
                    onKeyDown={(e) => {
                      // Enviar con Ctrl+Enter o Cmd+Enter
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault()
                        handleSendMessage(e)
                      }
                    }}
                  />
                  <Button type="submit" disabled={isLoading || !inputMessage.trim()} className="bg-blue-600 hover:bg-blue-700 self-end">
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            </div>
          </div>

          {/* Columna derecha - Preview con dos columnas */}
          <div className="bg-white rounded-lg border-2 border-blue-200 p-6 relative">
            <div className="absolute top-4 right-4 flex gap-2">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" disabled={!showPreview}>
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Exportar a Excel
              </Button>
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
                disabled={!showPreview}
                onClick={handleDownloadPDF}
              >
                <FileText className="w-4 h-4 mr-2" />
                Descargar PDF
              </Button>
            </div>

            <div className="mt-12 h-full min-h-[400px] overflow-y-auto">
              {showPreview && showConfiguracion ? (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-slate-800 mb-4">
                    ⚙️ Configurar Preguntas de la Evaluación
                  </h3>

                  {/* Mostrar texto de referencia y JSON generado */}
                  {textoEvaluacionReferencia && (
                    <div className="bg-slate-50 border border-slate-200 rounded p-3 mb-4">
                      <details>
                        <summary className="cursor-pointer text-sm font-medium text-slate-700 mb-2">
                          📄 Ver texto original generado (referencia)
                        </summary>
                        <div className="mt-2 p-3 bg-white rounded border border-slate-200 max-h-64 overflow-y-auto">
                          <pre className="text-xs whitespace-pre-wrap text-slate-600">{textoEvaluacionReferencia}</pre>
                        </div>
                      </details>
                    </div>
                  )}

                  {/* Mostrar JSON generado (para debugging) */}
                  {jsonGenerado && parseExitoso && (
                    <div className="bg-slate-50 border border-slate-200 rounded p-3 mb-4">
                      <details>
                        <summary className="cursor-pointer text-sm font-medium text-slate-700 mb-2">
                          🔧 Ver JSON generado (debugging)
                        </summary>
                        <div className="mt-2 p-3 bg-white rounded border border-slate-200 max-h-64 overflow-y-auto">
                          <pre className="text-xs whitespace-pre-wrap font-mono text-slate-600">{JSON.stringify(JSON.parse(jsonGenerado), null, 2)}</pre>
                        </div>
                        <p className="text-xs text-slate-500 mt-2">
                          💡 Usa esto para verificar si las preguntas fueron interpretadas correctamente por el chatbot.
                        </p>
                      </details>
                    </div>
                  )}

                  {/* Mensaje de éxito o error */}
                  {parseExitoso && !mostrarEdicionManual ? (
                    <div className="bg-green-50 border border-green-200 rounded p-3 mb-4">
                      <p className="text-sm text-green-800">
                        ✓ <strong>¡Evaluación estructurada automáticamente!</strong> El sistema detectó {preguntas.length} pregunta{preguntas.length !== 1 ? 's' : ''}.
                        Verifica que todo esté correcto y ajusta si es necesario.
                      </p>
                    </div>
                  ) : mostrarEdicionManual ? (
                    <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mb-4">
                      <p className="text-sm text-yellow-800 mb-3">
                        ⚠️ <strong>No se pudo estructurar automáticamente.</strong> Usa los botones de abajo para agregar preguntas manualmente.
                      </p>
                      <button
                        onClick={reintentarAutoEstructurar}
                        className="text-xs bg-yellow-600 hover:bg-yellow-700 text-white px-3 py-1 rounded"
                        disabled={isGeneratingAnswers}
                      >
                        🔄 Reintentar estructuración automática
                      </button>
                    </div>
                  ) : (
                    <div className="bg-blue-50 border border-blue-200 rounded p-3 mb-4">
                      <p className="text-sm text-blue-800">
                        ⏳ Estructurando evaluación automáticamente...
                      </p>
                    </div>
                  )}

                  {/* Botones para agregar preguntas manualmente */}
                  <div id="agregar-pregunta-btn" className="flex gap-2 mb-4">
                    <button
                      onClick={agregarPreguntaAlternativa}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm font-medium"
                    >
                      + Agregar Pregunta de Alternativa
                    </button>
                    <button
                      onClick={agregarPreguntaDesarrollo}
                      className="flex-1 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded text-sm font-medium"
                    >
                      + Agregar Pregunta de Desarrollo
                    </button>
                  </div>

                  {preguntas.length === 0 && mostrarEdicionManual && (
                    <div className="text-center py-8 text-slate-500">
                      <p className="text-sm">No hay preguntas configuradas.</p>
                      <p className="text-xs mt-1">Usa los botones de arriba para agregar preguntas.</p>
                    </div>
                  )}

                  {preguntas.map((pregunta) => {
                    const esCaso = pregunta.texto.startsWith("CASO:") || pregunta.texto.startsWith("SITUACIÓN:")
                    const etiquetaPregunta = esCaso ? pregunta.texto.split(":")[0] : `Pregunta ${pregunta.numero}`

                    return (
                    <div key={pregunta.numero} className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-700">{etiquetaPregunta} {!esCaso && ":"}</span>
                            {esCaso && (
                              <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                                Desarrollo
                              </span>
                            )}
                            {pregunta.opciones && pregunta.opciones.length > 0 && (
                              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                                Alternativas detectadas
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => eliminarPregunta(pregunta.numero)}
                            className="text-red-600 hover:text-red-800 text-sm font-medium"
                            title="Eliminar pregunta"
                          >
                            🗑️ Eliminar
                          </button>
                        </div>

                        {/* Campo editable para el texto de la pregunta */}
                        <textarea
                          value={pregunta.texto}
                          onChange={(e) => actualizarTextoPregunta(pregunta.numero, e.target.value)}
                          placeholder="Escribe el texto de la pregunta..."
                          className="w-full p-2 border border-gray-300 rounded text-sm resize-y focus:ring-2 focus:ring-blue-500 min-h-[60px]"
                          rows={3}
                        />
                      </div>

                      {/* Selector de tipo */}
                      <div className="mb-3">
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Tipo de pregunta:
                        </label>
                        <div className="flex gap-4">
                          <label className="flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name={`tipo-${pregunta.numero}`}
                              checked={pregunta.tipo === "alternativa"}
                              onChange={() => actualizarTipoPregunta(pregunta.numero, "alternativa")}
                              className="mr-2"
                            />
                            <span className="text-sm">Alternativa (Opción múltiple)</span>
                          </label>
                          <label className="flex items-center cursor-pointer">
                            <input
                              type="radio"
                              name={`tipo-${pregunta.numero}`}
                              checked={pregunta.tipo === "desarrollo"}
                              onChange={() => actualizarTipoPregunta(pregunta.numero, "desarrollo")}
                              className="mr-2"
                            />
                            <span className="text-sm">Desarrollo</span>
                          </label>
                        </div>
                      </div>

                      {/* Campo de puntaje */}
                      <div id="puntajes-section" className="mb-3 bg-yellow-50 p-3 rounded border border-yellow-200">
                        <label className="block text-sm font-medium text-yellow-800 mb-2">
                          Puntaje de la pregunta:
                        </label>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="0.1"
                            step="0.1"
                            value={pregunta.puntaje ?? 1}
                            onChange={(e) => actualizarPuntajePregunta(pregunta.numero, parseFloat(e.target.value) || 1)}
                            className="w-24 text-center font-semibold"
                          />
                          <span className="text-sm text-yellow-700">puntos</span>
                        </div>
                      </div>

                      {/* Opciones para preguntas de alternativa */}
                      {pregunta.tipo === "alternativa" && (
                        <div className="mb-3 bg-white p-3 rounded border border-blue-200">
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            Opciones de respuesta:
                          </label>
                          <div className="space-y-2">
                            {pregunta.opciones?.map((opcion, opcionIndex) => (
                              <div key={opcionIndex} className="flex gap-2">
                                <span className="text-sm font-medium text-slate-600 pt-2">
                                  {String.fromCharCode(65 + opcionIndex)})
                                </span>
                                <Input
                                  value={opcion}
                                  onChange={(e) => actualizarOpcion(pregunta.numero, opcionIndex, e.target.value)}
                                  placeholder={`Opción ${String.fromCharCode(65 + opcionIndex)}`}
                                  className="flex-1"
                                />
                                {pregunta.opciones && pregunta.opciones.length > 2 && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => eliminarOpcion(pregunta.numero, opcionIndex)}
                                    className="text-red-500 hover:bg-red-50"
                                  >
                                    Eliminar
                                  </Button>
                                )}
                              </div>
                            ))}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => agregarOpcion(pregunta.numero)}
                              className="mt-2"
                            >
                              + Agregar opción
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Respuesta correcta */}
                      <div className="bg-green-50 p-3 rounded border border-green-200">
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-sm font-medium text-green-800">
                            Respuesta correcta:
                          </label>
                          {pregunta.respuesta_correcta && pregunta.respuesta_correcta.trim() && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                              Auto-asignada
                            </span>
                          )}
                        </div>
                        {pregunta.tipo === "alternativa" ? (
                          <select
                            value={pregunta.respuesta_correcta || ""}
                            onChange={(e) => actualizarRespuestaCorrecta(pregunta.numero, e.target.value)}
                            className="w-full p-2 border border-green-300 rounded focus:ring-2 focus:ring-green-500"
                          >
                            <option value="">Selecciona la opción correcta</option>
                            {pregunta.opciones?.map((_, opcionIndex) => (
                              <option key={opcionIndex} value={String.fromCharCode(65 + opcionIndex)}>
                                {String.fromCharCode(65 + opcionIndex)}) {pregunta.opciones?.[opcionIndex] || ""}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <textarea
                            value={pregunta.respuesta_correcta || ""}
                            onChange={(e) => actualizarRespuestaCorrecta(pregunta.numero, e.target.value)}
                            placeholder="Escribe la respuesta correcta esperada para esta pregunta de desarrollo..."
                            className="w-full p-2 border border-green-300 rounded focus:ring-2 focus:ring-green-500 resize-y min-h-[80px]"
                            rows={4}
                          />
                        )}
                      </div>
                    </div>
                    )
                  })}

                  {preguntas.length > 0 && (
                    <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded">
                      <p className="text-sm text-blue-800 mb-2">
                        <strong>✓ {preguntas.length} pregunta{preguntas.length !== 1 ? 's' : ''} configurada{preguntas.length !== 1 ? 's' : ''}</strong>
                      </p>
                      <p className="text-sm text-blue-800 mb-2">
                        <strong>📊 Puntaje total: {preguntas.reduce((sum, p) => sum + (p.puntaje ?? 0), 0).toFixed(1)} puntos</strong>
                      </p>
                      <p className="text-xs text-blue-700">
                        Asegúrate de que todas las preguntas tengan texto, opciones (si son de alternativa) y respuesta correcta antes de habilitar.
                      </p>
                    </div>
                  )}
                </div>
              ) : showPreview ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-slate-600">
                    <p className="text-lg">Vista previa de la evaluación</p>
                    <p className="text-sm mt-2">{preguntas.length} preguntas configuradas</p>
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
            disabled={!showPreview || isEnabling}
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
