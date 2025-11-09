-- Schema para PostgreSQL
-- Ejecutar este script para crear la base de datos

-- Tabla de usuarios
CREATE TABLE usuario (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  rol           VARCHAR(20) NOT NULL CHECK (rol IN ('profesor','alumno','admin')),
  creado_en     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Índice para búsquedas case-insensitive en email
CREATE INDEX idx_usuario_email ON usuario(LOWER(email));

-- Tabla de profesores
CREATE TABLE profesor (
  id         SERIAL PRIMARY KEY,
  usuario_id INTEGER UNIQUE,
  nombre     VARCHAR(255) NOT NULL,
  correo     VARCHAR(255) NOT NULL UNIQUE,
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE SET NULL
);

-- Índice para búsquedas en correo
CREATE INDEX idx_profesor_correo ON profesor(LOWER(correo));

-- Tabla de alumnos
CREATE TABLE alumno (
  id         SERIAL PRIMARY KEY,
  usuario_id INTEGER UNIQUE,
  nombre     VARCHAR(255) NOT NULL,
  correo     VARCHAR(255) NOT NULL UNIQUE,
  malla      VARCHAR(255) NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE SET NULL
);

-- Índice para búsquedas en correo
CREATE INDEX idx_alumno_correo ON alumno(LOWER(correo));

-- Tabla de asignaturas
CREATE TABLE asignatura (
  id          SERIAL PRIMARY KEY,
  nombre      VARCHAR(255) NOT NULL,
  codigo      VARCHAR(50) UNIQUE,
  seccion     VARCHAR(50),
  carrera     VARCHAR(255),
  descripcion TEXT
);

-- Tabla de relación profesor-asignatura
CREATE TABLE profesor_asignatura (
  profesor_id   INTEGER NOT NULL,
  asignatura_id INTEGER NOT NULL,
  PRIMARY KEY (profesor_id, asignatura_id),
  FOREIGN KEY (profesor_id)   REFERENCES profesor(id)   ON DELETE CASCADE,
  FOREIGN KEY (asignatura_id) REFERENCES asignatura(id) ON DELETE CASCADE
);

-- Tabla de relación alumno-asignatura
CREATE TABLE alumno_asignatura (
  alumno_id     INTEGER NOT NULL,
  asignatura_id INTEGER NOT NULL,
  anio          INTEGER,
  periodo       VARCHAR(50),
  PRIMARY KEY (alumno_id, asignatura_id),
  FOREIGN KEY (alumno_id)     REFERENCES alumno(id)     ON DELETE CASCADE,
  FOREIGN KEY (asignatura_id) REFERENCES asignatura(id) ON DELETE CASCADE
);

-- Índice para búsquedas por asignatura
CREATE INDEX idx_aa_asignatura ON alumno_asignatura(asignatura_id);

-- Tabla de evaluaciones
CREATE TABLE evaluacion (
  id                   SERIAL PRIMARY KEY,
  asignatura_id        INTEGER NOT NULL,
  nombre               VARCHAR(255) NOT NULL,
  fecha                DATE NOT NULL,
  hora                 TIME NOT NULL,
  contenido            TEXT,
  respuestas_correctas TEXT,
  FOREIGN KEY (asignatura_id) REFERENCES asignatura(id) ON DELETE CASCADE
);

-- Índice para búsquedas por asignatura y fecha
CREATE INDEX idx_eval_asig_fecha ON evaluacion(asignatura_id, fecha);

-- Tabla de relación alumno-evaluacion (notas)
CREATE TABLE alumno_evaluacion (
  alumno_id        INTEGER NOT NULL,
  evaluacion_id    INTEGER NOT NULL,
  nota             NUMERIC(3,2) CHECK (nota >= 1.0 AND nota <= 7.0),
  completada       INTEGER DEFAULT 0,
  respuestas       TEXT,
  retroalimentacion TEXT,
  PRIMARY KEY (alumno_id, evaluacion_id),
  FOREIGN KEY (alumno_id)     REFERENCES alumno(id)     ON DELETE CASCADE,
  FOREIGN KEY (evaluacion_id) REFERENCES evaluacion(id) ON DELETE CASCADE
);

-- Índice para búsquedas por alumno
CREATE INDEX idx_ae_alumno ON alumno_evaluacion(alumno_id);

-- Comentarios para documentación
COMMENT ON TABLE usuario IS 'Tabla de usuarios del sistema';
COMMENT ON TABLE profesor IS 'Tabla de profesores';
COMMENT ON TABLE alumno IS 'Tabla de alumnos';
COMMENT ON TABLE asignatura IS 'Tabla de asignaturas';
COMMENT ON TABLE evaluacion IS 'Tabla de evaluaciones';
COMMENT ON TABLE alumno_evaluacion IS 'Tabla de notas y respuestas de evaluaciones';
