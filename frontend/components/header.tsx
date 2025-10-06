"use client"

import Image from "next/image"
import { User, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

interface HeaderProps {
  showUserIcon?: boolean
}

export function Header({ showUserIcon = true }: HeaderProps) {
  const router = useRouter()
  const [showDropdown, setShowDropdown] = useState(false)

  const handleLogout = () => {
    router.push("/")
    setShowDropdown(false)
  }

  return (
    <header className="bg-slate-700 px-8 py-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-8">
          <div className="bg-white p-2 rounded">
            <Image
              src="https://uv.cl/images/descargas-corporativas/uv_logo_alta_rgba_azul-2023.png"
              alt="Universidad de Valparaíso"
              width={100}
              height={50}
              className="object-contain"
            />
          </div>
          <div className="bg-white p-2 rounded">
            <Image
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/design-mode-images/color_MinEducacion-s4rH6qVQcHE5LXerQQDVidxrPJI690.png"
              alt="Ministerio de Educación"
              width={100}
              height={50}
              className="object-contain"
            />
          </div>
        </div>

        {showUserIcon && (
          <div className="relative">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="bg-white rounded-full p-2 hover:bg-gray-100 transition-colors"
            >
              <User className="w-6 h-6 text-slate-700" />
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                <button
                  onClick={handleLogout}
                  className="w-full px-4 py-2 text-left text-gray-700 hover:bg-gray-100 flex items-center gap-2 rounded-md transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Cerrar Sesión
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {showDropdown && <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />}
    </header>
  )
}

export default Header
