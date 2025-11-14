# Aplicar Migración 002 - Auto-asignación de Evaluaciones

## 🎯 Objetivo
Resolver el error: **"El alumno no está asignado a esta evaluación"**

## ⚡ Aplicación Rápida

### Opción 1: Local con psql
```bash
psql -U postgres -d valparaiso_db -f backend/migrations/002_auto_asignar_alumnos_evaluaciones.sql
```

### Opción 2: Railway CLI
```bash
railway run psql < backend/migrations/002_auto_asignar_alumnos_evaluaciones.sql
```

### Opción 3: Railway Dashboard
1. Ve a tu proyecto en Railway → PostgreSQL
2. Abre "Query"
3. Copia y pega el contenido de `backend/migrations/002_auto_asignar_alumnos_evaluaciones.sql`
4. Ejecuta

## ✅ Verificar que funcionó
```sql
-- Debe retornar 1 fila
SELECT COUNT(*) FROM pg_proc WHERE proname = 'auto_asignar_evaluaciones_a_alumno';

-- Debe retornar 1 fila
SELECT COUNT(*) FROM pg_trigger WHERE tgname = 'trigger_auto_asignar_evaluaciones';
```

## 🔧 Reparar datos existentes (Opcional)

Si tienes alumnos que ya están matriculados pero no pueden hacer evaluaciones, ejecuta esto **UNA SOLA VEZ**:

```sql
INSERT INTO alumno_evaluacion (alumno_id, evaluacion_id, nota, completada)
SELECT
    aa.alumno_id,
    e.id,
    NULL,
    0
FROM alumno_asignatura aa
INNER JOIN evaluacion e ON aa.asignatura_id = e.asignatura_id
LEFT JOIN alumno_evaluacion ae ON aa.alumno_id = ae.alumno_id AND e.id = ae.evaluacion_id
WHERE ae.alumno_id IS NULL
ON CONFLICT (alumno_id, evaluacion_id) DO NOTHING;
```

## 🎉 Listo!
Ahora cuando invites/registres alumnos nuevos, se asignarán automáticamente a todas las evaluaciones existentes de la asignatura.

## 📋 Qué hace el trigger
- Cuando un alumno se matricula → Se le asignan todas las evaluaciones de esa asignatura
- Completamente automático → No necesitas cambiar código
- Sin duplicados → Usa `ON CONFLICT DO NOTHING`

## ↩️ Rollback (si algo sale mal)
```sql
DROP TRIGGER IF EXISTS trigger_auto_asignar_evaluaciones ON alumno_asignatura;
DROP FUNCTION IF EXISTS auto_asignar_evaluaciones_a_alumno();
```

---

Ver `CORRECCIONES_APLICADAS.md` para documentación completa.
