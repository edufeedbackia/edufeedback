"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Header } from "@/components/header"
import { X, HelpCircle } from "lucide-react"

// Datos de ejemplo para las asignaturas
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

export default function AsignaturasPage() {
  const router = useRouter()
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    nombre: "",
    descripcion: "",
    carrera: "",
    seccion: "",
    alumnos: "",
  })

  const handleAsignaturaClick = (asignatura: (typeof asignaturas)[0]) => {
    console.log("[v0] Asignatura seleccionada:", asignatura)
    router.push(`/asignaturas/${asignatura.id}`)
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleCreateAsignatura = () => {
    console.log("[v0] Creando asignatura:", formData)
    // Aquí se agregaría la lógica para crear la asignatura
    setShowModal(false)
    setFormData({ nombre: "", descripcion: "", carrera: "", seccion: "", alumnos: "" })
  }

  const handleCancel = () => {
    setShowModal(false)
    setFormData({ nombre: "", descripcion: "", carrera: "", seccion: "", alumnos: "" })
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      {/* Main Content */}
      <main className="flex-1 p-8">
        {/* Header Section */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-slate-800">Asignaturas</h1>
          <Button
            onClick={() => setShowModal(true)}
            className="bg-slate-600 hover:bg-slate-700 text-white px-6 py-3 rounded-lg font-medium"
          >
            Crear Asignatura
          </Button>
        </div>

        {/* Asignaturas Grid */}
        <div
          className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 ${showModal ? "opacity-30" : ""}`}
        >
          {asignaturas.map((asignatura) => (
            <div
              key={asignatura.id}
              onClick={() => handleAsignaturaClick(asignatura)}
              className="bg-slate-700 rounded-lg p-6 cursor-pointer hover:bg-slate-600 transition-colors duration-200 relative overflow-hidden group"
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
                <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-gray-100">{asignatura.nombre}</h3>
                <p className="text-white/90 text-sm mb-1">Sección: {asignatura.seccion}</p>
                <p className="text-white/80 text-sm">{asignatura.carrera}</p>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className={`bg-slate-700 py-4 ${showModal ? "opacity-30" : ""}`}>
        <div className="text-center">
          <p className="text-slate-300 italic">Footer</p>
        </div>
      </footer>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-slate-800">Crear Asignatura</h2>
              <button onClick={handleCancel} className="text-slate-500 hover:text-slate-700">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* First Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Nombre de la asignatura:</label>
                  <Input
                    value={formData.nombre}
                    onChange={(e) => handleInputChange("nombre", e.target.value)}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Descripción de la asignatura:</label>
                  <Input
                    value={formData.descripcion}
                    onChange={(e) => handleInputChange("descripcion", e.target.value)}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Second Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Carrera:</label>
                  <Input
                    value={formData.carrera}
                    onChange={(e) => handleInputChange("carrera", e.target.value)}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Sección:</label>
                  <Input
                    value={formData.seccion}
                    onChange={(e) => handleInputChange("seccion", e.target.value)}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Invitar Alumnos */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <label className="block text-sm font-medium text-slate-700">Invitar Alumnos</label>
                  <HelpCircle className="w-4 h-4 text-blue-500" />
                </div>
                <Textarea
                  value={formData.alumnos}
                  onChange={(e) => handleInputChange("alumnos", e.target.value)}
                  placeholder="Ejemplo: usuario1@correo.cl, usuario2@correo.cl, usuario3@correo.cl"
                  className="w-full h-32 resize-none"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-center gap-4 pt-4">
                <Button
                  onClick={handleCancel}
                  variant="outline"
                  className="px-8 py-2 border-red-500 text-red-500 hover:bg-red-50 bg-transparent"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleCreateAsignatura}
                  className="px-8 py-2 bg-slate-600 hover:bg-slate-700 text-white"
                >
                  Crear
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
