-- Migration 005: Eliminar columna 'malla' de la tabla alumno
-- Fecha: 2025-12-01
-- Descripción: Elimina el campo 'malla' ya que no se utiliza más en el sistema

-- Eliminar la columna malla de la tabla alumno
ALTER TABLE alumno DROP COLUMN IF EXISTS malla;
