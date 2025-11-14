# Requerimientos Funcionales del Proyecto

## Sistema de Gestión Académica - Universidad de Valparaíso

---

## 1. AUTENTICACIÓN Y CONTROL DE ACCESO

### RF-001: Inicio de sesión
- El sistema debe permitir login con email y contraseña
- El sistema debe validar credenciales contra la base de datos
- El sistema debe usar hash SHA-256 para contraseñas

### RF-002: Gestión de roles
- El sistema debe soportar 3 roles: alumno, profesor, admin
- El sistema debe redirigir según rol:
  - Alumno → Dashboard `/alumno`
  - Profesor → Lista asignaturas `/asignaturas`
  - Admin → Panel admin `/admin`

### RF-003: Sesión de usuario
- El sistema debe mantener sesión en localStorage (email, rol)
- El sistema debe permitir cerrar sesión

---

## 2. GESTIÓN DE ASIGNATURAS (PROFESOR)

### RF-004: Crear asignatura completa
- El profesor debe poder crear asignatura con: nombre, descripción, carrera, sección
- El sistema debe asignar automáticamente al profesor como docente
- El sistema debe permitir invitar múltiples alumnos por correo
- El sistema debe validar formato de emails
- El sistema debe verificar que alumnos estén registrados
- El sistema debe preparar notificaciones de invitación

### RF-005: Visualizar asignaturas
- El profesor debe ver lista de sus asignaturas en formato cards
- El sistema debe mostrar información: nombre, código, sección
- El sistema debe permitir acceso al detalle de cada asignatura

### RF-006: Gestionar alumnos de asignatura
- El profesor debe poder matricular alumnos en asignatura
- El profesor debe poder desmatricular alumnos
- El profesor debe ver lista de alumnos inscritos

---

## 3. GESTIÓN DE EVALUACIONES (PROFESOR)

### RF-007: Crear evaluación con IA
- El profesor debe poder crear evaluaciones mediante chatbot IA
- El sistema debe generar preguntas automáticamente vía conversación
- El sistema debe mantener contexto de conversación (sessionId)
- El profesor debe poder especificar: título, fecha, hora
- El sistema debe mostrar preview de preguntas generadas
- El sistema debe integrar con n8n cloud via webhook

### RF-008: Gestionar evaluaciones
- El profesor debe poder ver detalle de evaluación
- El profesor debe ver lista de alumnos con estado (completada/pendiente)
- El sistema debe mostrar notas obtenidas
- El profesor debe poder exportar a Excel/PDF (preparado)

### RF-009: Gestionar notas
- El profesor debe poder registrar notas manualmente
- El profesor debe poder actualizar notas existentes
- El sistema debe validar rango de notas: 1.0 - 7.0
- El sistema debe asociar notas con alumno y evaluación

### RF-010: Ver reportes de alumnos
- El profesor debe poder acceder a reporte individual por alumno
- El profesor debe ver análisis detallado de desempeño

---

## 4. VISTA ALUMNO

### RF-011: Dashboard alumno
- El alumno debe ver grid con sus asignaturas inscritas
- El alumno debe ver panel "Próximas Evaluaciones" con evaluaciones pendientes
- El alumno debe ver panel de notificaciones
- El alumno debe poder acceder al detalle de cada asignatura

### RF-012: Vista asignatura alumno
- El alumno debe ver tabs: "Rendidas" / "Por Rendir"
- El sistema debe mostrar evaluaciones por rendir con fecha y hora
- El sistema debe mostrar evaluaciones rendidas con badge "Reporte Disponible"
- El alumno debe poder acceder a tomar evaluación o ver reporte

---

## 5. RENDIR EVALUACIONES (ALUMNO)

### RF-013: Tomar evaluación
- El alumno debe poder rendir evaluaciones de selección múltiple
- El alumno debe poder rendir evaluaciones de respuesta abierta
- El sistema debe mostrar instrucciones claras
- El sistema debe capturar respuestas del alumno
- El alumno debe poder enviar o cancelar evaluación
- El sistema debe confirmar envío de respuestas

### RF-014: Asistencia durante evaluación
- El sistema debe proveer botón de ayuda flotante (evaluaciones abiertas)
- El sistema debe mantener estado de respuestas en memoria

---

## 6. REPORTES PERSONALIZADOS CON IA

### RF-015: Visualización de nota
- El sistema debe mostrar nota final destacada
- El sistema debe usar código de colores:
  - Azul: nota ≥ 4.0 (aprobado)
  - Rojo: nota < 4.0 (reprobado)
  - Gris: ausente

