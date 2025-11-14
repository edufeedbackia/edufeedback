-- ============================================
-- Migración: Auto-asignar alumnos a evaluaciones existentes
-- Fecha: 2025-01-13
-- Descripción: Cuando un alumno se matricula en una asignatura,
--              se le asignan automáticamente todas las evaluaciones
--              pendientes de esa asignatura
-- ============================================

-- Función que se ejecuta cuando se matricula un alumno
CREATE OR REPLACE FUNCTION auto_asignar_evaluaciones_a_alumno()
RETURNS TRIGGER AS $$
BEGIN
    -- Insertar registros en alumno_evaluacion para todas las evaluaciones
    -- de la asignatura en la que el alumno se acaba de matricular
    INSERT INTO alumno_evaluacion (alumno_id, evaluacion_id, nota, completada)
    SELECT
        NEW.alumno_id,
        e.id,
        NULL,
        0
    FROM evaluacion e
    WHERE e.asignatura_id = NEW.asignatura_id
    ON CONFLICT (alumno_id, evaluacion_id) DO NOTHING;  -- Evita duplicados si ya existe

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Crear trigger que ejecuta la función después de cada INSERT en alumno_asignatura
CREATE TRIGGER trigger_auto_asignar_evaluaciones
    AFTER INSERT ON alumno_asignatura
    FOR EACH ROW
    EXECUTE FUNCTION auto_asignar_evaluaciones_a_alumno();

-- Comentarios para documentación
COMMENT ON FUNCTION auto_asignar_evaluaciones_a_alumno() IS
    'Función que asigna automáticamente todas las evaluaciones de una asignatura a un alumno cuando se matricula';
COMMENT ON TRIGGER trigger_auto_asignar_evaluaciones ON alumno_asignatura IS
    'Trigger que ejecuta auto_asignar_evaluaciones_a_alumno() después de matricular un alumno';

-- ============================================
-- Instrucciones de Rollback (si es necesario)
-- ============================================
-- DROP TRIGGER IF EXISTS trigger_auto_asignar_evaluaciones ON alumno_asignatura;
-- DROP FUNCTION IF EXISTS auto_asignar_evaluaciones_a_alumno();
