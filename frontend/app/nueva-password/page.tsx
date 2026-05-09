"use client"

import { useState, useEffect, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Header } from "@/components/header"
import { config } from "@/lib/config"

function NuevaPasswordForm() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token")

  const [password, setPassword] = useState("")
  const [confirmar, setConfirmar] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [exitoso, setExitoso] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!token) {
      setError("Token inválido. Solicita un nuevo enlace de recuperación.")
    }
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!password || !confirmar) {
      setError("Todos los campos son obligatorios")
      return
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres")
      return
    }
    if (password !== confirmar) {
      setError("Las contraseñas no coinciden")
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch(`${config.apiUrl}/auth/resetear-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, nueva_password: password }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setExitoso(true)
      } else {
        setError(data.detail || "Error al restablecer la contraseña")
      }
    } catch {
      setError("Error de conexión. Por favor intenta nuevamente.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header showUserIcon={false} />

      <main className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-slate-700 mb-2">Nueva Contraseña</h1>
            <p className="text-slate-500 text-sm">
              Ingresa tu nueva contraseña para continuar.
            </p>
          </div>

          {exitoso ? (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-4 rounded-lg text-center space-y-3">
              <p className="font-medium">¡Contraseña actualizada!</p>
              <p className="text-sm">Ya puedes iniciar sesión con tu nueva contraseña.</p>
              <a href="/" className="block text-sm text-green-700 underline underline-offset-4">
                Ir al inicio de sesión
              </a>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-700 font-medium">
                  Nueva contraseña:
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Mínimo 6 caracteres"
                  className="h-12 border-slate-400 rounded-lg text-slate-600 placeholder:text-slate-400"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError("") }}
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmar" className="text-slate-700 font-medium">
                  Confirmar contraseña:
                </Label>
                <Input
                  id="confirmar"
                  type="password"
                  placeholder="Repite la contraseña"
                  className="h-12 border-slate-400 rounded-lg text-slate-600 placeholder:text-slate-400"
                  value={confirmar}
                  onChange={(e) => { setConfirmar(e.target.value); setError("") }}
                  disabled={isLoading}
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  className="w-full h-12 font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isLoading || !token}
                >
                  {isLoading ? "Actualizando..." : "Actualizar Contraseña"}
                </Button>
              </div>

              <div className="text-center">
                <a href="/" className="text-sm text-slate-500 hover:text-slate-700 underline underline-offset-4">
                  Volver al inicio de sesión
                </a>
              </div>
            </form>
          )}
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

export default function NuevaPasswordPage() {
  return (
    <Suspense fallback={null}>
      <NuevaPasswordForm />
    </Suspense>
  )
}
