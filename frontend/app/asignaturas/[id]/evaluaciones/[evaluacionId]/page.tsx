"use client"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { ArrowLeft } from "lucide-react"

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

const estudiantes = [
  { nombre: "John Doe", nota: 4.5, color: "text-blue-600" },
  { nombre: "Jane Doe", nota: 5.0, color: "text-blue-600" },
  { nombre: "John Doe", nota: 7.0, color: "text-blue-600" },
  { nombre: "Jane Doe", nota: 3.5, color: "text-red-600" },
  { nombre: "John Doe", nota: "NO ASISTE", color: "text-gray-500" },
  { nombre: "Jane Doe", nota: 2.5, color: "text-red-600" },
  { nombre: "John Doe", nota: 1.8, color: "text-red-600" },
  { nombre: "Jane Doe", nota: 1.0, color: "text-red-600" },
  { nombre: "John Doe", nota: 4.0, color: "text-blue-600" },
  { nombre: "Jane Doe", nota: 2.0, color: "text-red-600" },
  { nombre: "John Doe", nota: 7.0, color: "text-blue-600" },
  { nombre: "Jane Doe", nota: 6.3, color: "text-blue-600" },
  { nombre: "John Doe", nota: 4.4, color: "text-blue-600" },
  { nombre: "Jane Doe", nota: 5.0, color: "text-blue-600" },
]

export default function EvaluacionDetailPage() {
  const params = useParams()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)
  const evaluacionId = Number.parseInt(params.evaluacionId as string)

  const asignatura = asignaturas.find((a) => a.id === asignaturaId)

  if (!asignatura) {
    return <div>Asignatura no encontrada</div>
  }

  const handleBack = () => {
    router.push(`/asignaturas/${asignaturaId}`)
  }

  const handleVerReporte = (estudianteNombre: string, nota: number | string) => {
    const estudianteId = estudiantes.findIndex((e) => e.nombre === estudianteNombre) + 1
    router.push(
      `/asignaturas/${asignaturaId}/evaluaciones/${evaluacionId}/reporte/${estudianteId}?nota=${nota}&nombre=${encodeURIComponent(estudianteNombre)}`,
    )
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
              {asignatura.nombre} &gt; Evaluación {evaluacionId}
            </h1>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Título de la evaluación:</label>
              <input
                type="text"
                value={`Evaluación ${evaluacionId}`}
                className="w-full px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                readOnly
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Fecha de la evaluación:</label>
              <input
                type="text"
                placeholder="dd/mm/aaaa"
                className="w-full px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Hora de la evaluación:</label>
              <input
                type="text"
                placeholder="hh:mm 24h"
                className="w-full px-3 py-2 border border-blue-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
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
              {estudiantes.map((estudiante, index) => (
                <div key={index} className="px-6 py-4 hover:bg-gray-50">
                  <div className="grid grid-cols-3 gap-4 items-center">
                    <div className="text-slate-700">{estudiante.nombre}</div>
                    <div className={`text-center font-medium ${estudiante.color}`}>{estudiante.nota}</div>
                    <div className="text-center">
                      <Button
                        onClick={() => handleVerReporte(estudiante.nombre, estudiante.nota)}
                        variant="outline"
                        size="sm"
                        className="border-blue-500 text-blue-600 hover:bg-blue-50"
                      >
                        📄 Ver Reporte
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
