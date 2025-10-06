"use client"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Header } from "@/components/header"
import { ArrowLeft, FileSpreadsheet, FileText } from "lucide-react"

const asignaturas = [
  { id: 1, nombre: "Matemáticas I", seccion: "S1", carrera: "Ingeniería Civil" },
  { id: 2, nombre: "Física General", seccion: "S2", carrera: "Ingeniería Civil" },
  { id: 3, nombre: "Química Orgánica", seccion: "S1", carrera: "Química y Farmacia" },
  { id: 4, nombre: "Historia de Chile", seccion: "S3", carrera: "Pedagogía en Historia" },
  { id: 5, nombre: "Anatomía Humana", seccion: "S1", carrera: "Medicina" },
  { id: 6, nombre: "Programación I", seccion: "S2", carrera: "Ingeniería Informática" },
  { id: 7, nombre: "Microeconomía", seccion: "S1", carrera: "Ingeniería Comercial" },
  { id: 8, nombre: "Literatura Española", seccion: "S2", carrera: "Pedagogía en Castellano" },
  { id: 9, nombre: "Cálculo Diferencial", seccion: "S1", carrera: "Ingeniería Civil" },
  { id: 10, nombre: "Biología Celular", seccion: "S3", carrera: "Biología Marina" },
  { id: 11, nombre: "Derecho Civil", seccion: "S1", carrera: "Derecho" },
  { id: 12, nombre: "Psicología General", seccion: "S2", carrera: "Psicología" },
  { id: 13, nombre: "Estadística I", seccion: "S1", carrera: "Ingeniería Comercial" },
  { id: 14, nombre: "Inglés Técnico", seccion: "S3", carrera: "Ingeniería Informática" },
  { id: 15, nombre: "Filosofía", seccion: "S1", carrera: "Pedagogía en Filosofía" },
  { id: 16, nombre: "Termodinámica", seccion: "S2", carrera: "Ingeniería Mecánica" },
]

export default function AgregarEvaluacionPage() {
  const params = useParams()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)

  const asignatura = asignaturas.find((a) => a.id === asignaturaId)

  if (!asignatura) {
    return <div>Asignatura no encontrada</div>
  }

  const handleBack = () => {
    router.push(`/asignaturas/${asignaturaId}`)
  }

  const handleCancel = () => {
    router.push(`/asignaturas/${asignaturaId}`)
  }

  const handleHabilitarEvaluacion = () => {
    console.log("[v0] Habilitando evaluación...")
    // Aquí iría la lógica para habilitar la evaluación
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
                <Input defaultValue="Evaluación 1" className="w-full" />
              </div>

              {/* Fecha y Hora */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-medium mb-2">Fecha de la evaluación:</label>
                  <Input placeholder="dd/mm/aaaa" className="w-full" />
                </div>
                <div>
                  <label className="block text-slate-700 font-medium mb-2">Hora de la evaluación:</label>
                  <Input placeholder="hh:mm 24h" className="w-full" />
                </div>
              </div>

              {/* ChatBot Section */}
              <div>
                <label className="block text-slate-700 font-medium mb-4">ChatBot:</label>
                <div className="bg-gray-50 rounded-lg p-6 mb-4">
                  <div className="text-center space-y-4">
                    <p className="text-lg font-medium text-slate-800 italic">
                      ¡Bienvenido al ChatBot para crear evaluaciones!
                    </p>
                    <p className="text-slate-600 italic">
                      Para comenzar, sube el material con el que quieres
                      <br />
                      que genere una evaluación. Puedes darme
                      <br />
                      instrucciones adicionales que me guíen :)
                    </p>
                  </div>
                </div>
                <Textarea
                  placeholder="Sube archivos y comienza a chatear con la IA"
                  className="w-full h-24 resize-none"
                />
              </div>
            </div>
          </div>

          {/* Columna derecha - Preview */}
          <div className="bg-white rounded-lg border-2 border-blue-200 p-6 relative">
            <div className="absolute top-4 right-4 flex gap-2">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Exportar a Excel
              </Button>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">
                <FileText className="w-4 h-4 mr-2" />
                Descargar PDF
              </Button>
            </div>

            <div className="flex items-center justify-center h-full min-h-[400px]">
              <div className="transform rotate-12 text-6xl font-bold text-gray-300 text-center leading-tight">
                PREVIEW DE LA
                <br />
                EVALUACIÓN
                <br />
                GENERADA
              </div>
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
          <Button onClick={handleHabilitarEvaluacion} className="bg-blue-600 hover:bg-blue-700 text-white">
            Habilitar Evaluación
          </Button>
        </div>
      </main>

      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Footer</p>
        </div>
      </footer>
    </div>
  )
}