### RF-016: Métricas personalizadas
- El sistema debe generar 4 métricas específicas del desempeño:
  - Reconocimiento de Patrones
  - Modelos de Ingresos
  - Timing de Reconocimiento
  - Casos Prácticos
- Cada métrica debe tener: valor (1-10), descripción, color según nivel

### RF-017: Análisis con IA
- El sistema debe generar análisis personalizado con:
  - Fortalezas identificadas
  - Áreas de mejora prioritarias
  - Patrón de errores detectado
  - Recomendación estratégica
- El análisis debe adaptarse dinámicamente según nota obtenida

### RF-018: Recomendaciones específicas
- El sistema debe generar 4 recomendaciones personalizadas
- Las recomendaciones deben enfocarse en debilidades detectadas
- Cada recomendación debe incluir: título y descripción detallada

### RF-019: Ejercicios prácticos
- El sistema debe sugerir 4 ejercicios prácticos graduados
- Cada ejercicio debe incluir: título, descripción, nivel de dificultad
- El alumno debe poder solicitar ejercicios específicos

### RF-020: Gráfico de progreso
- El sistema debe mostrar gráfico de barras con todas las evaluaciones
- El sistema debe calcular y mostrar tendencia de mejora
- El sistema debe comparar notas entre evaluaciones
- El sistema debe identificar progresión positiva o áreas de mejora

---

## 7. GESTIÓN DE DATOS

### RF-021: CRUD Usuarios
- El sistema debe permitir crear, leer, actualizar y eliminar usuarios
- El sistema debe asociar cada usuario con un rol

### RF-022: CRUD Profesores
- El sistema debe gestionar información de profesores: nombre, correo
- El sistema debe vincular profesor con usuario
- El sistema debe listar profesores registrados

### RF-023: CRUD Alumnos
- El sistema debe gestionar información de alumnos: nombre, correo, malla
- El sistema debe vincular alumno con usuario
- El sistema debe listar alumnos registrados
- El sistema debe permitir consultar alumno por correo

### RF-024: Consultas especializadas
- El sistema debe listar asignaturas por profesor (por ID o email)
- El sistema debe listar asignaturas por alumno
- El sistema debe listar evaluaciones pendientes por alumno
- El sistema debe listar evaluaciones de asignatura con estado (rendida/pendiente)
- El sistema debe listar notas por alumno

---

## 8. INTEGRACIÓN Y SERVICIOS EXTERNOS

### RF-025: Integración n8n
- El sistema debe proveer proxy para chatbot de n8n
- El sistema debe manejar sesiones de conversación únicas
- El sistema debe gestionar timeout de 30 segundos
- El sistema debe evitar problemas de CORS

### RF-026: Servicio de emails (preparado)
- El sistema debe poder enviar invitaciones a asignaturas
- El sistema debe formatear datos para webhooks de n8n
- El sistema debe registrar envíos de emails

---

## 9. INTERFAZ Y EXPERIENCIA DE USUARIO

### RF-027: Navegación
- El sistema debe proveer breadcrumbs en vistas anidadas
- El sistema debe incluir botones "Volver" contextuales
- El sistema debe mostrar header con logos institucionales

### RF-028: Responsive design
- La interfaz debe ser responsive y adaptarse a diferentes dispositivos
- Los componentes deben usar Tailwind CSS para estilos

### RF-029: Componentes reutilizables
- El sistema debe usar librería de componentes UI consistente (Shadcn/ui)
- El sistema debe incluir: buttons, cards, tabs, badges, progress, alerts, etc.

---

## 10. SEGURIDAD Y VALIDACIONES

### RF-030: Validación de datos
- El sistema debe validar formato de emails con regex
- El sistema debe validar rangos de notas (1.0-7.0)
- El sistema debe usar validación con Pydantic en backend
- El sistema debe usar validación con Zod en frontend

### RF-031: Integridad referencial
- El sistema debe mantener relaciones entre tablas con foreign keys
- El sistema debe hacer rollback automático en caso de error
- El sistema debe usar transacciones para operaciones críticas

---

## Resumen Estadístico

- **Total de requerimientos funcionales**: 31
- **Módulos principales**: 10
- **Roles soportados**: 3 (alumno, profesor, admin)
- **Entidades principales**: 7 (usuario, profesor, alumno, asignatura, evaluación, notas, relaciones)
- **Endpoints API**: 45+
- **Rutas frontend**: 12+

