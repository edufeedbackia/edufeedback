# Índice de Documentación - Sistema de Invitaciones y Asignaciones

Este directorio contiene tres documentos detallados sobre el flujo completo de invitaciones y asignaciones en el sistema:

## 1. REFERENCIA_RAPIDA.md (Inicio Aquí)
**Para:** Consultantes que necesitan información rápida
**Incluye:**
- Ubicación de archivos
- Endpoints principales
- Constraints críticos
- Flujo de errores comunes
- Variables de entorno
- Testing con curl
- Quick setup
- Debugging

**Tiempo de lectura:** 5-10 minutos

---

## 2. resumen_ejecutivo.md (Nivel Técnico)
**Para:** Desarrolladores que necesitan entender el flujo
**Incluye:**
- Árboles de decisiones ASCII para cada operación
- Query SQL importante
- Diagrama de relaciones entre tablas
- Tabla de archivos críticos y líneas de código
- Validaciones clave
- Issues/Gaps encontrados
- Flujo visual completo
- Queries útiles para debugging

**Tiempo de lectura:** 15-20 minutos

---

## 3. flujo_invitaciones_sistema.md (Referencia Completa)
**Para:** Arquitectos y especialistas
**Incluye:**
- Documentación de cada endpoint (5 endpoints)
- Flujo completo desde invitación hasta evaluación (5 fases)
- Estructura de todas las tablas involucradas
- Modelos Pydantic
- Flujo de autenticación
- Servicios (emails, OpenAI)
- Relaciones entre tablas
- Puntos críticos encontrados
- Lista completa de funciones por archivo
- Índices disponibles

**Tiempo de lectura:** 30-45 minutos

---

## Mapa de Navegación

```
¿Necesito información rápida?
└─→ REFERENCIA_RAPIDA.md

¿Necesito entender el flujo general?
└─→ resumen_ejecutivo.md
    ├─→ Árboles de decisiones
    ├─→ Diagramas ASCII
    └─→ Queries importantes

¿Necesito documentación completa?
└─→ flujo_invitaciones_sistema.md
    ├─→ Endpoints detallados
    ├─→ Tablas completas
    ├─→ Validaciones
    └─→ Services

¿Tengo un error específico?
└─→ REFERENCIA_RAPIDA.md → "Debugging Común"

¿Necesito entender constraints?
└─→ flujo_invitaciones_sistema.md → "Validaciones y Constraints"

¿Necesito ver security issues?
└─→ REFERENCIA_RAPIDA.md → "Security Issues Conocidas"
    O
    resumen_ejecutivo.md → "GAPS / ISSUES ENCONTRADOS"
```

---

## Archivos del Código - Ruta Completa

```
/Users/benjaminserranobarba/Desktop/Trabajo/valparaiso-login/backend/

Rutas principales:
├── src/routes/invitaciones.py
│   └── Endpoints: enviar, listar, cancelar, reenviar, validar
│
├── src/routes/asignaturas.py
│   └── Endpoints: crear-completa, matricular, desmatricular
│
├── src/routes/evaluaciones.py
│   └── Endpoints: habilitar, submit, listar, notas
│
├── src/routes/auth.py
│   └── Endpoints: login, registro-con-token
│
├── src/routes/alumnos.py
│   └── Endpoints: evaluaciones/pendientes, asignaturas, notas
│
├── src/models/schemas.py
│   └── Modelos: InvitacionCreate, RegistroConTokenRequest, etc.
│
├── src/services/
│   ├── openai_service.py → corregir_evaluacion()
│   └── email_service.py  → enviar_invitacion_asignatura()
│
├── src/config/database.py
│   └── Context manager: get_db()
│
├── migrations/001_add_invitaciones_pendientes.sql
│   └── Tabla invitaciones_pendientes con constraints
│
└── schema.sql
    └── Todas las tablas principales
```

---

## Flujo de Referencia Cruzada

### Si necesitas entender:

**"Error de ID duplicado al invitar"**
- REFERENCIA_RAPIDA.md → Flujo de Errores
- resumen_ejecutivo.md → GAPS/ISSUES (10.1)
- flujo_invitaciones_sistema.md → Constraint único (5.1)
- Archivo: `/backend/migrations/001_add_invitaciones_pendientes.sql` línea 18

