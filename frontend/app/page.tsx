"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Image from "next/image"
import { Header } from "@/components/header"
import { config } from "@/lib/config"
import { setToken, apiFetch } from "@/lib/api"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState({ email: "", password: "" })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errors = { email: "", password: "" }
    if (!email) errors.email = "El correo es obligatorio"
    if (!password) errors.password = "La contraseña es obligatoria"
    setFieldErrors(errors)
    if (errors.email || errors.password) return

    setIsLoading(true)
    setError("")

    try {
      // Llamada al backend para validar credenciales y obtener rol
      const response = await apiFetch(`/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email,
          password: password,
        }),
      })

      const data = await response.json()

      if (data.success) {
        // Guardar token, email y rol en localStorage
        if (data.token) setToken(data.token)
        localStorage.setItem("userEmail", email)
        localStorage.setItem("userRole", data.rol)

        // Redirigir según el rol devuelto por el backend
        console.log(`Login exitoso. Rol: ${data.rol}`)
        window.location.href = data.redirect_url
      } else {
        // Mostrar mensaje de error devuelto por el backend
        setError(data.message || "Error al iniciar sesión")
      }
    } catch (err) {
      console.error("Error al conectar con el backend:", err)
      setError("Error de conexión. Por favor, verifica que el servidor esté en ejecución.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header showUserIcon={false} />

      {/* Main Content */}
      <main className="flex-1 flex">
        {/* Left Side - Image */}
        <div className="flex-[2] relative">
          <Image
            src="/images/valparaiso.jpg"
            alt="Vista de Valparaíso"
            fill
            className="object-cover"
            priority
          />
        </div>

        {/* Vertical Divider */}
        <div className="w-px bg-slate-300"></div>

        {/* Right Side - Login Form */}
        <div className="flex-[1] flex items-center justify-center p-8">
          <div className="w-full max-w-sm space-y-6">
            <div className="text-center">
              <h1 className="text-2xl font-semibold text-slate-700 mb-6">Ingresa a la plataforma</h1>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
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
                  onChange={(e) => { setEmail(e.target.value); setFieldErrors(prev => ({ ...prev, email: "" })) }}
                  aria-invalid={!!fieldErrors.email}
                  disabled={isLoading}
                />
                {fieldErrors.email && <p className="text-sm text-destructive">{fieldErrors.email}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-700 font-medium">
                  Contraseña:
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="********"
                  className="h-12 border-slate-400 rounded-lg text-slate-600 placeholder:text-slate-400"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setFieldErrors(prev => ({ ...prev, password: "" })) }}
                  aria-invalid={!!fieldErrors.password}
                  disabled={isLoading}
                />
                {fieldErrors.password && <p className="text-sm text-destructive">{fieldErrors.password}</p>}
              </div>

              <div className="pt-4">
                <Button
                  type="submit"
                  className="w-full h-12 font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={isLoading}
                >
                  {isLoading ? "Iniciando sesión..." : "Iniciar Sesión"}
                </Button>
              </div>

              <div className="text-center">
                <a
                  href="/recuperar-password"
                  className="text-sm text-slate-500 hover:text-slate-700 underline underline-offset-4"
                >
                  ¿Olvidaste tu contraseña?
                </a>
              </div>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Universidad de Valparaíso</p>
        </div>
      </footer>
    </div>
  )
}
