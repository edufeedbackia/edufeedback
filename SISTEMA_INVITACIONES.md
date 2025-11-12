# 🎓 Sistema de Gestión de Estudiantes e Invitaciones

## 📋 Resumen de Implementación

Se ha implementado un **sistema completo de gestión de estudiantes** que permite:
- ✅ Invitar alumnos que NO tienen cuenta (con registro automático)
- ✅ Matricular alumnos que YA tienen cuenta
- ✅ Ver alumnos registrados e invitaciones pendientes
- ✅ Gestionar estudiantes después de crear la asignatura
- ✅ Cancelar invitaciones pendientes
- ✅ Compartir links de registro

---

## 🏗️ Arquitectura Implementada

### **Backend**

#### 1. Nueva Tabla en BD: `invitaciones_pendientes`
```sql
- id: ID único
- correo: Email del alumno invitado
- asignatura_id: Asignatura a la que fue invitado
- token: Token único (UUID) para validar registro
- fecha_invitacion: Cuándo se creó la invitación
- fecha_expiracion: 7 días desde creación
- usado: Si ya se registró
- fecha_uso: Cuándo completó el registro
- invitado_por: Email del profesor que invitó
```

**Archivo:** `backend/migrations/001_add_invitaciones_pendientes.sql`

#### 2. Nuevos Schemas Pydantic
- `InvitacionCreate`: Para crear invitaciones
- `InvitacionResponse`: Respuesta de invitaciones
- `RegistroConTokenRequest`: Datos para registro con token
- `RegistroConTokenResponse`: Respuesta del registro
- `InvitacionesListResponse`: Lista completa de alumnos e invitaciones

**Archivo:** `backend/src/models/schemas.py`

#### 3. Nuevos Endpoints

**Archivo:** `backend/src/routes/invitaciones.py`

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/invitaciones/enviar` | POST | Envía invitaciones (matricula si existe, crea invitación si no) |
| `/invitaciones/asignatura/{id}/lista` | GET | Lista alumnos + invitaciones pendientes |
| `/invitaciones/{id}` | DELETE | Cancela invitación pendiente |
| `/invitaciones/{id}/reenviar` | POST | Reenvía invitación |
| `/invitaciones/validar/{token}` | GET | Valida token de invitación |

**Archivo:** `backend/src/routes/auth.py`

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/auth/registro-con-token` | POST | Registra alumno nuevo con token |

#### 4. Endpoint Modificado

**Archivo:** `backend/src/routes/asignaturas.py`

- `POST /asignaturas/crear-completa`: Ahora maneja ambos casos (matricular existentes, crear invitaciones para nuevos)

---

### **Frontend**

#### 1. Página de Registro Público
**Archivo:** `frontend/app/registro/page.tsx`

- URL: `/registro?token=abc123xyz`
- Valida token automáticamente
- Muestra info de asignatura
- Formulario de registro con nombre, contraseña, malla
- Al registrarse: crea cuenta + matricula en asignatura

#### 2. Componente de Gestión de Estudiantes
**Archivo:** `frontend/components/gestion-estudiantes.tsx`

**Características:**
- 📊 Estadísticas: # de alumnos registrados y # de invitaciones pendientes
- 📝 Tabla de alumnos registrados (nombre, correo, malla)
- ⏳ Tabla de invitaciones pendientes (correo, fecha, link)
- ➕ Botón "Invitar Alumnos" (modal con textarea para correos)
- 🔗 Botón "Copiar Link" por cada invitación pendiente
- 🗑️ Eliminar alumnos o cancelar invitaciones
- 🔄 Recarga automática después de cada acción

#### 3. Página de Asignatura Modificada
**Archivo:** `frontend/app/asignaturas/[id]/page.tsx`

- Agregado sistema de **tabs**: "Evaluaciones" y "Estudiantes"
- Tab "Estudiantes" muestra el componente `GestionEstudiantes`

---

## 🚀 Flujo de Uso

### **Caso 1: Invitar Alumnos al Crear Asignatura**

1. Profesor va a `/asignaturas`
2. Click en "Crear Asignatura"
3. Llena datos básicos
4. En campo "Invitar Alumnos", ingresa correos separados por coma:
   ```
   alumno1@uv.cl, alumno2@uv.cl, nuevo@uv.cl
   ```
