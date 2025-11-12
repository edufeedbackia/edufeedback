-- ============================================
-- Migración: Sistema de Invitaciones Pendientes
-- Fecha: 2025-01-12
-- Descripción: Permite invitar alumnos que aún no tienen cuenta
-- ============================================

-- Crear tabla de invitaciones pendientes
CREATE TABLE IF NOT EXISTS invitaciones_pendientes (
    id SERIAL PRIMARY KEY,
    correo VARCHAR(255) NOT NULL,
    asignatura_id INT NOT NULL REFERENCES asignatura(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    fecha_invitacion TIMESTAMP DEFAULT NOW(),
    fecha_expiracion TIMESTAMP DEFAULT NOW() + INTERVAL '7 days',
    usado BOOLEAN DEFAULT FALSE,
    fecha_uso TIMESTAMP NULL,
    invitado_por VARCHAR(255) NULL, -- Email del profesor que invitó
    CONSTRAINT unique_correo_asignatura UNIQUE (correo, asignatura_id)
);

-- Índices para mejorar rendimiento
CREATE INDEX idx_invitaciones_token ON invitaciones_pendientes(token);
CREATE INDEX idx_invitaciones_correo ON invitaciones_pendientes(correo);
CREATE INDEX idx_invitaciones_asignatura ON invitaciones_pendientes(asignatura_id);
CREATE INDEX idx_invitaciones_usado ON invitaciones_pendientes(usado);

-- Comentarios para documentación
COMMENT ON TABLE invitaciones_pendientes IS 'Almacena invitaciones para alumnos que aún no tienen cuenta en la plataforma';
COMMENT ON COLUMN invitaciones_pendientes.token IS 'Token único para validar el registro (UUID)';
COMMENT ON COLUMN invitaciones_pendientes.usado IS 'Indica si la invitación ya fue utilizada para registro';
COMMENT ON COLUMN invitaciones_pendientes.fecha_expiracion IS 'Fecha de expiración (7 días desde creación)';

-- ============================================
-- Instrucciones de Rollback (si es necesario)
-- ============================================
-- DROP INDEX IF EXISTS idx_invitaciones_usado;
-- DROP INDEX IF EXISTS idx_invitaciones_asignatura;
-- DROP INDEX IF EXISTS idx_invitaciones_correo;
-- DROP INDEX IF EXISTS idx_invitaciones_token;
-- DROP TABLE IF EXISTS invitaciones_pendientes;
