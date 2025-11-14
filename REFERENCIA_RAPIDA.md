# Referencia Rápida - Invitaciones y Asignaciones

## Ubicación de Archivos

```
backend/
├── src/
│   ├── routes/
│   │   ├── invitaciones.py     ← Endpoints de invitaciones
│   │   ├── asignaturas.py      ← Crear asignatura + matricular
│   │   ├── evaluaciones.py     ← Habilitar eval + validar alumno
│   │   ├── auth.py             ← Registro con token
│   │   ├── alumnos.py          ← Evaluaciones pendientes
│   │   └── profesores.py       ← Profesores
│   ├── models/
│   │   └── schemas.py          ← Modelos Pydantic
│   ├── services/
│   │   ├── openai_service.py   ← Corrección de evaluaciones
│   │   └── email_service.py    ← Envío de emails (TODO)
│   └── config/
│       └── database.py         ← Conexión PostgreSQL
└── migrations/
    └── 001_add_invitaciones_pendientes.sql ← Tabla invitaciones
```

---

## Endpoints Principales

### Invitaciones
```
POST   /invitaciones/enviar
GET    /invitaciones/asignatura/{id}/lista
DELETE /invitaciones/{id}
POST   /invitaciones/{id}/reenviar
GET    /invitaciones/validar/{token}
```

### Evaluaciones
```
POST   /evaluaciones/habilitar
POST   /evaluaciones/submit
GET    /evaluaciones/{id}/alumnos
GET    /alumnos/{id}/evaluaciones/pendientes
```

### Asignaturas & Alumnos
```
POST   /asignaturas/crear-completa
POST   /asignaturas/{id}/alumnos
GET    /alumnos/{id}/asignaturas
GET    /alumnos/{id}/evaluaciones/pendientes
```

---

## Constraints Críticos

| Tabla | Constraint | Línea | Efecto |
|-------|-----------|-------|--------|
| invitaciones_pendientes | UNIQUE(correo, asignatura_id) | 001_*.sql:18 | Previene invitar dos veces al mismo correo a la misma asignatura |
| alumno_asignatura | PK(alumno_id, asignatura_id) | schema.sql | Previene matricular dos veces al mismo alumno |
| alumno_evaluacion | PK(alumno_id, evaluacion_id) | schema.sql | Previene dos notas por alumno/evaluación |

---

## Flujo de Errores

### Error: "ID DUPLICADO" al Invitar
- **Causa:** Constraint UNIQUE(correo, asignatura_id)
- **Ubicación:** invitaciones.py línea 71-83
- **Solución:** Verifica si existe antes de INSERT
- **Retorna:** mensaje descriptivo en correos_invalidos[]

### Error: 404 "El alumno no está asignado"
- **Ubicación:** evaluaciones.py línea 309-314
- **Causa:** Alumno no en tabla alumno_evaluacion
- **Solución:** Crear evaluación con habilitar_evaluacion() primero

---

## Variables de Entorno

```bash
DATABASE_URL=postgresql://user:pass@host:5432/database
OPENAI_API_KEY=sk-...
HOST=0.0.0.0
PORT=8000
```

---

## Base de Datos - Queries Útiles

### Ver invitaciones pendientes
```sql
SELECT correo, token, asignatura_id, usado, fecha_expiracion 
FROM invitaciones_pendientes 
WHERE asignatura_id = 1 AND usado = FALSE;
```

### Ver alumnos de una asignatura
```sql
SELECT a.id, a.nombre, a.correo 
FROM alumno a
INNER JOIN alumno_asignatura aa ON a.id = aa.alumno_id
WHERE aa.asignatura_id = 1;
```

### Ver evaluaciones pendientes de un alumno
```sql
SELECT e.id, e.nombre, e.fecha, ae.nota
FROM evaluacion e
INNER JOIN alumno_evaluacion ae ON e.id = ae.evaluacion_id
WHERE ae.alumno_id = 1 AND ae.nota IS NULL;
```

---

## Puntos de Entrada

### 1. Profesor invita alumnos
```python
POST /invitaciones/enviar
Body: {
    "correos": "student1@email.com,student2@email.com",
    "asignatura_id": 1
}
Header: profesor_email = profesor@email.com (NO AUTENTICADO)
```

