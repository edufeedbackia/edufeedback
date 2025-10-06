"use client"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { ArrowLeft } from "lucide-react"

// Datos de ejemplo para las asignaturas (mismo que en la página principal)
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

// Generar evaluaciones de ejemplo
const generateEvaluaciones = () => {
  const evaluaciones = []
  for (let i = 1; i <= 16; i++) {
    evaluaciones.push({
      id: i,
      nombre: `Evaluación ${i}`,
      fecha: "dd/mm/aaaa",
    })
  }
  return evaluaciones
}

export default function AsignaturaDetailPage() {
  const params = useParams()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)

  const asignatura = asignaturas.find((a) => a.id === asignaturaId)
  const evaluaciones = generateEvaluaciones()

  if (!asignatura) {
    return <div>Asignatura no encontrada</div>
  }

  const handleEvaluacionClick = (evaluacion: any) => {
    router.push(`/asignaturas/${asignaturaId}/evaluaciones/${evaluacion.id}`)
  }

  const handleAgregarEvaluacion = () => {
    router.push(`/asignaturas/${asignaturaId}/agregar-evaluacion`)
  }

  const handleBack = () => {
    router.push("/asignaturas")
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      {/* Main Content */}
      <main className="flex-1 p-8">
        {/* Header Section */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <Button onClick={handleBack} variant="ghost" className="p-2 hover:bg-slate-100">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-4xl font-bold text-slate-800">{asignatura.nombre}</h1>
          </div>
          <Button
            onClick={handleAgregarEvaluacion}
            className="bg-slate-600 hover:bg-slate-700 text-white px-6 py-3 rounded-lg font-medium"
          >
            Crear Evaluación
          </Button>
        </div>

        {/* Evaluaciones Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {evaluaciones.map((evaluacion) => (
            <div
              key={evaluacion.id}
              onClick={() => handleEvaluacionClick(evaluacion)}
              className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg p-6 cursor-pointer hover:from-blue-500 hover:to-blue-700 transition-all duration-200 relative overflow-hidden group"
            >
              {/* Geometric Pattern Background */}
              <div className="absolute inset-0 opacity-10">
                <svg width="100%" height="100%" viewBox="0 0 100 100" className="fill-white">
                  <polygon points="0,0 50,0 25,25" />
                  <polygon points="50,0 100,0 75,25 50,25" />
                  <polygon points="0,25 25,25 0,50" />
                  <polygon points="25,25 75,25 50,50" />
                  <polygon points="75,25 100,25 100,50 75,50" />
                  <polygon points="0,50 50,50 25,75" />
                  <polygon points="50,50 100,50 75,75 50,75" />
                  <polygon points="0,75 25,75 0,100" />
                  <polygon points="25,75 75,75 50,100" />
                  <polygon points="75,75 100,75 100,100 75,100" />
                </svg>
              </div>

              {/* Content */}
              <div className="relative z-10">
                <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-gray-100">{evaluacion.nombre}</h3>
                <p className="text-white/90 text-sm">{evaluacion.fecha}</p>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Footer</p>
        </div>
      </footer>
    </div>
  )
}
