"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Header from "@/components/header"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

export default function AsignaturaAlumnoPage() {
  const params = useParams()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<"rendidas" | "por-rendir">("por-rendir")

  // Datos de ejemplo para evaluaciones
  const evaluacionesPorRendir = Array.from({ length: 16 }, (_, i) => ({
    id: i + 1,
    nombre: `Evaluación ${i + 1}`,
    fecha: "dd/mm/aaaa",
    hora: "hh:mm 24h",
  }))

  const evaluacionesRendidas = Array.from({ length: 16 }, (_, i) => ({
    id: i + 1,
    nombre: `Evaluación ${i + 1}`,
    fecha: "dd/mm/aaaa",
    reporteDisponible: true,
  }))

  return (
    <div className="min-h-screen bg-gray-50">
      <Header showUserIcon={true} />

      <div className="container mx-auto px-4 py-8">
        {/* Navegación de regreso */}
        <Button
          variant="ghost"
          onClick={() => router.push("/alumno")}
          className="mb-6 text-slate-600 hover:text-slate-800"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver al Dashboard
        </Button>

        {/* Título */}
        <h1 className="text-3xl font-bold text-slate-800 mb-8">Nombre Asignatura</h1>

        {/* Pestañas */}
        <div className="flex mb-8">
          <button
            onClick={() => setActiveTab("rendidas")}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === "rendidas" ? "bg-slate-700 text-white" : "bg-gray-200 text-slate-600 hover:bg-gray-300"
            }`}
          >
            Rendidas
          </button>
          <button
            onClick={() => setActiveTab("por-rendir")}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === "por-rendir" ? "bg-slate-700 text-white" : "bg-gray-200 text-slate-600 hover:bg-gray-300"
            }`}
          >
            Por Rendir
          </button>
        </div>

        {/* Contenido de las pestañas */}
        <div className="bg-white rounded-lg border border-gray-200 p-8">
          {activeTab === "por-rendir" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {evaluacionesPorRendir.map((evaluacion) => (
                <div
                  key={evaluacion.id}
                  className="bg-slate-800 text-white p-6 rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
                  onClick={() => router.push(`/alumno/asignaturas/${params.id}/evaluaciones/${evaluacion.id}/tomar`)}
                >
                  <h3 className="text-lg font-semibold mb-2">{evaluacion.nombre}</h3>
                  <p className="text-slate-300 text-sm mb-1">{evaluacion.fecha}</p>
                  <p className="text-slate-300 text-sm">{evaluacion.hora}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === "rendidas" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {evaluacionesRendidas.map((evaluacion) => (
                <div
                  key={evaluacion.id}
                  className="bg-sky-400 text-white p-6 rounded-lg hover:bg-sky-500 transition-colors cursor-pointer"
                  onClick={() => router.push(`/alumno/asignaturas/${params.id}/evaluaciones/${evaluacion.id}/reporte`)}
                >
                  <h3 className="text-lg font-semibold mb-2">{evaluacion.nombre}</h3>
                  <p className="text-sky-100 text-sm mb-3">{evaluacion.fecha}</p>
                  <div className="bg-slate-700 text-white px-3 py-1 rounded text-sm font-medium">
                    Reporte Disponible
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
