"use client"
import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { ArrowLeft, Upload, FileText, Folder, X } from "lucide-react"
import { useToast } from "@/components/toast"
import { config } from "@/lib/config"
import { GestionEstudiantes } from "@/components/gestion-estudiantes"
import { useConfirmDialog } from "@/components/confirm-dialog"
import { useAutoTutorial } from "@/lib/hooks/use-auto-tutorial"
import { AsignaturaDetailSkeleton } from "@/components/loading-skeletons"
import { EmptyState } from "@/components/empty-state"
import { ClipboardList, FileX } from "lucide-react"

interface Asignatura {
  id: number
  nombre: string
  codigo: string | null
  descripcion: string | null
  seccion: string | null
  carrera: string | null
}

interface Evaluacion {
  id: number
  nombre: string
  fecha: string
  hora: string
  asignatura_id: number
  visible: boolean
}

interface Archivo {
  id: number
  nombre: string
  drive_file_id: string
  mime_type: string
  size_bytes: number
  fecha_subida: string
  visible: boolean
}

export default function AsignaturaDetailPage() {
  const params = useParams()
  const router = useRouter()
  const asignaturaId = Number.parseInt(params.id as string)
  const { showToast } = useToast()
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()

  const [asignatura, setAsignatura] = useState<Asignatura | null>(null)
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDeleting, setIsDeleting] = useState(false)
  const [activeTab, setActiveTab] = useState<"evaluaciones" | "estudiantes">("evaluaciones")
  const [showContentModal, setShowContentModal] = useState(false)
  const [archivos, setArchivos] = useState<Archivo[]>([])
  const [isLoadingArchivos, setIsLoadingArchivos] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [dragActive, setDragActive] = useState(false)

  // Activar tutorial automáticamente en la primera visita
  useAutoTutorial("asignatura-detalle", {
    enabled: !isLoading && !!asignatura,
    delay: 1500,
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Obtener datos de la asignatura
        const asignaturaResponse = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}`)
        if (!asignaturaResponse.ok) {
          throw new Error("Error al cargar la asignatura")
        }
        const asignaturaData = await asignaturaResponse.json()
        setAsignatura(asignaturaData)

        // Obtener evaluaciones de la asignatura
        const evaluacionesResponse = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}/evaluaciones`)
        if (!evaluacionesResponse.ok) {
          throw new Error("Error al cargar las evaluaciones")
        }
        const evaluacionesData = await evaluacionesResponse.json()
        setEvaluaciones(evaluacionesData)
      } catch (error) {
        console.error("Error al cargar datos:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [asignaturaId])

  useEffect(() => {
    if (showContentModal) {
      fetchArchivos()
    }
  }, [showContentModal])

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-1 p-8">
          <AsignaturaDetailSkeleton />
        </main>
      </div>
    )
  }

  if (!asignatura) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header />
        <main className="flex-1 flex justify-center items-center">
          <p className="text-slate-600 text-lg">Asignatura no encontrada</p>
        </main>
      </div>
    )
  }

  const handleEvaluacionClick = (evaluacion: Evaluacion) => {
    router.push(`/asignaturas/${asignaturaId}/evaluaciones/${evaluacion.id}`)
  }

  const handleAgregarEvaluacion = () => {
    router.push(`/asignaturas/${asignaturaId}/agregar-evaluacion`)
  }

  const handleBack = () => {
    router.push("/asignaturas")
  }

  const handleEliminarAsignatura = async () => {
    // Confirmación antes de eliminar
    const confirmar = await confirm(
      `Esta acción eliminará la asignatura "${asignatura?.nombre}", todas sus evaluaciones (${evaluaciones.length}) y relaciones con alumnos y profesores. Esta acción NO se puede deshacer.`,
      {
        title: '¿Eliminar Asignatura?',
        variant: 'danger',
        confirmText: 'Sí, eliminar',
        cancelText: 'Cancelar'
      }
    )

    if (!confirmar) return

    setIsDeleting(true)

    try {
      const response = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Error al eliminar la asignatura")
      }

      showToast("Asignatura eliminada exitosamente", "success")

      // Pequeño delay para que el usuario vea la notificación antes de redirigir
      setTimeout(() => {
        router.push("/asignaturas")
      }, 500)
    } catch (error) {
      console.error("Error al eliminar asignatura:", error)
      showToast("Error al eliminar la asignatura. Por favor, intenta nuevamente.", "error")
    } finally {
      setIsDeleting(false)
    }
  }

  const fetchArchivos = async () => {
    setIsLoadingArchivos(true)
    try {
      const response = await fetch(`${config.apiUrl}/archivos/asignatura/${asignaturaId}`)
      if (!response.ok) {
        throw new Error("Error al cargar archivos")
      }
      const data = await response.json()
      setArchivos(data)
    } catch (error) {
      console.error("Error al cargar archivos:", error)
      showToast("Error al cargar archivos", "error")
    } finally {
      setIsLoadingArchivos(false)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0])
    }
  }

  const handleFileSelect = (file: File) => {
    // Validar tamaño (100 MB máximo)
    const maxSize = 100 * 1024 * 1024
    if (file.size > maxSize) {
      showToast("Archivo demasiado grande. Máximo 100 MB", "error")
      return
    }
    setSelectedFile(file)
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setIsUploading(true)

    try {
      // Obtener profesor_id
      const userEmail = localStorage.getItem("userEmail")
      if (!userEmail) {
        showToast("Error: No se encontró el email del usuario", "error")
        return
      }

      const profesorResponse = await fetch(`${config.apiUrl}/profesores/por-correo/${encodeURIComponent(userEmail)}`)
      if (!profesorResponse.ok) {
        throw new Error("Error al obtener información del profesor")
      }
      const profesor = await profesorResponse.json()

      // Crear FormData
      const formData = new FormData()
      formData.append("file", selectedFile)
      formData.append("asignatura_id", asignaturaId.toString())
      formData.append("profesor_id", profesor.id.toString())

      // Subir archivo
      const response = await fetch(`${config.apiUrl}/archivos/upload`, {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || "Error al subir archivo")
      }

      showToast("Archivo subido exitosamente", "success")
      setSelectedFile(null)
      fetchArchivos() // Recargar lista de archivos
    } catch (error: any) {
      console.error("Error al subir archivo:", error)
      showToast(error.message || "Error al subir archivo", "error")
    } finally {
      setIsUploading(false)
    }
  }

  const handleDescargar = async (archivo: Archivo) => {
    try {
      const response = await fetch(`${config.apiUrl}/archivos/${archivo.id}/download`)
      if (!response.ok) {
        throw new Error("Error al descargar archivo")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = archivo.nombre
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)

      showToast("Archivo descargado", "success")
    } catch (error) {
      console.error("Error al descargar archivo:", error)
      showToast("Error al descargar archivo", "error")
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i]
  }

  const formatFecha = (fecha: string) => {
    // Convertir fecha de formato YYYY-MM-DD a DD/MM/YYYY
    const [year, month, day] = fecha.split('-')
    return `${day}/${month}/${year}`
  }

  const handleToggleVisibilidad = async (evaluacion: Evaluacion) => {
    const nuevoEstado = !evaluacion.visible

    // Confirmación si va a hacer visible
    if (nuevoEstado) {
      const confirmar = await confirm(
        "Al hacer visible esta evaluación, se asignará automáticamente a TODOS los estudiantes matriculados en la asignatura. ¿Deseas continuar?",
        {
          title: "¿Hacer Evaluación Visible?",
          confirmText: "Sí, hacer visible",
          cancelText: "Cancelar",
        }
      )

      if (!confirmar) return
    }

    try {
      const response = await fetch(`${config.apiUrl}/evaluaciones/${evaluacion.id}/visibilidad`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ visible: nuevoEstado }),
      })

      if (!response.ok) {
        throw new Error("Error al cambiar visibilidad")
      }

      const data = await response.json()

      // Actualizar la lista de evaluaciones
      setEvaluaciones((prev) => prev.map((e) => (e.id === evaluacion.id ? { ...e, visible: nuevoEstado } : e)))

      // Mostrar mensaje apropiado
      if (nuevoEstado) {
        showToast(
          `Evaluación "${evaluacion.nombre}" ahora es visible. Asignada a ${data.alumnos_asignados || 0} estudiantes.`,
          "success"
        )
      } else {
        showToast(`Evaluación "${evaluacion.nombre}" ahora está oculta para nuevos estudiantes.`, "info")
      }
    } catch (error) {
      console.error("Error al cambiar visibilidad:", error)
      showToast("Error al cambiar la visibilidad de la evaluación", "error")
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      {/* Main Content */}
      <main className="flex-1 p-8">
        {/* Header Section */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <Button onClick={handleBack} variant="outline" className="p-2 text-foreground border-border hover:bg-accent">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-4xl font-bold text-slate-800">{asignatura.nombre}</h1>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={handleEliminarAsignatura}
              disabled={isDeleting}
              variant="destructive"
              className="px-6 py-3 rounded-lg font-medium"
            >
              {isDeleting ? "Eliminando..." : "Eliminar Asignatura"}
            </Button>
            <Button
              onClick={() => setShowContentModal(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2"
            >
              <Upload className="w-5 h-5" />
              Subir Contenido
            </Button>
            <Button
              id="agregar-evaluacion-btn"
              onClick={handleAgregarEvaluacion}
              className="px-6 py-3 rounded-lg font-medium"
            >
              Crear Evaluación
            </Button>
          </div>
        </div>

        {/* Información de la Asignatura */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6 shadow-sm">
          <div className="space-y-3">
            {asignatura.descripcion && (
              <div>
                <h3 className="text-sm font-semibold text-slate-600 mb-1">📋 Descripción</h3>
                <p className="text-slate-700 leading-relaxed">{asignatura.descripcion}</p>
              </div>
            )}
            <div className="flex gap-8 text-sm">
              {asignatura.codigo && (
                <div>
                  <span className="font-semibold text-slate-600">Código:</span>{" "}
                  <span className="text-slate-700">{asignatura.codigo}</span>
                </div>
              )}
              {asignatura.seccion && (
                <div>
                  <span className="font-semibold text-slate-600">Sección:</span>{" "}
                  <span className="text-slate-700">{asignatura.seccion}</span>
                </div>
              )}
              {asignatura.carrera && (
                <div>
                  <span className="font-semibold text-slate-600">Carrera:</span>{" "}
                  <span className="text-slate-700">{asignatura.carrera}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200 mb-6">
          <button
            onClick={() => setActiveTab("evaluaciones")}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === "evaluaciones"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            Evaluaciones
          </button>
          <button
            onClick={() => setActiveTab("estudiantes")}
            className={`px-6 py-3 font-medium transition-colors ${
              activeTab === "estudiantes"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            Estudiantes
          </button>
        </div>

        {/* Contenido según tab activo */}
        {activeTab === "evaluaciones" ? (
          /* Evaluaciones Grid */
          evaluaciones.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="Sin evaluaciones"
              description="Esta asignatura no tiene evaluaciones aún. Crea la primera para asignarla a tus estudiantes."
              action={{ label: "Crear Evaluación", onClick: handleAgregarEvaluacion }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {evaluaciones.map((evaluacion) => (
                <div key={evaluacion.id} className="relative">
                  {/* Card de evaluación */}
                  <div
                    onClick={() => handleEvaluacionClick(evaluacion)}
                    className="rounded-lg p-6 cursor-pointer hover:opacity-90 transition-opacity duration-200 relative overflow-hidden group"
                    style={{
                      backgroundImage: 'url(/images/evaluacion-background.png)',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      opacity: evaluacion.visible ? 1 : 0.6,
                    }}
                  >
                    {/* Badge de estado */}
                    <div className="absolute top-2 right-2 z-20">
                      <span
                        className={`text-xs font-semibold px-2 py-1 rounded ${
                          evaluacion.visible ? "bg-green-500 text-white" : "bg-gray-500 text-white"
                        }`}
                      >
                        {evaluacion.visible ? "VISIBLE" : "OCULTA"}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="relative z-10">
                      <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-gray-100">
                        {evaluacion.nombre}
                      </h3>
                      <p className="text-white/90 text-sm">{formatFecha(evaluacion.fecha)}</p>
                    </div>
                  </div>

                  {/* Toggle de visibilidad */}
                  <div
                    className="mt-3 flex items-center justify-between bg-white border border-gray-200 rounded-lg p-3 shadow-sm"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-sm font-medium text-slate-700">
                      {evaluacion.visible ? "Visible para estudiantes" : "Oculta para estudiantes"}
                    </span>
                    <button
                      onClick={() => handleToggleVisibilidad(evaluacion)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        evaluacion.visible ? "bg-blue-600" : "bg-gray-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          evaluacion.visible ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          /* Gestión de Estudiantes */
          <div id="gestion-estudiantes">
            <GestionEstudiantes asignaturaId={asignaturaId} asignaturaNombre={asignatura.nombre} />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Universidad de Valparaíso</p>
        </div>
      </footer>

      {/* Dialog de confirmación */}
      {ConfirmDialogComponent}

      {/* Modal de Gestión de Archivos */}
      {showContentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => {
              setShowContentModal(false)
              setSelectedFile(null)
            }}
          />

          {/* Modal Content */}
          <div className="relative bg-white rounded-lg shadow-2xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-green-600 to-green-700">
              <div className="flex items-center gap-3">
                <Upload className="w-6 h-6 text-white" />
                <h2 className="text-2xl font-bold text-white">Gestión de Contenidos</h2>
              </div>
              <button
                onClick={() => {
                  setShowContentModal(false)
                  setSelectedFile(null)
                }}
                className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6">
              {/* Upload Area */}
              <div
                className={`border-2 border-dashed rounded-lg p-8 mb-6 transition-all cursor-pointer ${
                  dragActive
                    ? "border-green-500 bg-green-100"
                    : "border-green-300 bg-green-50 hover:bg-green-100"
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => document.getElementById("file-input")?.click()}
              >
                <input
                  id="file-input"
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleFileSelect(e.target.files[0])
                    }
                  }}
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp,.mp4,.mpeg,.mov,.txt,.csv,.zip,.rar"
                />
                <div className="flex flex-col items-center justify-center text-center">
                  <Upload className="w-16 h-16 text-green-600 mb-4" />
                  <h3 className="text-xl font-semibold text-slate-800 mb-2">
                    {selectedFile ? selectedFile.name : "Arrastra archivos aquí o haz clic para seleccionar"}
                  </h3>
                  <p className="text-sm text-slate-600 mb-4">
                    {selectedFile
                      ? `Tamaño: ${formatFileSize(selectedFile.size)}`
                      : "Soporta PDF, Word, PowerPoint, Excel, imágenes y videos (máx. 100 MB)"}
                  </p>
                  {selectedFile ? (
                    <div className="flex gap-2">
                      <Button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleUpload()
                        }}
                        disabled={isUploading}
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        {isUploading ? "Subiendo..." : "Subir Archivo"}
                      </Button>
                      <Button
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedFile(null)
                        }}
                        disabled={isUploading}
                        variant="outline"
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <Button className="bg-green-600 hover:bg-green-700 text-white">
                      Seleccionar Archivo
                    </Button>
                  )}
                </div>
              </div>

              {/* Lista de Archivos */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  Archivos de la Asignatura ({archivos.length})
                </h3>

                {isLoadingArchivos ? (
                  <div className="text-center py-8">
                    <p className="text-slate-600">Cargando archivos...</p>
                  </div>
                ) : archivos.length === 0 ? (
                  <EmptyState
                    icon={FileX}
                    title="Sin archivos"
                    description="Sube tu primer archivo usando el área de arriba."
                  />
                ) : (
                  <div className="space-y-2">
                    {archivos.map((archivo) => (
                      <div
                        key={archivo.id}
                        className="flex items-center justify-between gap-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <FileText className="w-8 h-8 text-blue-500 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-slate-800 truncate">{archivo.nombre}</p>
                            <p className="text-xs text-slate-500">
                              {formatFileSize(archivo.size_bytes)} • {new Date(archivo.fecha_subida).toLocaleDateString('es-ES')}
                            </p>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleDescargar(archivo)}
                          size="sm"
                          className="flex-shrink-0"
                        >
                          Descargar
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
              <p className="text-sm text-slate-600">
                <span className="font-semibold">Almacenamiento:</span> Google Drive
              </p>
              <Button
                onClick={() => {
                  setShowContentModal(false)
                  setSelectedFile(null)
                }}
                className=""
              >
                Cerrar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
