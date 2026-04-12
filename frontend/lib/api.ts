import { config } from "./config"

export function getToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("token")
}

export function setToken(token: string) {
  localStorage.setItem("token", token)
}

export function clearSession() {
  localStorage.removeItem("token")
  localStorage.removeItem("userEmail")
  localStorage.removeItem("userRole")
}

/**
 * Fetch autenticado. Agrega el header Authorization automáticamente.
 * Si recibe 401, redirige al login.
 */
export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken()

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  // Solo agregar Content-Type si no es FormData
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json"
  }

  const response = await fetch(`${config.apiUrl}${path}`, {
    ...options,
    headers,
  })

  if (response.status === 401) {
    clearSession()
    window.location.href = "/"
    throw new Error("Sesión expirada")
  }

  return response
}
