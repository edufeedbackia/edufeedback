-- ============================================
-- Migración: Sistema de Visualizaciones de Reportes
-- Fecha: 2025-01-30
-- Descripción: Permite rastrear cuando un alumno ve su reporte de evaluación
-- ============================================

-- Crear tabla de visualizaciones de reportes
CREATE TABLE IF NOT EXISTS reporte_visualizaciones (
    id SERIAL PRIMARY KEY,
    alumno_id INT NOT NULL REFERENCES alumno(id) ON DELETE CASCADE,
    evaluacion_id INT NOT NULL REFERENCES evaluacion(id) ON DELETE CASCADE,
    fecha_visualizacion TIMESTAMP DEFAULT NOW(),
    numero_visualizacion INT DEFAULT 1,  -- Contador de cuántas veces ha visto el reporte
    CONSTRAINT unique_alumno_evaluacion UNIQUE (alumno_id, evaluacion_id)
);

-- Índices para mejorar rendimiento
CREATE INDEX idx_reporte_viz_alumno ON reporte_visualizaciones(alumno_id);
CREATE INDEX idx_reporte_viz_evaluacion ON reporte_visualizaciones(evaluacion_id);
CREATE INDEX idx_reporte_viz_numero ON reporte_visualizaciones(numero_visualizacion);

-- Comentarios para documentación
COMMENT ON TABLE reporte_visualizaciones IS 'Registra las visualizaciones de reportes de evaluación por parte de los alumnos';
COMMENT ON COLUMN reporte_visualizaciones.numero_visualizacion IS 'Número de veces que el alumno ha visualizado este reporte';

-- ============================================
-- Instrucciones de Rollback (si es necesario)
-- ============================================
-- DROP INDEX IF EXISTS idx_reporte_viz_numero;
-- DROP INDEX IF EXISTS idx_reporte_viz_evaluacion;
-- DROP INDEX IF EXISTS idx_reporte_viz_alumno;
-- DROP TABLE IF EXISTS reporte_visualizaciones;
