"use client"

import { useState, useEffect } from "react"
import Header from "@/components/header"

export default function TomarEvaluacionPage({
  params,
}: {
  params: { id: string; evaluacionId: string }
}) {
  const [tipoEvaluacion, setTipoEvaluacion] = useState<"multiple" | "abierta">("multiple")
  const [respuestas, setRespuestas] = useState<Record<string, string>>({})

  // Simular diferentes tipos de evaluación basado en el ID
  useEffect(() => {
    const evaluacionNum = Number.parseInt(params.evaluacionId)
    setTipoEvaluacion(evaluacionNum % 2 === 0 ? "abierta" : "multiple")
  }, [params.evaluacionId])

  const handleRespuestaMultiple = (pregunta: string, opcion: string) => {
    setRespuestas((prev) => ({
      ...prev,
      [pregunta]: opcion,
    }))
  }

  const handleRespuestaAbierta = (pregunta: string, texto: string) => {
    setRespuestas((prev) => ({
      ...prev,
      [pregunta]: texto,
    }))
  }

  const handleEnviar = () => {
    console.log("Respuestas enviadas:", respuestas)
    // Aquí se enviarían las respuestas al servidor
    alert("Evaluación enviada correctamente")
  }

  const preguntas = [
    {
      id: "1",
      texto:
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Mauris tincidunt sollicitudin lacus sed viverra. Praesent volutpat sed turpis non viverra.",
      opciones: ["Opción 1", "Opción 2", "Opción 3", "Opción 4", "Opción 5"],
    },
    {
      id: "2",
      texto: "Sed ligula arcu, posuere at finibus vitae, consectetur nec diam.",
      opciones: ["Opción 1", "Opción 2", "Opción 3", "Opción 4", "Opción 5"],
    },
    {
      id: "3",
      texto:
        "Sed accumsan ante erat, in scelerisque massa luctus eget. Nam eu quam quis ligula scelerisque lobortis id condimentum massa. Etiam ultrices elit in scelerisque imperdiet.",
      opciones: ["Opción 1", "Opción 2", "Opción 3", "Opción 4", "Opción 5"],
    },
    {
      id: "4",
      texto:
        "Duis et nisl justo. In vel odio quam. Aliquam tincidunt vel mauris vel fringilla. Suspendisse eget nulla rutrum, faucibus lacus sit amet, aliquet ipsum.",
      opciones: ["Opción 1", "Opción 2", "Opción 3", "Opción 4", "Opción 5"],
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Header showUserIcon={true} />

      <div className="container mx-auto px-4 py-6">
        {/* Breadcrumb */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-700 mb-2">
            Nombre Asignatura {">"} Evaluación {params.evaluacionId}
          </h1>
          <div className="flex gap-6 text-sm text-slate-600">
            <span>
              <strong>Fecha:</strong> dd/mm/aaaa
            </span>
            <span>
              <strong>Hora:</strong> hh:mm
            </span>
          </div>
        </div>

        {/* Instrucciones */}
        <div className="bg-blue-600 text-white p-6 rounded-lg mb-6">
          <h2 className="text-lg font-semibold mb-3">Instrucciones</h2>
          <p className="leading-relaxed">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et
            dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex
            ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat
            nulla pariatur.
          </p>
        </div>

        {/* Formulario de evaluación */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="space-y-8">
            {preguntas.map((pregunta, index) => (
              <div key={pregunta.id} className="border-b border-gray-100 pb-6 last:border-b-0">
                <h3 className="font-medium text-slate-800 mb-4">
                  {index + 1}. {pregunta.texto}
                </h3>

                {tipoEvaluacion === "multiple" ? (
                  <div className="space-y-2">
                    {pregunta.opciones.map((opcion, opcionIndex) => (
                      <label key={opcionIndex} className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="radio"
                          name={`pregunta-${pregunta.id}`}
                          value={opcion}
                          onChange={(e) => handleRespuestaMultiple(pregunta.id, e.target.value)}
                          className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                        <span className="text-slate-700">{opcion}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea
                    placeholder="Escribe tu respuesta aquí..."
                    value={respuestas[pregunta.id] || ""}
                    onChange={(e) => handleRespuestaAbierta(pregunta.id, e.target.value)}
                    className="w-full h-32 p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Botones de acción */}
          <div className="flex justify-center gap-4 mt-8 pt-6 border-t border-gray-100">
            <button
              onClick={() => window.history.back()}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleEnviar}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Enviar
            </button>
          </div>
        </div>

        {/* Botón flotante de ayuda (solo para evaluaciones abiertas) */}
        {tipoEvaluacion === "abierta" && (
          <button className="fixed bottom-6 right-6 w-12 h-12 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 transition-colors flex items-center justify-center font-semibold">
            B
          </button>
        )}
      </div>
    </div>
  )
}
