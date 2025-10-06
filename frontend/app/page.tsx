"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import Image from "next/image"
import { Header } from "@/components/header"

export default function LoginPage() {
  const [role, setRole] = useState("profesor")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log(`[v0] Login submitted as ${role}, redirecting...`)
    if (role === "profesor") {
      window.location.href = "/asignaturas"
    } else {
      window.location.href = "/alumno"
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
            src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/design-mode-images/6384f89ad74aa4692d87f17fee6c26c3-bDPRxXCc1VSHTd71Mn5g4e4WTjSttb.jpg"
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
              <div className="space-y-3">
                <Label className="text-slate-700 font-medium">Tipo de usuario:</Label>
                <RadioGroup value={role} onValueChange={setRole} className="flex gap-6">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="profesor" id="profesor" />
                    <Label htmlFor="profesor" className="text-slate-600">
                      Profesor
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="alumno" id="alumno" />
                    <Label htmlFor="alumno" className="text-slate-600">
                      Alumno
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-700 font-medium">
                  Correo electrónico:
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="correo@uv.cl"
                  className="h-12 border-slate-400 rounded-lg text-slate-600 placeholder:text-slate-400"
                  required
                />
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
                  required
                />
              </div>

              <div className="pt-4">
                <Button
                  type="submit"
                  className="w-full h-12 bg-slate-600 hover:bg-slate-700 text-white font-medium rounded-lg"
                >
                  Iniciar Sesión
                </Button>
              </div>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-700 py-4">
        <div className="text-center">
          <p className="text-slate-300 italic">Footer</p>
        </div>
      </footer>
    </div>
  )
}
