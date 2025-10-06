"use client"

import { useParams, useRouter } from "next/navigation"
import Header from "@/components/header"
import { Button } from "@/components/ui/button"
import { ArrowLeft, FileText, Download } from "lucide-react"

export default function ReporteAlumnoPage() {
  const params = useParams()
  const router = useRouter()

  // Datos de ejemplo del reporte
  const reporteData = {
    evaluacion: `Evaluación ${params.evaluacionId}`,
    fecha: "15/03/2024",
    profesor: "Prof. Nombre Apellido",
    notaFinal: 6.2,
    metricas: [
      { nombre: "Reconocimiento de Patrones", valor: 9.0, color: "text-green-600" },
      { nombre: "Modelos de Ingresos", valor: 7.5, color: "text-blue-600" },
      { nombre: "Timing de Reconocimiento", valor: 4.6, color: "text-orange-500" },
      { nombre: "Casos Prácticos", valor: 3.5, color: "text-red-600" },
    ],
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header showUserIcon={true} />

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Navegación de regreso */}
        <Button
          variant="ghost"
          onClick={() => router.push(`/alumno/asignaturas/${params.id}`)}
          className="mb-6 text-slate-600 hover:text-slate-800"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver a Evaluaciones
        </Button>

        {/* Título */}
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Nombre Asignatura &gt; {reporteData.evaluacion}</h1>

        {/* Información del profesor y fecha */}
        <div className="flex gap-8 mb-8 text-sm text-slate-600">
          <div>
            <span className="font-medium">Fecha:</span>
            <div>{reporteData.fecha}</div>
          </div>
          <div>
            <span className="font-medium">Profesor(a):</span>
            <div>{reporteData.profesor}</div>
          </div>
        </div>

        {/* Nota Final */}
        <div className="text-center mb-8">
          <div className={`text-6xl font-bold mb-2 ${reporteData.notaFinal >= 4.0 ? "text-blue-600" : "text-red-600"}`}>
            {reporteData.notaFinal.toFixed(1)}
          </div>
          <div className="text-slate-600 font-medium">Nota Final</div>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {reporteData.metricas.map((metrica, index) => (
            <div key={index} className="bg-white p-6 rounded-lg border border-gray-200">
              <div className="text-sm text-slate-600 mb-2">{metrica.nombre}</div>
              <div className={`text-3xl font-bold ${metrica.color}`}>{metrica.valor.toFixed(1)}</div>
            </div>
          ))}
        </div>

        {/* Análisis Personalizado */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-bold">AI</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-800">Análisis Personalizado con Inteligencia Artificial</h2>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg">
            <h3 className="font-medium text-purple-800 mb-2">Recomendación Generada por IA</h3>
            <p className="text-slate-700 text-sm leading-relaxed">
              Basándome en tu rendimiento en esta evaluación, he identificado áreas específicas de mejora. Tu desempeño
              en reconocimiento de patrones es excelente (9.0), lo que indica una sólida comprensión de los conceptos
              fundamentales. Sin embargo, necesitas fortalecer tus habilidades en casos prácticos (3.5) y timing de
              reconocimiento (4.6).
            </p>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex gap-4 justify-center">
          <Button variant="outline" className="flex items-center gap-2 bg-transparent">
            <FileText className="w-4 h-4" />
            Ver Reporte Completo
          </Button>
          <Button className="flex items-center gap-2">
            <Download className="w-4 h-4" />
            Descargar PDF
          </Button>
        </div>
      </div>
    </div>
  )
}
