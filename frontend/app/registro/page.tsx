"use client"
import { apiFetch } from "@/lib/api"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Image from "next/image"
import { Header } from "@/components/header"
import { config } from "@/lib/config"
import { Loader2, CheckCircle, XCircle } from "lucide-react"
import { useToast } from "@/components/toast"

function RegistroContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { showToast } = useToast()
  const token = searchParams.get("token")

  const [isValidatingToken, setIsValidatingToken] = useState(true)
  const [tokenValido, setTokenValido] = useState(false)
  const [tokenError, setTokenError] = useState("")
  const [invitacionData, setInvitacionData] = useState<{
    correo: string
    asignatura_nombre: string
  } | null>(null)

  const [formData, setFormData] = useState({
    nombre: "",
    password: "",
    confirmPassword: "",
  })

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState({ nombre: "", password: "", confirmPassword: "" })

  // Validar token al cargar la página
  useEffect(() => {
    const validarToken = async () => {
      if (!token) {
        setTokenError("No se proporcionó un token de invitación")
        setIsValidatingToken(false)
        return
      }

      try {
        const response = await apiFetch(`/invitaciones/validar/${token}`)

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.detail || "Token inválido")
        }

        const data = await response.json()
        setInvitacionData({
          correo: data.correo,
          asignatura_nombre: data.asignatura_nombre,
        })
        setTokenValido(true)
      } catch (err) {
        setTokenError(err instanceof Error ? err.message : "Error al validar token")
      } finally {
        setIsValidatingToken(false)
      }
    }

    validarToken()
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    // Validaciones por campo
    const errors = { nombre: "", password: "", confirmPassword: "" }
    if (!formData.nombre.trim()) errors.nombre = "El nombre es obligatorio"
    if (formData.password.length < 6) errors.password = "Mínimo 6 caracteres"
    if (formData.password !== formData.confirmPassword) errors.confirmPassword = "Las contraseñas no coinciden"
    setFieldErrors(errors)
    if (errors.nombre || errors.password || errors.confirmPassword) return

    setIsSubmitting(true)

    try {
      const response = await apiFetch(`/auth/registro-con-token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token,
          nombre: formData.nombre,
          password: formData.password,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || "Error al registrarse")
      }

      // Registro exitoso
      showToast(`¡Registro exitoso! Ya puedes iniciar sesión con tu correo: ${invitacionData?.correo}`, "success")
      router.push("/")
    } catch (err) {
      console.error("Error al registrarse:", err)
      setError(err instanceof Error ? err.message : "Error al registrarse")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Vista de carga mientras valida el token
  if (isValidatingToken) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header showUserIcon={false} />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
            <p className="text-slate-600">Validando invitación...</p>
          </div>
        </main>
      </div>
    )
  }

  // Vista de error si el token no es válido
  if (!tokenValido) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Header showUserIcon={false} />
        <main className="flex-1 flex items-center justify-center">
          <div className="bg-white rounded-lg border-2 border-red-200 p-8 max-w-md w-full mx-4">
            <div className="text-center space-y-4">
              <XCircle className="w-16 h-16 text-red-500 mx-auto" />
              <h2 className="text-2xl font-bold text-slate-800">Invitación Inválida</h2>
              <p className="text-slate-600">{tokenError}</p>
              <Button
                onClick={() => router.push("/")}
                className=""
              >
                Volver al inicio
              </Button>
            </div>
          </div>
        </main>
        <footer className="bg-slate-700 py-4">
          <div className="text-center">
            <p className="text-slate-300 italic">Universidad de Valparaíso</p>
          </div>
        </footer>
      </div>
    )
  }

  // Formulario de registro
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header showUserIcon={false} />

      <main className="flex-1 flex">
        {/* Left Side - Image */}
        <div className="flex-[2] relative hidden lg:block">
          <Image
            src="/images/valparaiso.jpg"
            alt="Vista de Valparaíso"
            fill
            className="object-cover"
            priority
          />
        </div>

        {/* Vertical Divider */}
        <div className="w-px bg-slate-300 hidden lg:block"></div>

        {/* Right Side - Registration Form */}
        <div className="flex-[1] flex items-center justify-center p-8">
          <div className="w-full max-w-md space-y-6">
            <div className="text-center space-y-2">
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto" />
              <h1 className="text-2xl font-semibold text-slate-700">¡Has sido invitado!</h1>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                <p className="text-sm text-blue-800">
                  <strong>Correo:</strong> {invitacionData?.correo}
                </p>
                <p className="text-sm text-blue-800">
                  <strong>Asignatura:</strong> {invitacionData?.asignatura_nombre}
                </p>
              </div>
              <p className="text-slate-600">Completa tu registro para acceder a la plataforma</p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="nombre" className="text-slate-700 font-medium">
                  Nombre Completo:
                </Label>
                <Input
                  id="nombre"
                  type="text"
                  placeholder="Ej: Juan Pérez González"
                  className="h-12 border-slate-400 rounded-lg"
                  value={formData.nombre}
                  onChange={(e) => { setFormData({ ...formData, nombre: e.target.value }); setFieldErrors(prev => ({ ...prev, nombre: "" })) }}
                  aria-invalid={!!fieldErrors.nombre}
                  disabled={isSubmitting}
                />
                {fieldErrors.nombre && <p className="text-sm text-destructive">{fieldErrors.nombre}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-700 font-medium">
                  Contraseña:
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  className="h-12 border-slate-400 rounded-lg"
                  value={formData.password}
                  onChange={(e) => { setFormData({ ...formData, password: e.target.value }); setFieldErrors(prev => ({ ...prev, password: "" })) }}
                  aria-invalid={!!fieldErrors.password}
                  disabled={isSubmitting}
                />
                {fieldErrors.password && <p className="text-sm text-destructive">{fieldErrors.password}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-slate-700 font-medium">
                  Confirmar Contraseña:
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Repite tu contraseña"
                  className="h-12 border-slate-400 rounded-lg"
                  value={formData.confirmPassword}
                  onChange={(e) => { setFormData({ ...formData, confirmPassword: e.target.value }); setFieldErrors(prev => ({ ...prev, confirmPassword: "" })) }}
                  aria-invalid={!!fieldErrors.confirmPassword}
                  disabled={isSubmitting}
                />
                {fieldErrors.confirmPassword && <p className="text-sm text-destructive">{fieldErrors.confirmPassword}</p>}
              </div>

              <div className="pt-4">
                <Button
                  type="submit"
                  className="w-full h-12 font-medium rounded-lg disabled:opacity-50"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Registrando...
                    </span>
                  ) : (
                    "Completar Registro"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </main>

      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Universidad de Valparaíso</p>
        </div>
      </footer>
    </div>
  )
}

export default function RegistroPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-gray-50">
          <Header showUserIcon={false} />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-4">
              <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto" />
              <p className="text-slate-600">Cargando...</p>
            </div>
          </main>
        </div>
      }
    >
      <RegistroContent />
    </Suspense>
  )
}
