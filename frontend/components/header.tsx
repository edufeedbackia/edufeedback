"use client"

import Image from "next/image"
import { User, LogOut, Sun, Moon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { useTheme } from "next-themes"

interface HeaderProps {
  showUserIcon?: boolean
}

export function Header({ showUserIcon = true }: HeaderProps) {
  const router = useRouter()
  const [showDropdown, setShowDropdown] = useState(false)
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  const handleLogout = () => {
    router.push("/")
    setShowDropdown(false)
  }

  return (
    <header className="px-8 py-4 bg-primary">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-8">
          <div className="p-2 rounded">
            <Image
              src="/images/logo_uv.png"
              alt="Universidad de Valparaíso"
              width={100}
              height={50}
              className="object-contain"
            />
          </div>
          <div className="p-2 rounded">
            <Image
              src="/images/design-mode/color_MinEducacion.png"
              alt="Ministerio de Educación"
              width={100}
              height={50}
              className="object-contain"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Dark mode toggle */}
          {mounted && (
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="bg-white/20 hover:bg-white/30 text-white rounded-full p-2 transition-colors"
              aria-label="Cambiar tema"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          )}

          {showUserIcon && (
            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="bg-white rounded-full p-2 hover:bg-gray-100 transition-colors"
              >
                <User className="w-6 h-6 text-primary" />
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
      </div>

      {showDropdown && <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />}
    </header>
  )
}

export default Header