---

## Características Destacadas

### Requerimientos innovadores:
- **RF-007**: Generación de evaluaciones con IA conversacional
- **RF-015 a RF-020**: Reportes ultra personalizados con análisis de IA
- **RF-017**: Análisis de patrones de error y recomendaciones específicas
- **RF-018**: Recomendaciones pedagógicas personalizadas
- **RF-020**: Visualización de progreso académico con tendencias

---

## Stack Tecnológico

### Backend
- FastAPI 0.115.5
- SQLite3
- Pydantic 2.10.3
- Uvicorn 0.32.1
- HTTPX 0.27.0

### Frontend
- Next.js 14.2.25 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4.1.9
- Radix UI + Shadcn/ui
- Recharts

### Integraciones
- n8n Cloud (Workflow automation + Chatbot IA)
- Servicios de email (preparado)

---

## Estructura de Base de Datos

### Tablas principales:
1. **usuario** - Autenticación y roles
2. **profesor** - Información docentes
3. **alumno** - Información estudiantes
4. **asignatura** - Catálogo de materias
5. **evaluacion** - Evaluaciones programadas
6. **profesor_asignatura** - Relación N-M
7. **alumno_asignatura** - Matrícula
8. **alumno_evaluacion** - Notas y resultados

---

## Endpoints API Principales

### Autenticación
- `POST /auth/login`

### Usuarios
- `POST /usuarios/`
- `GET /usuarios/`
- `GET /usuarios/{id}`
- `DELETE /usuarios/{id}`

### Profesores
- `POST /profesores/`
- `GET /profesores/`
- `GET /profesores/{id}`
- `PUT /profesores/{id}`
- `DELETE /profesores/{id}`
- `GET /profesores/{id}/asignaturas`
- `GET /profesores/email/{email}/asignaturas`

### Alumnos
- `POST /alumnos/`
- `GET /alumnos/`
- `GET /alumnos/correo/{correo}`
- `GET /alumnos/{id}`
- `PUT /alumnos/{id}`
- `DELETE /alumnos/{id}`
- `GET /alumnos/{id}/asignaturas`
- `GET /alumnos/{id}/notas`
- `GET /alumnos/{id}/evaluaciones/pendientes`
- `GET /alumnos/{id}/asignaturas/{asignatura_id}/evaluaciones`

### Asignaturas
- `POST /asignaturas/`
- `POST /asignaturas/crear-completa`
- `GET /asignaturas/`
- `GET /asignaturas/{id}`
- `PUT /asignaturas/{id}`
- `DELETE /asignaturas/{id}`
- `POST /asignaturas/{id}/profesores`
- `DELETE /asignaturas/{id}/profesores/{profesor_id}`
- `POST /asignaturas/{id}/alumnos`
- `DELETE /asignaturas/{id}/alumnos/{alumno_id}`
- `GET /asignaturas/{id}/alumnos`
- `GET /asignaturas/{id}/profesores`
- `GET /asignaturas/{id}/evaluaciones`

### Evaluaciones
- `POST /evaluaciones/`
- `GET /evaluaciones/`
- `GET /evaluaciones/{id}`
- `PUT /evaluaciones/{id}`
- `DELETE /evaluaciones/{id}`
- `POST /evaluaciones/{id}/notas`
- `PUT /evaluaciones/{id}/notas/{alumno_id}`
- `GET /evaluaciones/{id}/notas`
- `GET /evaluaciones/{id}/alumnos`

### N8N
- `POST /n8n/chat`

---

## Rutas Frontend Principales

### Públicas
- `/` - Login

### Alumno
- `/alumno` - Dashboard
- `/alumno/asignaturas/[id]` - Detalle asignatura
- `/alumno/asignaturas/[id]/evaluaciones/[evaluacionId]/tomar` - Rendir evaluación
- `/alumno/asignaturas/[id]/evaluaciones/[evaluacionId]/reporte` - Ver reporte

### Profesor
- `/asignaturas` - Lista asignaturas
- `/asignaturas/[id]` - Detalle asignatura
- `/asignaturas/[id]/agregar-evaluacion` - Crear evaluación con IA
- `/asignaturas/[id]/evaluaciones/[evaluacionId]` - Detalle evaluación
- `/asignaturas/[id]/evaluaciones/[evaluacionId]/reporte/[estudianteId]` - Reporte alumno

---

*Documento generado el 2025-11-04*
*Universidad de Valparaíso + Ministerio de Educación*