### 2. Alumno recibe invitación
- Email con token (actualmente NO implementado)
- Accede a: POST /invitaciones/validar/{token}

### 3. Alumno se registra
```python
POST /auth/registro-con-token
Body: {
    "token": "uuid-token-aqui",
    "nombre": "Juan Pérez",
    "password": "seguro123",
    "malla": "2024"
}
```

### 4. Profesor crea evaluación
```python
POST /evaluaciones/habilitar
Body: {
    "nombre": "Quiz 1",
    "fecha": "2025-11-20",
    "hora": "14:00:00",
    "asignatura_id": 1,
    "contenido": "Pregunta 1: ...\nPregunta 2: ...",
    "respuestas_correctas": "1. A\n2. B\n3. C"
}
```

### 5. Alumno contesta evaluación
```python
POST /evaluaciones/submit
Body: {
    "alumno_id": 5,
    "evaluacion_id": 3,
    "respuestas": "1. A\n2. B\n3. C"
}
```

---

## Testing - Curl Commands

### Invitar alumno
```bash
curl -X POST http://localhost:8000/invitaciones/enviar \
  -H "Content-Type: application/json" \
  -d '{
    "correos": "test@example.com",
    "asignatura_id": 1
  }' \
  -G \
  --data-urlencode "profesor_email=prof@example.com"
```

### Validar token
```bash
curl http://localhost:8000/invitaciones/validar/uuid-token-aqui
```

### Registrarse con token
```bash
curl -X POST http://localhost:8000/auth/registro-con-token \
  -H "Content-Type: application/json" \
  -d '{
    "token": "uuid-token-aqui",
    "nombre": "Juan Pérez",
    "password": "seguro123",
    "malla": "2024"
  }'
```

### Ver evaluaciones pendientes
```bash
curl http://localhost:8000/alumnos/5/evaluaciones/pendientes
```

---

## Flujo Rápido de Setup

1. **Crear Base de Datos**
   ```bash
   psql -U postgres -c "CREATE DATABASE valparaiso_db;"
   ```

2. **Ejecutar Schema**
   ```bash
   psql -U postgres -d valparaiso_db -f backend/schema.sql
   psql -U postgres -d valparaiso_db -f backend/migrations/001_add_invitaciones_pendientes.sql
   ```

3. **Crear datos de prueba**
   ```sql
   INSERT INTO usuario (email, password_hash, rol) 
   VALUES ('prof@example.com', 'hash_aqui', 'profesor');
   
   INSERT INTO profesor (nombre, correo) 
   VALUES ('Profesor Test', 'prof@example.com');
   
   INSERT INTO asignatura (nombre, codigo) 
   VALUES ('Física 101', 'FIS-101');
   ```

4. **Iniciar servidor**
   ```bash
   cd backend
   python main.py
   ```

5. **Documentación API**
   - Swagger UI: http://localhost:8000/docs
   - ReDoc: http://localhost:8000/redoc

---

## Debugging Común

### Token no valida
- Verificar que token es UUID válido (36 chars)
- Verificar que no ha expirado (7 días)
- Verificar que no fue usado antes (usado=FALSE)

### "Alumno no asignado a evaluación"
- Asegurarse de usar POST /evaluaciones/habilitar
- NO usar POST /evaluaciones/ directamente
- habilitar_evaluacion() crea automáticamente alumno_evaluacion

### Error de conexión a BD
- Verificar DATABASE_URL
- Verificar que PostgreSQL está corriendo
- Verificar credenciales

### OpenAI falla
- Verificar OPENAI_API_KEY válida
- Verificar balance de API
- Fallback: asigna nota 1.0 y marca para corrección manual

---

## Security Issues Conocidas

1. **profesor_email NO autenticado**
   - Actualmente: parámetro cliente
   - Debería ser: extraído de JWT token

2. **Sin validación de rol**
   - Cualquiera puede invitar alumnos
   - Debería verificar que es profesor

3. **Emails NO implementados**
   - Los tokens se crean pero no se envían
   - Alumno no recibe invitación

---

## Próximos Pasos

- [ ] Implementar autenticación JWT
- [ ] Validar permisos por rol
- [ ] Implementar envío de emails con n8n
- [ ] Agregar rate limiting
- [ ] Mejorar manejo de errores
- [ ] Agregar logging
- [ ] Implementar frontend

