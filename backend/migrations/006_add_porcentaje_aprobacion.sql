-- Migración 006: Agregar porcentaje de aprobación a asignaturas
-- Este campo permite configurar el porcentaje de aprobación para cada asignatura
-- según los requisitos de diferentes carreras

-- Agregar columna porcentaje_aprobacion con valor por defecto 55 (55%)
ALTER TABLE asignatura
ADD COLUMN porcentaje_aprobacion DECIMAL(5,2) DEFAULT 55.00 NOT NULL;

-- Comentario descriptivo
COMMENT ON COLUMN asignatura.porcentaje_aprobacion IS 'Porcentaje de aprobación para calcular la escala de notas (ej: 55.00 para 55%)';
