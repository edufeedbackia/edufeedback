"use client"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, TrendingUp, BookOpen, Target, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Header from "@/components/header"

export default function ReporteEstudiantePage({
  params,
}: {
  params: { id: string; evaluacionId: string; estudianteId: string }
}) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const notaFromUrl = searchParams.get("nota")
  const nombreFromUrl = searchParams.get("nombre")

  const notaFinal = notaFromUrl === "NO ASISTE" ? "NO ASISTE" : Number.parseFloat(notaFromUrl || "6.2")
  const nombreEstudiante = nombreFromUrl || "John Doe"

  // Datos de ejemplo del estudiante
  const estudiante = {
    nombre: nombreEstudiante,
    notaFinal: notaFinal,
    fecha: "dd/mm/aaaa",
    profesor: "Prof. Nombre Apellido",
  }

  const calcularMetricas = (nota: number | string) => {
    if (nota === "NO ASISTE") {
      return [
        {
          nombre: "Reconocimiento de Patrones",
          valor: "N/A",
          color: "bg-gray-500",
          descripcion: "No evaluado - ausente",
        },
        { nombre: "Modelos de Ingresos", valor: "N/A", color: "bg-gray-500", descripcion: "No evaluado - ausente" },
        {
          nombre: "Timing de Reconocimiento",
          valor: "N/A",
          color: "bg-gray-500",
          descripcion: "No evaluado - ausente",
        },
        { nombre: "Casos Prácticos", valor: "N/A", color: "bg-gray-500", descripcion: "No evaluado - ausente" },
      ]
    }

    const notaNum = typeof nota === "number" ? nota : 6.2
    const factor = notaNum / 7.0 // Normalizar a escala de 0-1

    return [
      {
        nombre: "Reconocimiento de Patrones",
        valor: Math.max(1.0, Math.min(10.0, factor * 8 + Math.random() * 2)).toFixed(1),
        color: factor > 0.7 ? "bg-green-500" : factor > 0.5 ? "bg-blue-500" : "bg-red-500",
        descripcion:
          factor > 0.7
            ? "Excelente capacidad de identificación"
            : factor > 0.5
              ? "Buen manejo general"
              : "Requiere refuerzo significativo",
      },
      {
        nombre: "Modelos de Ingresos",
        valor: Math.max(1.0, Math.min(10.0, factor * 7 + Math.random() * 2)).toFixed(1),
        color: factor > 0.6 ? "bg-blue-500" : factor > 0.4 ? "bg-orange-500" : "bg-red-500",
        descripcion: factor > 0.6 ? "Buen manejo general con mejoras posibles" : "Requiere práctica adicional",
      },
      {
        nombre: "Timing de Reconocimiento",
        valor: Math.max(1.0, Math.min(10.0, factor * 6 + Math.random() * 2)).toFixed(1),
        color: factor > 0.6 ? "bg-blue-500" : "bg-orange-500",
        descripcion: factor > 0.6 ? "Manejo adecuado" : "Requiere mejorar significativamente",
      },
      {
        nombre: "Casos Prácticos",
        valor: Math.max(1.0, Math.min(10.0, factor * 5 + Math.random() * 2)).toFixed(1),
        color: factor > 0.5 ? "bg-orange-500" : "bg-red-500",
        descripcion: factor > 0.5 ? "Aplicación conceptual en desarrollo" : "Necesita reforzar aplicación conceptual",
      },
    ]
  }

  const metricas = calcularMetricas(notaFinal)

  const recomendaciones = [
    {
      titulo: "Refuerzo de Timing",
      descripcion:
        "Dedica tiempo adicional a las diferencias entre los criterios antiguos NIC 39 y nuevos NIIF 9 para mejorar el timing de ingresos. Enfócate en los conceptos de 'transferencia de control' vs 'transferencia de riesgo'. Revisa casos específicos de páginas 45-67 del manual de estudio.",
    },
    {
      titulo: "Casos Prácticos de Contratos Múltiples",
      descripcion:
        "Resolver casos similares a los de las preguntas donde tuviste mayor dificultad. Comienza con contratos simples de un solo elemento y progresa hacia contratos complejos con contratos diagnósticos de múltiples elementos.",
    },
    {
      titulo: "Sesión de Consulta Personalizada",
      descripcion:
        "Programa una consulta de 30 minutos con el profesor para revisar específicamente tus respuestas en las preguntas 1, 5, y 8, con preguntas específicas sobre los conceptos que no quedaron claros.",
    },
    {
      titulo: "Grupo de Estudio con Compañeros Avanzados",
      descripcion:
        "Únete al grupo de estudio liderado por estudiantes que obtuvieron 8 o más de timing de reconocimiento. El grupo se reúne los martes y jueves. Solicita diferentes enfoques para resolver los casos prácticos.",
    },
  ]

  const ejercicios = [
    {
      titulo: "Análisis de Contratos de Construcción",
      descripcion:
        "Practica con 5 casos de contratos de construcción a largo plazo, enfocándote en el cálculo del reconocimiento de ingresos según el grado de avance y los criterios de transferencia de control. Analiza casos donde el control pasa en diferentes momentos y define los criterios de reconocimiento vs. el diferimiento.",
      dificultad: "Intermedio",
    },
    {
      titulo: "Contratos con Garantías Extendidas",
      descripcion:
        "Resuelve cada caso donde los contratos incluyen diferentes tipos de garantías integradas vs. de servicios. Identifica cuándo reconocer el ingreso inmediatamente y cuándo diferir por períodos para mejoramiento de garantía.",
      dificultad: "Intermedio",
    },
    {
      titulo: "Separación de Obligaciones de Desempeño",
      descripcion:
        "Resuelve 10 casos donde debes identificar las obligaciones de desempeño por diferentes y combinarlas correctamente. Practica la asignación del precio de transacción entre múltiples obligaciones. Enfócate en software con soporte, equipos con instalación, y productos con servicios complementarios.",
      dificultad: "Avanzado",
    },
    {
      titulo: "Casos Integrados Complejos",
      descripcion:
        "Trabaja con 3 casos complejos que integran todos los conceptos: identificación del contrato, separación de obligaciones, asignación del precio de transacción, y timing del reconocimiento. Casos basados en situaciones reales de empresas chilenas.",
      dificultad: "Avanzado",
    },
  ]

  const progreso = [
    { evaluacion: "Evaluación 1", nota: 5.8 },
    { evaluacion: "Evaluación 2", nota: typeof notaFinal === "number" ? notaFinal : 0 },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="container mx-auto px-4 py-6">
        {/* Navigation */}
        <div className="flex items-center gap-2 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Volver
          </Button>
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-4">
            Nombre Asignatura &gt; Evaluación {params.evaluacionId}
          </h1>
          <div className="flex gap-8 text-sm text-slate-600">
            <div>
              <span className="font-medium">Fecha:</span> {estudiante.fecha}
            </div>
            <div>
              <span className="font-medium">Profesor(a):</span> {estudiante.profesor}
            </div>
          </div>
        </div>

        {/* Nota Final */}
        <div className="text-center mb-8">
          <div
            className={`text-6xl font-bold mb-2 ${
              notaFinal === "NO ASISTE"
                ? "text-gray-500"
                : typeof notaFinal === "number" && notaFinal >= 4.0
                  ? "text-blue-600"
                  : "text-red-600"
            }`}
          >
            {estudiante.notaFinal}
          </div>
          <div className="text-lg text-slate-600">Nota Final</div>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {metricas.map((metrica, index) => (
            <Card
              key={index}
              className="border-l-4"
              style={{
                borderLeftColor:
                  metrica.color.replace("bg-", "").replace("-500", "") === "green"
                    ? "#10b981"
                    : metrica.color.replace("bg-", "").replace("-500", "") === "blue"
                      ? "#3b82f6"
                      : metrica.color.replace("bg-", "").replace("-500", "") === "orange"
                        ? "#f59e0b"
                        : metrica.color.replace("bg-", "").replace("-500", "") === "gray"
                          ? "#6b7280"
                          : "#ef4444",
              }}
            >
              <CardContent className="p-4">
                <div className="text-2xl font-bold mb-1">{metrica.valor}</div>
                <div className="text-sm font-medium text-slate-700 mb-2">{metrica.nombre}</div>
                <div className="text-xs text-slate-500">{metrica.descripcion}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Análisis con IA */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-bold">AI</span>
              </div>
              Análisis Personalizado con Inteligencia Artificial
            </CardTitle>
          </CardHeader>
          <CardContent className="bg-blue-50 p-6">
            <div className="space-y-4 text-sm text-slate-700">
              <div>
                <strong>Recomendaciones Generales por IA:</strong>
              </div>
              <p>
                <strong>Fortalezas Identificadas:</strong> Tu desempeño es sólido en el reconocimiento de patrones,
                especialmente en la identificación y definición de contratos. Tu conocimiento teórico de los criterios
                de reconocimiento de reconocimiento cuenta, características en el 90% superior de la clase en esta área.
              </p>
              <p>
                <strong>Áreas de Mejora Prioritarias:</strong> Tu principal desafío se encuentra en la aplicación
                práctica del timing de reconocimiento de ingresos. Las áreas más frecuentes identificadas en las
                preguntas 2, 5, 7, 8, especialmente en situaciones complejas donde múltiples criterios de reconocimiento
                compiten con múltiples elementos.
              </p>
              <p>
                <strong>Patrón de Errores Detectado:</strong> El análisis muestra que tiendes a aplicar criterios de NIC
                18 (norma anterior) en lugar de los nuevos criterios de IFRS 15, especialmente en situaciones donde hay
                transferencia de control vs. transferencia de riesgo.
              </p>
              <p>
                <strong>Recomendación Estratégica:</strong> Enfocar el estudio en casos prácticos de IFRS 15 durante las
                próximas 2-3 semanas, priorizando ejercicios de timing. Tu mejora parece fácil de lograr con práctica
                adicional (+ 1.5 puntos).
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Recomendaciones */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-blue-600" />
              Recomendaciones Específicas de Estudio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recomendaciones.map((rec, index) => (
                <div key={index} className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="bg-orange-500 text-white">
                      RECOMENDACIÓN {index + 1}
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-slate-800 mb-2">{rec.titulo}</h4>
                  <p className="text-sm text-slate-600">{rec.descripcion}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Ejercicios Prácticos */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-green-600" />
              Ejercicios Prácticos Recomendados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {ejercicios.map((ejercicio, index) => (
                <div key={index} className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <h4 className="font-semibold text-slate-800">{ejercicio.titulo}</h4>
                    </div>
                    <Badge variant="outline" className="text-green-700 border-green-300">
                      {ejercicio.dificultad}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-600 mb-2">{ejercicio.descripcion}</p>
                  <Button variant="link" className="text-green-600 p-0 h-auto text-sm">
                    Obtener ejercicios
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Progreso */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-purple-600" />
              Tu Progreso en la Asignatura
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center gap-8 mb-6">
              {progreso.map((prog, index) => (
                <div key={index} className="text-center">
                  <div className="text-sm text-slate-600 mb-2">{prog.evaluacion}</div>
                  <div className="w-16 h-32 bg-purple-600 rounded-lg flex items-end justify-center text-white font-bold text-lg relative">
                    <div
                      className="bg-purple-700 rounded-lg w-full flex items-end justify-center"
                      style={{ height: `${Math.max(10, (prog.nota / 7) * 100)}%` }}
                    >
                      {prog.nota}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div
              className={`border rounded-lg p-4 ${
                typeof notaFinal === "number" && notaFinal > 5.8
                  ? "bg-green-50 border-green-200"
                  : "bg-orange-50 border-orange-200"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp
                  className={`h-5 w-5 ${
                    typeof notaFinal === "number" && notaFinal > 5.8 ? "text-green-600" : "text-orange-600"
                  }`}
                />
                <span
                  className={`font-semibold ${
                    typeof notaFinal === "number" && notaFinal > 5.8 ? "text-green-800" : "text-orange-800"
                  }`}
                >
                  {typeof notaFinal === "number" && notaFinal > 5.8 ? "Tendencia Positiva" : "Área de Mejora"}
                </span>
              </div>
              <p className="text-sm text-slate-600">
                {typeof notaFinal === "number" && notaFinal > 5.8
                  ? `Has mejorado ${(notaFinal - 5.8).toFixed(1)} puntos desde la evaluación anterior. Continúa con este ritmo de estudio.`
                  : notaFinal === "NO ASISTE"
                    ? "Es importante asistir a las evaluaciones para poder medir tu progreso y recibir retroalimentación."
                    : "Enfócate en las áreas de mejora identificadas para alcanzar mejores resultados en la próxima evaluación."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
