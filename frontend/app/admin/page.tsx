"use client"

import { useState, useEffect } from "react"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiFetch } from "@/lib/api"
import { useConfirmDialog } from "@/components/confirm-dialog"
import { useToast } from "@/components/toast"
import { Trash2, Plus, Loader2, Users, BookOpen, Mail, ClipboardList, X } from "lucide-react"

// ─── Types ───────────────────────────────────────────────────────────────────

interface Profesor { id: number; nombre: string; correo: string; total_asignaturas: number }
interface Alumno { id: number; nombre: string; correo: string; total_asignaturas: number }
interface Asignatura { id: number; nombre: string; codigo: string; seccion: string; carrera: string; profesor_nombre: string; profesor_correo: string; total_alumnos: number; total_evaluaciones: number }
interface Invitacion { id: number; correo: string; asignatura_nombre: string; fecha_invitacion: string; invitado_por: string }
interface Evaluacion { id: number; nombre: string; fecha: string; asignatura_nombre: string; profesor_nombre: string; total_respuestas: number }

type Tab = "profesores" | "alumnos" | "asignaturas" | "invitaciones" | "evaluaciones"

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatFecha(f: string) {
  return new Date(f).toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" })
}

function TableEmpty({ msg }: { msg: string }) {
  return <div className="text-center py-12 text-slate-400 text-sm">{msg}</div>
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("profesores")
  const [isLoading, setIsLoading] = useState(false)
  const [profesores, setProfesores] = useState<Profesor[]>([])
  const [alumnos, setAlumnos] = useState<Alumno[]>([])
  const [asignaturas, setAsignaturas] = useState<Asignatura[]>([])
  const [invitaciones, setInvitaciones] = useState<Invitacion[]>([])
  const [evaluaciones, setEvaluaciones] = useState<Evaluacion[]>([])
  const [showCrearProfesor, setShowCrearProfesor] = useState(false)
  const [nuevoProfesor, setNuevoProfesor] = useState({ nombre: "", correo: "", password: "" })
  const [isCreando, setIsCreando] = useState(false)
  const { confirm, ConfirmDialogComponent } = useConfirmDialog()
  const { showToast } = useToast()

  // Protección de rol
  useEffect(() => {
    const rol = localStorage.getItem("userRole")
    if (rol !== "admin") window.location.href = "/"
  }, [])

  const cargar = async (t: Tab) => {
    setIsLoading(true)
    try {
      const res = await apiFetch(`/admin/${t}`)
      if (!res.ok) throw new Error()
      const data = await res.json()
      if (t === "profesores") setProfesores(data)
      else if (t === "alumnos") setAlumnos(data)
      else if (t === "asignaturas") setAsignaturas(data)
      else if (t === "invitaciones") setInvitaciones(data)
      else if (t === "evaluaciones") setEvaluaciones(data)
    } catch {
      showToast("Error al cargar datos", "error")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { cargar(tab) }, [tab])

  const cambiarTab = (t: Tab) => { setTab(t); setShowCrearProfesor(false) }

  const eliminar = async (endpoint: string, label: string, onSuccess: () => void) => {
    const ok = await confirm(`¿Eliminar ${label}? Esta acción no se puede deshacer.`, {
      title: "Confirmar eliminación", variant: "danger", confirmText: "Sí, eliminar", cancelText: "Cancelar"
    })
    if (!ok) return
    try {
      const res = await apiFetch(endpoint, { method: "DELETE" })
      if (!res.ok) throw new Error()
      showToast("Eliminado exitosamente", "success")
      onSuccess()
    } catch {
      showToast("Error al eliminar", "error")
    }
  }

  const handleCrearProfesor = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nuevoProfesor.nombre || !nuevoProfesor.correo || !nuevoProfesor.password) {
      showToast("Todos los campos son obligatorios", "warning"); return
    }
    setIsCreando(true)
    try {
      const res = await apiFetch("/admin/profesores", {
        method: "POST",
        body: JSON.stringify(nuevoProfesor)
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || "Error")
      }
      showToast("Profesor creado exitosamente", "success")
      setNuevoProfesor({ nombre: "", correo: "", password: "" })
      setShowCrearProfesor(false)
      cargar("profesores")
    } catch (e: any) {
      showToast(e.message || "Error al crear profesor", "error")
    } finally {
      setIsCreando(false)
    }
  }

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "profesores", label: "Profesores", icon: <Users className="w-4 h-4" /> },
    { key: "alumnos", label: "Alumnos", icon: <Users className="w-4 h-4" /> },
    { key: "asignaturas", label: "Asignaturas", icon: <BookOpen className="w-4 h-4" /> },
    { key: "invitaciones", label: "Invitaciones", icon: <Mail className="w-4 h-4" /> },
    { key: "evaluaciones", label: "Evaluaciones", icon: <ClipboardList className="w-4 h-4" /> },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header showUserIcon={true} />

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Panel de Administración</h1>
          <p className="text-slate-500 text-sm mt-1">Gestión general de la plataforma</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-white border rounded-lg p-1 w-fit">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => cambiarTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors
                ${tab === t.key ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-gray-100"}`}
            >
              {t.icon}{t.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">

          {/* ── Profesores ── */}
          {tab === "profesores" && (
            <>
              <div className="px-6 py-4 border-b flex justify-between items-center">
                <h2 className="font-semibold text-slate-800">Profesores ({profesores.length})</h2>
                <Button size="sm" onClick={() => setShowCrearProfesor(true)}>
                  <Plus className="w-4 h-4 mr-1" /> Nuevo Profesor
                </Button>
              </div>

              {/* Modal crear profesor */}
              {showCrearProfesor && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                  <div className="bg-white rounded-lg p-6 w-full max-w-md">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-slate-800 text-lg">Nuevo Profesor</h3>
                      <button onClick={() => setShowCrearProfesor(false)}><X className="w-5 h-5 text-slate-400" /></button>
                    </div>
                    <form onSubmit={handleCrearProfesor} className="space-y-4">
                      <div className="space-y-1">
                        <Label>Nombre completo</Label>
                        <Input placeholder="Ej: Juan Pérez" value={nuevoProfesor.nombre}
                          onChange={e => setNuevoProfesor(p => ({ ...p, nombre: e.target.value }))} />
                      </div>
                      <div className="space-y-1">
                        <Label>Correo</Label>
                        <Input type="email" placeholder="profesor@uv.cl" value={nuevoProfesor.correo}
                          onChange={e => setNuevoProfesor(p => ({ ...p, correo: e.target.value }))} />
                      </div>
                      <div className="space-y-1">
                        <Label>Contraseña inicial</Label>
                        <Input type="password" placeholder="Mínimo 6 caracteres" value={nuevoProfesor.password}
                          onChange={e => setNuevoProfesor(p => ({ ...p, password: e.target.value }))} />
                      </div>
                      <div className="flex justify-end gap-3 pt-2">
                        <Button type="button" variant="outline" onClick={() => setShowCrearProfesor(false)}>Cancelar</Button>
                        <Button type="submit" disabled={isCreando}>
                          {isCreando ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                          Crear Profesor
                        </Button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {isLoading ? <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-blue-600" /></div> : (
                profesores.length === 0 ? <TableEmpty msg="No hay profesores registrados" /> : (
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Correo</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Asignaturas</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {profesores.map(p => (
                        <tr key={p.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{p.nombre}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{p.correo}</td>
                          <td className="px-6 py-4 text-sm text-center text-gray-600">{p.total_asignaturas}</td>
                          <td className="px-6 py-4 text-right">
                            <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50"
                              onClick={() => eliminar(`/admin/profesores/${p.id}`, p.nombre, () => cargar("profesores"))}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </>
          )}

          {/* ── Alumnos ── */}
          {tab === "alumnos" && (
            <>
              <div className="px-6 py-4 border-b">
                <h2 className="font-semibold text-slate-800">Alumnos ({alumnos.length})</h2>
              </div>
              {isLoading ? <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-blue-600" /></div> : (
                alumnos.length === 0 ? <TableEmpty msg="No hay alumnos registrados" /> : (
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Correo</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Asignaturas</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {alumnos.map(a => (
                        <tr key={a.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{a.nombre}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{a.correo}</td>
                          <td className="px-6 py-4 text-sm text-center text-gray-600">{a.total_asignaturas}</td>
                          <td className="px-6 py-4 text-right">
                            <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50"
                              onClick={() => eliminar(`/admin/alumnos/${a.id}`, a.nombre, () => cargar("alumnos"))}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </>
          )}

          {/* ── Asignaturas ── */}
          {tab === "asignaturas" && (
            <>
              <div className="px-6 py-4 border-b">
                <h2 className="font-semibold text-slate-800">Asignaturas ({asignaturas.length})</h2>
              </div>
              {isLoading ? <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-blue-600" /></div> : (
                asignaturas.length === 0 ? <TableEmpty msg="No hay asignaturas registradas" /> : (
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Asignatura</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Profesor</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Alumnos</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Evaluaciones</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {asignaturas.map(a => (
                        <tr key={a.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm">
                            <div className="font-medium text-gray-900">{a.nombre}</div>
                            {a.seccion && <div className="text-gray-400 text-xs">{a.seccion} — {a.carrera}</div>}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">{a.profesor_nombre || "—"}</td>
                          <td className="px-6 py-4 text-sm text-center text-gray-600">{a.total_alumnos}</td>
                          <td className="px-6 py-4 text-sm text-center text-gray-600">{a.total_evaluaciones}</td>
                          <td className="px-6 py-4 text-right">
                            <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50"
                              onClick={() => eliminar(`/admin/asignaturas/${a.id}`, a.nombre, () => cargar("asignaturas"))}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </>
          )}

          {/* ── Invitaciones ── */}
          {tab === "invitaciones" && (
            <>
              <div className="px-6 py-4 border-b">
                <h2 className="font-semibold text-slate-800">Invitaciones Pendientes ({invitaciones.length})</h2>
              </div>
              {isLoading ? <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-blue-600" /></div> : (
                invitaciones.length === 0 ? <TableEmpty msg="No hay invitaciones pendientes" /> : (
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Correo</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Asignatura</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invitado por</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {invitaciones.map(i => (
                        <tr key={i.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{i.correo}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{i.asignatura_nombre}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{i.invitado_por || "—"}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{formatFecha(i.fecha_invitacion)}</td>
                          <td className="px-6 py-4 text-right">
                            <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50"
                              onClick={() => eliminar(`/admin/invitaciones/${i.id}`, i.correo, () => cargar("invitaciones"))}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </>
          )}

          {/* ── Evaluaciones ── */}
          {tab === "evaluaciones" && (
            <>
              <div className="px-6 py-4 border-b">
                <h2 className="font-semibold text-slate-800">Evaluaciones ({evaluaciones.length})</h2>
              </div>
              {isLoading ? <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-blue-600" /></div> : (
                evaluaciones.length === 0 ? <TableEmpty msg="No hay evaluaciones registradas" /> : (
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Evaluación</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Asignatura</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Profesor</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Fecha</th>
                        <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Respuestas</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {evaluaciones.map(e => (
                        <tr key={e.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{e.nombre}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{e.asignatura_nombre}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{e.profesor_nombre || "—"}</td>
                          <td className="px-6 py-4 text-sm text-center text-gray-600">{formatFecha(e.fecha)}</td>
                          <td className="px-6 py-4 text-sm text-center text-gray-600">{e.total_respuestas}</td>
                          <td className="px-6 py-4 text-right">
                            <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50"
                              onClick={() => eliminar(`/admin/evaluaciones/${e.id}`, e.nombre, () => cargar("evaluaciones"))}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              )}
            </>
          )}
        </div>
      </main>

      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Universidad de Valparaíso — Panel de Administración</p>
        </div>
      </footer>

      {ConfirmDialogComponent}
    </div>
  )
}
