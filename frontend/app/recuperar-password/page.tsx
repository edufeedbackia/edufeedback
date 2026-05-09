"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Header } from "@/components/header"
import { config } from "@/lib/config"

export default function RecuperarPasswordPage() {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) {
      setError("El correo es obligatorio")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const response = await fetch(`${config.apiUrl}/auth/solicitar-recuperacion`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (data.success) {
        setEnviado(true)
      } else {
        setError(data.detail || "Error al procesar la solicitud")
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
            <h1 className="text-2xl font-semibold text-slate-700 mb-2">Recuperar Contraseña</h1>
            <p className="text-slate-500 text-sm">
              Ingresa tu correo y te enviaremos un enlace para restablecer tu contraseña.
            </p>
          </div>

          {enviado ? (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-4 rounded-lg text-center space-y-3">
              <p className="font-medium">¡Correo enviado!</p>
              <p className="text-sm">Revisa tu bandeja de entrada y sigue las instrucciones.</p>
              <a href="/" className="block text-sm text-green-700 underline underline-offset-4">
                Volver al inicio de sesión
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
                <Label htmlFor="email" className="text-slate-700 font-medium">
                  Correo electrónico:
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Ingrese su correo"
                  className="h-12 border-slate-400 rounded-lg text-slate-600 placeholder:text-slate-400"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError("") }}
                  disabled={isLoading}
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  className="w-full h-12 font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isLoading}
                >
                  {isLoading ? "Enviando..." : "Enviar enlace de recuperación"}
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
