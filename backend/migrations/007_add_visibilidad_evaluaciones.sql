-- Migración 007: Agregar control de visibilidad a evaluaciones
-- Descripción: Permite ocultar evaluaciones a estudiantes hasta que el profesor las haga visibles
-- Fecha: 2026-01-07

-- 1. Agregar columna visible con valor por defecto FALSE (oculta)
ALTER TABLE evaluacion
ADD COLUMN visible BOOLEAN DEFAULT FALSE NOT NULL;

-- 2. Comentario descriptivo
COMMENT ON COLUMN evaluacion.visible IS 'Indica si la evaluación es visible para los estudiantes. False = oculta, True = visible';

-- 3. Actualizar evaluaciones existentes a visible=TRUE para mantener compatibilidad
-- (porque ya fueron asignadas a los alumnos)
UPDATE evaluacion SET visible = TRUE;

-- 4. Modificar el trigger de auto-asignación para que SOLO asigne evaluaciones VISIBLES
-- Este trigger se ejecuta cuando se matricula un nuevo alumno
CREATE OR REPLACE FUNCTION auto_asignar_evaluaciones_a_alumno()
RETURNS TRIGGER AS $$
BEGIN
    -- Insertar registros SOLO para evaluaciones VISIBLES
    INSERT INTO alumno_evaluacion (alumno_id, evaluacion_id, nota, completada)
    SELECT
        NEW.alumno_id,
        e.id,
        NULL,
        0
    FROM evaluacion e
    WHERE e.asignatura_id = NEW.asignatura_id
      AND e.visible = TRUE  -- NUEVA CONDICIÓN: solo asignar si es visible
    ON CONFLICT (alumno_id, evaluacion_id) DO NOTHING;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 5. Función trigger para asignar evaluación a alumnos cuando se marca como visible
CREATE OR REPLACE FUNCTION asignar_evaluacion_visible_a_alumnos()
RETURNS TRIGGER AS $$
BEGIN
    -- Solo ejecutar si cambió de visible=FALSE a visible=TRUE
    IF OLD.visible = FALSE AND NEW.visible = TRUE THEN
        -- Asignar a TODOS los alumnos matriculados en la asignatura
        INSERT INTO alumno_evaluacion (alumno_id, evaluacion_id, nota, completada)
        SELECT
            aa.alumno_id,
            NEW.id,
            NULL,
            0
        FROM alumno_asignatura aa
        WHERE aa.asignatura_id = NEW.asignatura_id
        ON CONFLICT (alumno_id, evaluacion_id) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 6. Crear trigger que se ejecuta al actualizar una evaluación
CREATE TRIGGER trigger_asignar_evaluacion_visible
    AFTER UPDATE OF visible ON evaluacion
    FOR EACH ROW
    WHEN (NEW.visible = TRUE AND OLD.visible = FALSE)
    EXECUTE FUNCTION asignar_evaluacion_visible_a_alumnos();

-- Comentarios para documentación
COMMENT ON FUNCTION asignar_evaluacion_visible_a_alumnos() IS
    'Función que asigna una evaluación a todos los alumnos cuando se marca como visible';
COMMENT ON TRIGGER trigger_asignar_evaluacion_visible ON evaluacion IS
    'Trigger que ejecuta asignar_evaluacion_visible_a_alumnos() cuando visible cambia a TRUE';
