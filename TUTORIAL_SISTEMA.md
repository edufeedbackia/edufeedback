# Sistema de Tutorial Interactivo

## Descripción

El sistema de tutorial interactivo permite guiar a los usuarios a través de las diferentes funcionalidades de la plataforma SIMEAI. Utiliza Driver.js para crear recorridos paso a paso con destacados visuales y explicaciones contextuales.

## Características

- **Botón de ayuda flotante**: Visible en todas las páginas después del login
- **Múltiples tutoriales**: Diferentes tours para cada sección de la aplicación
- **Auto-inicio opcional**: Los tutoriales pueden mostrarse automáticamente en la primera visita
- **Persistencia**: El sistema recuerda qué tutoriales ya ha visto el usuario
- **Diseño personalizado**: Estilos adaptados al diseño de SIMEAI

## Estructura de Archivos

```
frontend/
├── components/
│   ├── tutorial-provider.tsx    # Contexto y lógica del tutorial
│   └── tutorial-button.tsx      # Botón flotante de ayuda
├── lib/
│   ├── tutorial-config.ts       # Configuración de tours
│   └── hooks/
│       └── use-auto-tutorial.ts # Hook para auto-inicio
└── app/
    └── globals.css              # Estilos personalizados
```

## Uso Básico

### 1. Activar manualmente un tutorial

Los usuarios pueden hacer clic en el botón flotante de ayuda (esquina inferior derecha) y seleccionar el tutorial que desean ver.

### 2. Tutorial automático en primera visita

Para que un tutorial se muestre automáticamente la primera vez que un usuario visita una página:

```typescript
"use client"

import { useAutoTutorial } from "@/lib/hooks/use-auto-tutorial"

export default function AsignaturasPage() {
  // Mostrar tutorial automáticamente en la primera visita
  useAutoTutorial("asignaturas", {
    enabled: true,  // Activar auto-inicio
    delay: 1500,    // Esperar 1.5 segundos antes de mostrar
  })

  return (
    // ... tu código
  )
}
```

### 3. Iniciar un tutorial programáticamente

```typescript
"use client"

import { useTutorial } from "@/components/tutorial-provider"

export default function MiComponente() {
  const { startTour } = useTutorial()

  const handleHelp = () => {
    startTour("asignaturas")
  }

  return (
    <button onClick={handleHelp}>
      Mostrar Tutorial
    </button>
  )
}
```

## Crear un Nuevo Tutorial

### Paso 1: Definir el tour

Edita `frontend/lib/tutorial-config.ts` y agrega tu nuevo tour:

```typescript
export type TourType = "login" | "asignaturas" | "mi-nuevo-tour"

export const tours: Record<TourType, DriveStep[]> = {
  // ... otros tours
  "mi-nuevo-tour": [
    {
      popover: {
        title: "Bienvenido",
        description: "Esta es la introducción de tu tour.",
      },
    },
    {
      element: "#mi-elemento",
      popover: {
        title: "Este es un elemento importante",
        description: "Explicación de lo que hace este elemento.",
        side: "bottom",
        align: "start",
      },
    },
  ],
}
```

### Paso 2: Agregar IDs a los elementos

En tu página/componente, agrega IDs a los elementos que quieres destacar:

```tsx
<div>
  <button id="mi-elemento">
    Botón Importante
  </button>

  <section id="mi-seccion">
    Contenido relevante
  </section>
</div>
```

### Paso 3: Agregar opción al menú de tutoriales

Edita `frontend/components/tutorial-button.tsx` y agrega tu nuevo tutorial a `tutorialOptions`:

```typescript
const tutorialOptions: TutorialOption[] = [
  // ... otras opciones
  {
    type: "mi-nuevo-tour",
    label: "Mi Nueva Funcionalidad",
    description: "Aprende a usar esta nueva funcionalidad",
    icon: <Star className="w-5 h-5" />,
  },
]
```

## Configuración Avanzada

### Personalizar el comportamiento del driver

Edita `frontend/lib/tutorial-config.ts`:

```typescript
export const driverConfig = {
  showProgress: true,           // Mostrar "X de Y"
  showButtons: ["next", "previous", "close"],
  progressText: "{{current}} de {{total}}",
  nextBtnText: "Siguiente",
  prevBtnText: "Anterior",
  doneBtnText: "Finalizar",
  animate: true,               // Animaciones
  overlayColor: "black",       // Color del overlay
  stagePadding: 4,            // Espaciado alrededor del elemento
  stageRadius: 8,             // Radio de borde del elemento destacado
}
```

### Posicionamiento del popover

```typescript
{
  element: "#mi-elemento",
  popover: {
    title: "Título",
    description: "Descripción",
    side: "top" | "right" | "bottom" | "left",
    align: "start" | "center" | "end",
  },
}
```

## Resetear Tutoriales

Para testing o permitir que los usuarios vuelvan a ver los tutoriales:

```typescript
import { resetTutorials } from "@/lib/hooks/use-auto-tutorial"

// Resetear un tutorial específico
resetTutorials("asignaturas")

// Resetear todos los tutoriales
resetTutorials()
```

## Funciones Disponibles

### `useTutorial()`

Hook principal para controlar el tutorial:

```typescript
const { startTour, isActive, currentTour } = useTutorial()

// startTour(tourType: TourType): void
// - Inicia un tour específico

// isActive: boolean
// - Indica si hay un tour activo en este momento

// currentTour: TourType | null
// - El tour que está actualmente activo
```

### `useAutoTutorial()`

Hook para auto-inicio de tutoriales:

```typescript
useAutoTutorial(tourType, options)

// tourType: TourType - El tipo de tour a mostrar
// options.enabled: boolean - Si está habilitado (default: true)
// options.delay: number - Delay en ms antes de mostrar (default: 1000)
```

## Mejores Prácticas

1. **IDs únicos y descriptivos**: Usa IDs claros como `#crear-asignatura-btn` en lugar de `#btn1`

2. **Textos concisos**: Mantén los títulos cortos (3-5 palabras) y las descripciones claras (1-2 oraciones)

3. **Orden lógico**: Organiza los pasos del tutorial en el orden natural de uso

4. **No sobresaturar**: Limita los tours a 5-7 pasos máximo para no abrumar al usuario

5. **Testing**: Prueba cada tutorial en diferentes tamaños de pantalla

6. **Actualización**: Mantén los tutoriales actualizados cuando cambies la UI

## Solución de Problemas

### El elemento no se resalta

- Verifica que el ID coincida exactamente (incluyendo mayúsculas/minúsculas)
- Asegúrate de que el elemento existe en el DOM cuando se inicia el tour
- Usa el delay en `useAutoTutorial` si el elemento tarda en cargar

### El popover aparece en el lugar incorrecto

- Ajusta las propiedades `side` y `align` en la configuración del paso
- Verifica que el elemento tenga suficiente espacio alrededor

### El tutorial no se muestra automáticamente

- Verifica que `useAutoTutorial` esté en un componente cliente (`"use client"`)
- Confirma que el usuario no ha visto el tutorial antes (revisa localStorage)
- Usa `resetTutorials()` para limpiar el estado y probar de nuevo

## Recursos Adicionales

- [Documentación de Driver.js](https://driverjs.com/)
- [Ejemplos de Driver.js](https://driverjs.com/docs/examples)