5. Click "Crear"
6. **Resultado:**
   - `alumno1@uv.cl` y `alumno2@uv.cl` (si existen): Matriculados automáticamente
   - `nuevo@uv.cl` (si NO existe): Invitación pendiente creada

---

### **Caso 2: Agregar Alumnos Después de Crear**

1. Profesor entra a una asignatura existente
2. Click en tab **"Estudiantes"**
3. Click botón "Invitar Alumnos"
4. Ingresa correos en el modal
5. Click "Enviar Invitaciones"
6. **Resultado:** Mismo que Caso 1

---

### **Caso 3: Alumno Nuevo Se Registra**

1. Alumno recibe invitación (por ahora manualmente)
2. Profesor copia link de la tabla de invitaciones pendientes:
   ```
   http://localhost:3000/registro?token=abc-123-xyz
   ```
3. Profesor envía link al alumno (WhatsApp/Email/etc)
4. Alumno hace clic en el link
5. **Sistema valida token automáticamente**
6. Muestra página de registro con:
   - ✅ Correo pre-llenado (no editable)
   - ✅ Asignatura a la que fue invitado
   - 📝 Formulario: nombre, contraseña, malla
7. Alumno completa formulario y se registra
8. **Sistema automáticamente:**
   - Crea usuario en `usuario` table
   - Crea alumno en `alumno` table
   - Matricula en `alumno_asignatura` table
   - Marca invitación como `usado = TRUE`
9. Alumno es redirigido al login
10. Ya puede iniciar sesión con su correo y contraseña

---

### **Caso 4: Ver Alumnos e Invitaciones**

1. Profesor va a tab "Estudiantes" de una asignatura
2. **Ve dos tablas:**
   - 👥 **Alumnos Registrados**: Lista con nombre, correo, malla, botón eliminar
   - ⏳ **Invitaciones Pendientes**: Lista con correo, fecha, botón copiar link, botón cancelar
3. **Estadísticas en la parte superior:**
   - Cuántos alumnos registrados
   - Cuántas invitaciones pendientes

---

### **Caso 5: Compartir Link de Invitación**

1. Profesor va a tab "Estudiantes"
2. En tabla "Invitaciones Pendientes", click en **"Copiar Link"**
3. Link copiado al portapapeles:
   ```
   http://localhost:3000/registro?token=abc-123-xyz
   ```
4. Profesor lo envía por WhatsApp/Email/Teams/etc
5. Alumno hace clic y se registra (Ver Caso 3)

---

## 📧 Sistema de Emails (TODO)

**Estado Actual:** Los emails NO se envían automáticamente.

**Workaround:** Los profesores copian manualmente los links de invitación y los comparten.

**Implementación Futura:**
- Cuando un profesor invita alumnos, el sistema enviará emails automáticamente
- El email contendrá el link de registro único
- **NO se usará n8n** (como solicitaste)
- Se implementará con SMTP directo o servicio externo (SendGrid, etc)

**Archivos preparados:**
- `backend/src/services/email_service.py`: Ya tiene la estructura preparada con TODO
- Solo falta implementar el envío real

---

## 🗂️ Archivos Creados/Modificados

### **Backend**
```
✅ NUEVOS:
backend/migrations/001_add_invitaciones_pendientes.sql
backend/migrations/apply_migration.py
backend/src/routes/invitaciones.py

✅ MODIFICADOS:
backend/src/models/schemas.py
backend/src/routes/asignaturas.py
backend/src/routes/auth.py
backend/src/main.py
```

### **Frontend**
```
✅ NUEVOS:
frontend/app/registro/page.tsx
frontend/components/gestion-estudiantes.tsx

✅ MODIFICADOS:
frontend/app/asignaturas/[id]/page.tsx
```

### **Documentación**
```
✅ NUEVOS:
SISTEMA_INVITACIONES.md (este archivo)
```

---

## 🧪 Testing Manual

### **1. Aplicar Migración (Ya aplicada)**
```bash
cd backend
python3 migrations/apply_migration.py
```

### **2. Iniciar Backend**
```bash
cd backend
python3 main.py
```