**"Cómo se asignan alumnos a asignaturas"**
- REFERENCIA_RAPIDA.md → Puntos de Entrada (1)
- resumen_ejecutivo.md → ÁRBOL DE DECISIONES (Invitar alumno)
- flujo_invitaciones_sistema.md → Sección 2 (Flujo de asignación)
- Archivo: `/backend/src/routes/invitaciones.py` línea 71-100

**"Cómo verifica que alumno puede hacer evaluación"**
- REFERENCIA_RAPIDA.md → Debugging (Alumno no asignado)
- resumen_ejecutivo.md → Query 1 y ÁRBOL SUBMIT
- flujo_invitaciones_sistema.md → Fase 4 (Verificación)
- Archivo: `/backend/src/routes/evaluaciones.py` línea 309-314

**"Relación entre tablas"**
- REFERENCIA_RAPIDA.md → (sin detalle)
- resumen_ejecutivo.md → SCHEMA RELACIONES (diagrama ASCII)
- flujo_invitaciones_sistema.md → Sección 3 (Tablas) + 9 (Relaciones)

**"Validaciones y constraints"**
- REFERENCIA_RAPIDA.md → Constraints Críticos
- resumen_ejecutivo.md → Validaciones Clave (5 subsecciones)
- flujo_invitaciones_sistema.md → Sección 5 (Validaciones)

**"Cómo funciona OpenAI para corregir"**
- REFERENCIA_RAPIDA.md → (no detalle)
- resumen_ejecutivo.md → ÁRBOL SUBMIT (línea de OpenAI)
- flujo_invitaciones_sistema.md → (no detalle sobre OpenAI)
- Archivo: `/backend/src/services/openai_service.py` línea 13-123

---

## Tabla de Contenidos Rápida

| Tema | REFERENCIA_RAPIDA | resumen_ejecutivo | flujo_completo |
|------|------------------|------------------|----------------|
| Endpoints | Sí (lista) | No | Sí (detallado) |
| Constraints | Sí (tabla) | Sí (ascii) | Sí (SQL) |
| Árboles decisión | No | Sí (4 árboles) | No |
| Diagramas ASCII | No | Sí (3 diagramas) | No |
| Queries SQL | Sí (3 consultas) | Sí (3 queries) | No |
| Validaciones | Sí (resumido) | Sí (detallado) | Sí (SQL) |
| Modelos Pydantic | No | No | Sí |
| Services | No | No | Sí |
| Security Issues | Sí | Sí | No |
| Setup | Sí (pasos) | No | No |

---

## Notas Importantes

### Constraint Crítico
**UNIQUE(correo, asignatura_id)** en tabla `invitaciones_pendientes`
- Esto causa el error "ID duplicado" mencionado
- Está correctamente manejado en el código
- Se retorna mensaje descriptivo, no exception

### Verificación Alumno en Evaluación
**Línea crítica:** `/backend/src/routes/evaluaciones.py:309-314`
```python
if not cursor.fetchone():
    raise HTTPException(status_code=404, detail="El alumno no está asignado")
```
Esta validación es ESENCIAL para seguridad

### Security Gaps
1. profesor_email NO autenticado (recibido del cliente)
2. Sin validación de rol
3. Emails NO implementados
- Ver REFERENCIA_RAPIDA.md → "Security Issues Conocidas"

### Próximos Pasos
- JWT authentication
- Email con n8n
- Rate limiting
- Mejor error handling

---

## Cómo Usar Esta Documentación

### Para un nuevo desarrollador:
1. Leer REFERENCIA_RAPIDA.md (entrada rápida)
2. Ver resumen_ejecutivo.md → FLUJO VISUAL COMPLETO
3. Consultar archivo específico en resumen_ejecutivo.md → ARCHIVOS CRÍTICOS

### Para debugging:
1. REFERENCIA_RAPIDA.md → DEBUGGING COMÚN
2. Si no está → resumen_ejecutivo.md → GAPS/ISSUES
3. Si todavía no → flujo_completo.md → sección relevante

### Para feature development:
1. flujo_completo.md → leer sección completa
2. resumen_ejecutivo.md → ver árbol de decisiones
3. REFERENCIA_RAPIDA.md → consultar endpoint y modelo

---

## Archivos Generados

- **flujo_invitaciones_sistema.md** (13 KB) - Documentación completa
- **resumen_ejecutivo.md** (15 KB) - Diagramas y árboles
- **REFERENCIA_RAPIDA.md** (11 KB) - Consulta rápida
- **INDICE_DOCUMENTACION.md** (este archivo)

Generados: 2025-11-13

