"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { config } from "@/lib/config"
import { Loader2, UserPlus, Mail, Trash2, Copy, CheckCircle, Clock, Users } from "lucide-react"
import { useConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/components/toast"

interface Alumno {
  id: number
  nombre: string
  correo: string
  malla: string
}

interface InvitacionPendiente {
  id: number
  correo: string
  token: string
  fecha_invitacion: string
  fecha_expiracion: string
  invitado_por: string | null
}

interface GestionEstudiantesProps {
  asignaturaId: number
  asignaturaNombre: string
}

export function GestionEstudiantes({ asignaturaId, asignaturaNombre }: GestionEstudiantesProps) {
  const [alumnos, setAlumnos] = useState<Alumno[]>([])
  const [invitaciones, setInvitaciones] = useState<InvitacionPendiente[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [correosInvitar, setCorreosInvitar] = useState("")
  const [isInviting, setIsInviting] = useState(false)
  const [copiedToken, setCopiedToken] = useState<string | null>(null)
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  const { showToast } = useToast()

  const cargarDatos = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`${config.apiUrl}/invitaciones/asignatura/${asignaturaId}/lista`)
      if (response.ok) {
        const data = await response.json()
        setAlumnos(data.alumnos_registrados)
        setInvitaciones(data.invitaciones_pendientes)
      }
    } catch (error) {
      console.error("Error al cargar datos:", error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    cargarDatos()
  }, [asignaturaId])

  const handleInvitar = async () => {
    if (!correosInvitar.trim()) {
      showToast("Por favor ingresa al menos un correo", "warning")
      return
    }

    setIsInviting(true)

    try {
      const userEmail = localStorage.getItem("userEmail")

      const response = await fetch(
        `${config.apiUrl}/invitaciones/enviar?profesor_email=${encodeURIComponent(userEmail || "")}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            correos: correosInvitar,
            asignatura_id: asignaturaId,
          }),
        }
      )

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || "Error al enviar invitaciones")
      }

      const resultado = await response.json()

      let mensaje = resultado.mensaje

      if (resultado.correos_invalidos && resultado.correos_invalidos.length > 0) {
        mensaje += `\n\nCorreos no procesados:\n${resultado.correos_invalidos.join("\n")}`
      }

      showToast(mensaje, "success")

      // Limpiar y recargar
      setCorreosInvitar("")
      setShowInviteModal(false)
      cargarDatos()
    } catch (error) {
      console.error("Error al invitar:", error)
      showToast(`Error: ${error instanceof Error ? error.message : "Error desconocido"}`, "error")
    } finally {
      setIsInviting(false)
    }
  }

  const handleEliminarAlumno = async (alumnoId: number, nombreAlumno: string) => {
    const confirmar = await confirm(
      `¿Estás seguro que deseas eliminar a ${nombreAlumno} de esta asignatura?`,
      {
        title: 'Eliminar Alumno',
        variant: 'danger',
        confirmText: 'Sí, eliminar',
        cancelText: 'Cancelar'
      }
    )

    if (!confirmar) return

    try {
      const response = await fetch(`${config.apiUrl}/asignaturas/${asignaturaId}/alumnos/${alumnoId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Error al eliminar alumno")
      }

      showToast("Alumno eliminado exitosamente", "success")
      cargarDatos()
    } catch (error) {
      console.error("Error:", error)
      showToast("Error al eliminar alumno", "error")
    }
  }

  const handleCancelarInvitacion = async (invitacionId: number, correo: string) => {
    const confirmar = await confirm(
      `¿Estás seguro que deseas cancelar la invitación a ${correo}?`,
      {
        title: 'Cancelar Invitación',
        variant: 'warning',
        confirmText: 'Sí, cancelar',
        cancelText: 'No'
      }
    )

    if (!confirmar) return

    try {
      const response = await fetch(`${config.apiUrl}/invitaciones/${invitacionId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Error al cancelar invitación")
      }

      showToast("Invitación cancelada", "success")
      cargarDatos()
    } catch (error) {
      console.error("Error:", error)
      showToast("Error al cancelar invitación", "error")
    }
  }

  const copiarLink = (token: string) => {
    const link = `${window.location.origin}/registro?token=${token}`
    navigator.clipboard.writeText(link)
    setCopiedToken(token)
    setTimeout(() => setCopiedToken(null), 2000)
  }

  const formatearFecha = (fecha: string) => {
    return new Date(fecha).toLocaleDateString("es-CL", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header con estadísticas */}
      <div className="flex justify-between items-center">
        <div className="flex gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">
                {alumnos.length} Alumno{alumnos.length !== 1 ? "s" : ""} Registrado{alumnos.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-lg px-4 py-2">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-orange-600" />
              <span className="text-sm font-medium text-orange-800">
                {invitaciones.length} Invitación{invitaciones.length !== 1 ? "es" : ""} Pendiente{invitaciones.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </div>
        <Button
          onClick={() => setShowInviteModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Invitar Alumnos
        </Button>
      </div>

      {/* Tabla de Alumnos Registrados */}
      <div className="bg-white rounded-lg border-2 border-blue-200 overflow-hidden">
        <div className="bg-blue-50 px-6 py-3 border-b border-blue-200">
          <h3 className="font-semibold text-slate-800">Alumnos Registrados</h3>
        </div>
        <div className="overflow-x-auto">
          {alumnos.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              No hay alumnos registrados en esta asignatura
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Correo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Malla</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {alumnos.map((alumno) => (
                  <tr key={alumno.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {alumno.nombre}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{alumno.correo}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{alumno.malla}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleEliminarAlumno(alumno.id, alumno.nombre)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Tabla de Invitaciones Pendientes */}
      {invitaciones.length > 0 && (
        <div className="bg-white rounded-lg border-2 border-orange-200 overflow-hidden">
          <div className="bg-orange-50 px-6 py-3 border-b border-orange-200">
            <h3 className="font-semibold text-slate-800">Invitaciones Pendientes</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Correo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha Invitación</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Link de Registro</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {invitaciones.map((invitacion) => (
                  <tr key={invitacion.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {invitacion.correo}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatearFecha(invitacion.fecha_invitacion)}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-blue-600 hover:text-blue-700"
                        onClick={() => copiarLink(invitacion.token)}
                      >
                        {copiedToken === invitacion.token ? (
                          <>
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4 mr-1" />
                            Copiar Link
                          </>
                        )}
                      </Button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleCancelarInvitacion(invitacion.id, invitacion.correo)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Invitar */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-8 w-full max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Invitar Alumnos</h2>
            <p className="text-slate-600 mb-6">
              Ingresa los correos de los alumnos que deseas invitar (separados por comas).
              <br />
              Si el alumno ya está registrado, se matriculará automáticamente.
              <br />
              Si no existe, recibirá un link para registrarse.
            </p>

            <Textarea
              value={correosInvitar}
              onChange={(e) => setCorreosInvitar(e.target.value)}
              placeholder="ejemplo1@correo.cl, ejemplo2@correo.cl, ejemplo3@correo.cl"
              className="w-full h-32 resize-none mb-6"
              disabled={isInviting}
            />

            <div className="flex justify-end gap-4">
              <Button
                onClick={() => {
                  setShowInviteModal(false)
                  setCorreosInvitar("")
                }}
                variant="outline"
                disabled={isInviting}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleInvitar}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                disabled={isInviting}
              >
                {isInviting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Mail className="w-4 h-4 mr-2" />
                    Enviar Invitaciones
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Dialog de confirmación */}
      {ConfirmDialogComponent}
    </div>
  )
}