### **3. Iniciar Frontend**
```bash
cd frontend
npm run dev
```

### **4. Probar Flujo Completo**

#### Test 1: Invitar alumno nuevo al crear asignatura
1. Login como profesor
2. Crear asignatura nueva
3. Agregar correo de alumno que NO existe: `nuevo@test.cl`
4. Verificar que aparece en "Invitaciones Pendientes"

#### Test 2: Invitar alumno existente
1. Agregar correo de alumno que SÍ existe
2. Verificar que aparece inmediatamente en "Alumnos Registrados"

#### Test 3: Registro con token
1. Ir a tab "Estudiantes"
2. Copiar link de invitación pendiente
3. Abrir en ventana incógnita
4. Completar registro
5. Verificar que puede hacer login
6. Verificar que ya NO aparece en "Invitaciones Pendientes"
7. Verificar que SÍ aparece en "Alumnos Registrados"

#### Test 4: Cancelar invitación
1. Crear invitación
2. Click en botón "Eliminar" (🗑️) de invitación pendiente
3. Verificar que desaparece

#### Test 5: Eliminar alumno de asignatura
1. Click en botón "Eliminar" de un alumno registrado
2. Confirmar
3. Verificar que desaparece

---

## 🎯 Beneficios del Nuevo Sistema

### **Antes:**
- ❌ Solo se podían agregar alumnos al crear la asignatura
- ❌ Los alumnos debían existir previamente en la BD
- ❌ No se podían agregar más alumnos después
- ❌ No había visibilidad de quiénes estaban matriculados
- ❌ Proceso muy rígido y manual

### **Ahora:**
- ✅ Se pueden agregar alumnos en cualquier momento
- ✅ Los alumnos nuevos pueden auto-registrarse
- ✅ Proceso de invitación con tokens seguros
- ✅ Visibilidad completa de alumnos e invitaciones
- ✅ Gestión flexible y escalable
- ✅ Links únicos por alumno (seguros)
- ✅ Tokens con expiración (7 días)
- ✅ Matriculación automática al registrarse

---

## 🔐 Seguridad

1. **Tokens únicos (UUID)**: Cada invitación tiene token diferente
2. **Expiración**: Las invitaciones expiran en 7 días
3. **Uso único**: Un token solo puede usarse una vez
4. **Validación estricta**: El sistema verifica que el correo no esté ya registrado
5. **Constraint UNIQUE**: No se pueden crear invitaciones duplicadas para mismo correo + asignatura

---

## 📝 Próximos Pasos Sugeridos (Opcionales)

1. **Implementar envío automático de emails**
   - Configurar SMTP o servicio como SendGrid
   - Diseñar plantilla HTML del email
   - Actualizar `email_service.py`

2. **Dashboard para profesores**
   - Estadísticas generales de todas sus asignaturas
   - Ver invitaciones pendientes de todas las asignaturas
   - Reenvío masivo de invitaciones

3. **Mejoras UX**
   - Importar alumnos desde CSV/Excel
   - Exportar lista de alumnos
   - Filtros y búsqueda en tablas
   - Paginación si hay muchos alumnos

4. **Notificaciones**
   - Notificar al profesor cuando un alumno se registra
   - Recordatorios de invitaciones pendientes por expirar

---

## 🆘 Troubleshooting

### Error: "Invitación ya usada"
- El alumno ya se registró con ese token
- Crear nueva invitación si es necesario

### Error: "Token inválido"
- El link fue mal copiado
- Verificar que el token en la URL es correcto

### Error: "Esta invitación ha expirado"
- Han pasado más de 7 días
- Crear nueva invitación desde el panel de estudiantes

### No aparece la tabla en la BD
- Aplicar migración: `python3 migrations/apply_migration.py`

### Los alumnos no se matriculan automáticamente
- Verificar que el correo coincide exactamente con el de la BD
- Revisar logs del backend para errores

---

## 📞 Contacto y Soporte

Si encuentras errores o necesitas ayuda:
1. Revisa los logs del backend
2. Verifica que la migración se aplicó correctamente
3. Asegúrate que el token en la URL es correcto

---

**¡Sistema listo para usar! 🎉**
