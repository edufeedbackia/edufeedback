"use client"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Card, CardContent } from "@/components/ui/card"

export default function AlumnoPage() {
  const router = useRouter()

  const asignaturas = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    nombre: "Nombre Asignatura",
    seccion: "S1",
    carrera: "Carrera",
  }))

  const proximasEvaluaciones = [
    "Asignatura - Evaluación dd/mm/aaaa hh:mm",
    "Asignatura - Evaluación dd/mm/aaaa hh:mm",
    "Asignatura - Evaluación dd/mm/aaaa hh:mm",
    "Asignatura - Evaluación dd/mm/aaaa hh:mm",
    "Asignatura - Evaluación dd/mm/aaaa hh:mm",
    "Asignatura - Evaluación dd/mm/aaaa hh:mm",
    "Asignatura - Evaluación dd/mm/aaaa hh:mm",
    "Asignatura - Evaluación dd/mm/aaaa hh:mm",
    "Asignatura - Evaluación dd/mm/aaaa hh:mm",
  ]

  const notificaciones = [
    "Asignatura - Evaluación Reporte Disponible",
    "Asignatura - Evaluación Reporte Disponible",
    "Asignatura - Evaluación Reporte Disponible",
    "Asignatura - Evaluación Reporte Disponible",
    "Asignatura - Evaluación Reporte Disponible",
    "Asignatura - Evaluación Reporte Disponible",
    "Asignatura - Evaluación",
  ]

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <div className="flex-1 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-3">
              <h1 className="text-3xl font-bold text-slate-700 mb-6">Asignaturas</h1>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {asignaturas.map((asignatura) => (
                  <Card
                    key={asignatura.id}
                    className="bg-gradient-to-br from-slate-700 to-slate-800 text-white border-0 hover:from-slate-600 hover:to-slate-700 transition-all cursor-pointer"
                    onClick={() => router.push(`/alumno/asignaturas/${asignatura.id}`)}
                  >
                    <CardContent className="p-6 relative overflow-hidden">
                      <div className="absolute inset-0 opacity-10">
                        <div className="absolute top-0 right-0 w-20 h-20 border-2 border-white transform rotate-45 translate-x-10 -translate-y-10"></div>
                        <div className="absolute bottom-0 left-0 w-16 h-16 border-2 border-white transform rotate-45 -translate-x-8 translate-y-8"></div>
                        <div className="absolute top-1/2 left-1/2 w-12 h-12 border border-white transform rotate-45 -translate-x-6 -translate-y-6"></div>
                      </div>

                      <div className="relative z-10">
                        <h3 className="text-lg font-semibold mb-2">{asignatura.nombre}</h3>
                        <p className="text-sm opacity-90 mb-1">Sección: {asignatura.seccion}</p>
                        <p className="text-sm opacity-90">{asignatura.carrera}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div className="lg:col-span-1 space-y-6">
              <h1 className="text-3xl font-bold text-slate-700">Alertas</h1>

              <Card className="bg-blue-600 text-white border-0">
                <CardContent className="p-4">
                  <h3 className="text-lg font-semibold mb-4">Próximas Evaluaciones</h3>
                  <div className="space-y-2">
                    {proximasEvaluaciones.map((evaluacion, index) => (
                      <div key={index} className="text-sm opacity-90 py-1">
                        {evaluacion}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-blue-600 text-white border-0">
                <CardContent className="p-4">
                  <h3 className="text-lg font-semibold mb-4">Notificaciones</h3>
                  <div className="space-y-2">
                    {notificaciones.map((notificacion, index) => (
                      <div key={index} className="text-sm opacity-90 py-1">
                        {notificacion}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
