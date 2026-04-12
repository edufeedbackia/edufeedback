"use client"
import { apiFetch } from "@/lib/api"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Header } from "@/components/header"
import { X, HelpCircle } from "lucide-react"
import { config } from "@/lib/config"
import { useToast } from "@/components/toast"
import { useAutoTutorial } from "@/lib/hooks/use-auto-tutorial"
import { AsignaturasGridSkeleton } from "@/components/loading-skeletons"
import { EmptyState } from "@/components/empty-state"
import { BookOpen } from "lucide-react"

interface Asignatura {
  id: number
  nombre: string
  seccion: string | null
  carrera: string | null
}

export default function AsignaturasPage() {
  const router = useRouter()
  const { showToast } = useToast()
  const [asignaturas, setAsignaturas] = useState<Asignatura[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({
    nombre: "",
    descripcion: "",
    carrera: "",
    seccion: "",
    porcentaje_aprobacion: "55",
    alumnos: "",
  })

  // Activar tutorial automáticamente en la primera visita
  useAutoTutorial("asignaturas", {
    enabled: !isLoading && asignaturas.length > 0,
    delay: 1500,
  })

  // Cargar asignaturas del profesor desde el backend
  useEffect(() => {
    const fetchAsignaturas = async () => {
      try {
        const userEmail = localStorage.getItem("userEmail")

        if (!userEmail) {
          console.error("No se encontró el email del usuario")
          router.push("/")
          return
        }

        const response = await apiFetch(`/profesores/email/${encodeURIComponent(userEmail)}/asignaturas`)

        if (!response.ok) {
          throw new Error("Error al cargar asignaturas")
        }

        const data = await response.json()
        setAsignaturas(data)
      } catch (error) {
        console.error("Error al cargar asignaturas:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchAsignaturas()
  }, [router])

  const handleAsignaturaClick = (asignatura: Asignatura) => {
    console.log("[v0] Asignatura seleccionada:", asignatura)
    router.push(`/asignaturas/${asignatura.id}`)
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleCreateAsignatura = async () => {
    try {
      const userEmail = localStorage.getItem("userEmail")

      if (!userEmail) {
        showToast("Error: No se encontró el email del usuario", "error")
        return
      }

      // Preparar datos para enviar
      const payload = {
        nombre: formData.nombre,
        descripcion: formData.descripcion,
        codigo: null, // Opcional
        seccion: formData.seccion,
        carrera: formData.carrera,
        porcentaje_aprobacion: parseFloat(formData.porcentaje_aprobacion),
        correos_alumnos: formData.alumnos,
      }

      const response = await fetch(
        `${config.apiUrl}/asignaturas/crear-completa?profesor_email=${encodeURIComponent(userEmail)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || "Error al crear asignatura")
      }

      const resultado = await response.json()

      // Mostrar mensaje de éxito
      let mensaje = resultado.mensaje

      if (resultado.correos_invalidos && resultado.correos_invalidos.length > 0) {
        mensaje += `\n\nCorreos no procesados:\n${resultado.correos_invalidos.join("\n")}`
      }

      showToast(mensaje, "success")

      // Cerrar modal y limpiar formulario
      setShowModal(false)
      setFormData({ nombre: "", descripcion: "", carrera: "", seccion: "", porcentaje_aprobacion: "55", alumnos: "" })

      // Recargar asignaturas
      const userEmailRefresh = localStorage.getItem("userEmail")
      if (userEmailRefresh) {
        const refreshResponse = await fetch(
          `${config.apiUrl}/profesores/email/${encodeURIComponent(userEmailRefresh)}/asignaturas`
        )
        if (refreshResponse.ok) {
          const data = await refreshResponse.json()
          setAsignaturas(data)
        }
      }
    } catch (error) {
      console.error("Error al crear asignatura:", error)
      showToast(`Error: ${error instanceof Error ? error.message : "Error desconocido"}`, "error")
    }
  }

  const handleCancel = () => {
    setShowModal(false)
    setFormData({ nombre: "", descripcion: "", carrera: "", seccion: "", porcentaje_aprobacion: "55", alumnos: "" })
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
            id="crear-asignatura-btn"
            onClick={() => setShowModal(true)}
            className="px-6 py-3 rounded-lg font-medium"
          >
            Crear Asignatura
          </Button>
        </div>

        {/* Asignaturas Grid */}
        {isLoading ? (
          <AsignaturasGridSkeleton />
        ) : asignaturas.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No tienes asignaturas"
            description="Crea tu primera asignatura para comenzar a gestionar evaluaciones y estudiantes."
            action={{ label: "Crear Asignatura", onClick: () => setShowModal(true) }}
          />
        ) : (
          <div id="asignaturas-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {asignaturas.map((asignatura) => (
              <div
                key={asignatura.id}
                onClick={() => handleAsignaturaClick(asignatura)}
                className="rounded-lg p-6 cursor-pointer hover:opacity-90 transition-opacity duration-200 relative overflow-hidden group"
                style={{
                  backgroundImage: 'url(/images/card-background.png)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                {/* Content */}
                <div className="relative z-10">
                  <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-gray-100">
                    {asignatura.nombre}
                  </h3>
                  {asignatura.seccion && (
                    <p className="text-white/90 text-sm mb-1">{asignatura.seccion}</p>
                  )}
                  {asignatura.carrera && (
                    <p className="text-white/80 text-sm">{asignatura.carrera}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Universidad de Valparaíso</p>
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

              {/* Third Row - Porcentaje de Aprobación */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Porcentaje de Aprobación (%)
                </label>
                <p className="text-xs text-slate-500 mb-2">
                  Indica el porcentaje mínimo requerido para obtener la nota 4.0 (aprobación)
                </p>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.porcentaje_aprobacion}
                  onChange={(e) => handleInputChange("porcentaje_aprobacion", e.target.value)}
                  className="w-full md:w-1/2"
                  placeholder="Ej: 55"
                />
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
                  className="px-8 py-2"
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
