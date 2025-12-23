// Tipo genérico para los pasos del tour (compatible con driver.js)
export type DriveStep = {
  element?: string
  popover?: {
    title?: string
    description?: string
    side?: "top" | "right" | "bottom" | "left"
    align?: "start" | "center" | "end"
  }
}

// Tipos de tours disponibles
export type TourType = "asignaturas" | "alumno-dashboard" | "asignatura-detalle" | "evaluaciones" | "crear-evaluacion" | "tomar-evaluacion" | "reportes"

// Configuración de tours para cada página
export const tours: Record<TourType, DriveStep[]> = {
  "alumno-dashboard": [
    {
      popover: {
        title: "¡Bienvenido a tu Dashboard!",
        description: "Este es tu espacio personal donde puedes ver tus asignaturas, evaluaciones pendientes y notificaciones. Vamos a hacer un recorrido rápido.",
      },
    },
    {
      popover: {
        title: "Tus Asignaturas",
        description: "En el panel principal verás todas las asignaturas en las que estás inscrito. Haz clic en cualquiera para ver sus evaluaciones y contenidos.",
        side: "top",
        align: "start",
      },
    },
    {
      popover: {
        title: "Próximas Evaluaciones",
        description: "Aquí aparecen tus evaluaciones pendientes con el tiempo restante para realizarlas. Mantente atento a las fechas límite.",
        side: "left",
        align: "start",
      },
    },
    {
      popover: {
        title: "Notificaciones",
        description: "Recibirás notificaciones cuando tus evaluaciones sean corregidas. Haz clic en ellas para ver tus resultados y retroalimentación.",
        side: "left",
        align: "start",
      },
    },
  ],
  asignaturas: [
    {
      popover: {
        title: "Bienvenido a tus Asignaturas",
        description: "Aquí puedes ver y gestionar todas tus asignaturas. Vamos a hacer un recorrido rápido.",
      },
    },
    {
      element: "#crear-asignatura-btn",
      popover: {
        title: "Crear Nueva Asignatura",
        description: "Haz clic aquí para crear una nueva asignatura. Podrás configurar su nombre, sección, carrera e invitar alumnos.",
        side: "bottom",
        align: "end",
      },
    },
    {
      element: "#asignaturas-grid",
      popover: {
        title: "Tus Asignaturas",
        description: "Aquí aparecen todas tus asignaturas. Haz clic en cualquiera para ver su contenido, evaluaciones y estudiantes.",
        side: "top",
        align: "center",
      },
    },
  ],
  "asignatura-detalle": [
    {
      popover: {
        title: "Vista de Asignatura",
        description: "Desde aquí puedes gestionar todo lo relacionado con esta asignatura: estudiantes, evaluaciones y configuración.",
      },
    },
    {
      element: "#agregar-evaluacion-btn",
      popover: {
        title: "Crear Evaluaciones",
        description: "Crea nuevas evaluaciones para tus estudiantes. Puedes incluir preguntas de desarrollo, alternativas y con IA.",
        side: "bottom",
        align: "start",
      },
    },
    {
      element: "#gestion-estudiantes",
      popover: {
        title: "Gestión de Estudiantes",
        description: "Visualiza y gestiona los estudiantes inscritos en esta asignatura.",
        side: "top",
        align: "start",
      },
    },
  ],
  evaluaciones: [
    {
      popover: {
        title: "Evaluaciones de la Asignatura",
        description: "Aquí puedes ver todas las evaluaciones creadas para esta asignatura.",
      },
    },
  ],
  "crear-evaluacion": [
    {
      popover: {
        title: "Crear Nueva Evaluación",
        description: "Vamos a crear una nueva evaluación paso a paso.",
      },
    },
    {
      element: "#evaluacion-titulo",
      popover: {
        title: "Título de la Evaluación",
        description: "Asigna un título descriptivo a tu evaluación.",
        side: "bottom",
        align: "start",
      },
    },
    {
      element: "#agregar-pregunta-btn",
      popover: {
        title: "Agregar Preguntas",
        description: "Puedes agregar diferentes tipos de preguntas: alternativas, desarrollo, o con evaluación de IA.",
        side: "right",
        align: "start",
      },
    },
    {
      element: "#puntajes-section",
      popover: {
        title: "Puntajes",
        description: "Configura el puntaje para cada pregunta. El sistema calculará automáticamente la nota final.",
        side: "left",
        align: "start",
      },
    },
  ],
  "tomar-evaluacion": [
    {
      popover: {
        title: "Realizar Evaluación",
        description: "Lee cuidadosamente cada pregunta y responde. Tu progreso se guarda automáticamente.",
      },
    },
    {
      element: "#preguntas-container",
      popover: {
        title: "Preguntas",
        description: "Responde cada pregunta. Para preguntas de desarrollo, puedes usar el editor de texto enriquecido.",
        side: "top",
        align: "center",
      },
    },
    {
      element: "#enviar-evaluacion-btn",
      popover: {
        title: "Enviar Evaluación",
        description: "Una vez que hayas respondido todas las preguntas, haz clic aquí para enviar tu evaluación.",
        side: "top",
        align: "end",
      },
    },
  ],
  reportes: [
    {
      popover: {
        title: "Reportes y Resultados",
        description: "Aquí puedes ver los resultados de las evaluaciones y el desempeño de los estudiantes.",
      },
    },
    {
      element: "#lista-estudiantes",
      popover: {
        title: "Resultados por Estudiante",
        description: "Haz clic en un estudiante para ver sus respuestas detalladas y retroalimentación.",
        side: "right",
        align: "start",
      },
    },
    {
      element: "#estadisticas-section",
      popover: {
        title: "Estadísticas",
        description: "Visualiza estadísticas generales del curso: promedios, distribución de notas, y más.",
        side: "left",
        align: "center",
      },
    },
  ],
}

// Configuración por defecto del driver
export const driverConfig = {
  showProgress: true,
  showButtons: ["next", "previous", "close"],
  progressText: "{{current}} de {{total}}",
  nextBtnText: "Siguiente",
  prevBtnText: "Anterior",
  doneBtnText: "Finalizar",
  popoverClass: "driver-popover-custom",
  animate: true,
  overlayColor: "black",
  stagePadding: 4,
  stageRadius: 8,
}
