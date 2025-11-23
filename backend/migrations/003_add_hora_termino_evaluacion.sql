-- Agregar columna hora_termino a la tabla evaluacion
ALTER TABLE evaluacion ADD COLUMN IF NOT EXISTS hora_termino VARCHAR(8);

-- Comentario: hora_termino tiene formato HH:MM:SS
