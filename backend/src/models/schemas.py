from pydantic import BaseModel, EmailStr, Field, field_serializer
from typing import Optional, Literal
from datetime import datetime

# Modelos de Usuario
class UsuarioBase(BaseModel):
    email: EmailStr
    rol: Literal['profesor', 'alumno', 'admin']

class UsuarioCreate(UsuarioBase):
    password: str

class UsuarioResponse(UsuarioBase):
    id: int
    creado_en: datetime

    @field_serializer('creado_en')
    def serialize_datetime(self, dt: datetime, _info):
        return dt.isoformat() if dt else None

    class Config:
        from_attributes = True

# Modelos de Profesor
class ProfesorBase(BaseModel):
    nombre: str
    correo: EmailStr

class ProfesorCreate(ProfesorBase):
    usuario_id: Optional[int] = None

class ProfesorResponse(ProfesorBase):
    id: int
    usuario_id: Optional[int] = None

    class Config:
        from_attributes = True

# Modelos de Alumno
class AlumnoBase(BaseModel):
    nombre: str
    correo: EmailStr

class AlumnoCreate(AlumnoBase):
    usuario_id: Optional[int] = None

class AlumnoResponse(AlumnoBase):
    id: int
    usuario_id: Optional[int] = None

    class Config:
        from_attributes = True

# Modelos de Asignatura
class AsignaturaBase(BaseModel):
    nombre: str
    codigo: Optional[str] = None
    descripcion: Optional[str] = None
    seccion: Optional[str] = None
    carrera: Optional[str] = None
    porcentaje_aprobacion: float = Field(default=55.0, ge=0.0, le=100.0, description="Porcentaje de aprobación para calcular la escala de notas")

class AsignaturaCreate(AsignaturaBase):
    pass

class AsignaturaCreateComplete(AsignaturaBase):
    correos_alumnos: Optional[str] = None  # Lista de correos separados por comas

class AsignaturaResponse(AsignaturaBase):
    id: int

    class Config:
        from_attributes = True

# Modelos de Evaluación
class EvaluacionBase(BaseModel):
    nombre: str
    fecha: str  # YYYY-MM-DD
    hora: str   # HH:MM:SS (hora de inicio)
    hora_termino: str  # HH:MM:SS (hora de término)

class EvaluacionCreate(EvaluacionBase):
    asignatura_id: int
    contenido: Optional[str] = None  # Contenido/preguntas de la evaluación

class EvaluacionResponse(EvaluacionBase):
    id: int
    asignatura_id: int
    contenido: Optional[str] = None
    respuestas_correctas: Optional[str] = None
    visible: bool

    class Config:
        from_attributes = True

class EvaluacionHabilitarCreate(BaseModel):
    nombre: str
    fecha: str  # YYYY-MM-DD
    hora: str   # HH:MM:SS (hora de inicio)
    hora_termino: str  # HH:MM:SS (hora de término)
    asignatura_id: int
    contenido: str  # Contenido/preguntas de la evaluación
    respuestas_correctas: str  # Respuestas correctas de la evaluación

class EvaluacionVisibilidadUpdate(BaseModel):
    visible: bool

class EvaluacionSubmitCreate(BaseModel):
    alumno_id: int
    evaluacion_id: int
    respuestas: str  # JSON string con las respuestas del alumno

# Modelos de Nota
class NotaBase(BaseModel):
    nota: float = Field(..., ge=1.0, le=7.0)

class NotaCreate(NotaBase):
    alumno_id: int
    evaluacion_id: int

class NotaResponse(NotaBase):
    alumno_id: int
    evaluacion_id: int

    class Config:
        from_attributes = True

# Modelos de Relaciones
class ProfesorAsignaturaCreate(BaseModel):
    profesor_id: int
    asignatura_id: int

class AlumnoAsignaturaCreate(BaseModel):
    alumno_id: int
    asignatura_id: int
    anio: Optional[int] = None
    periodo: Optional[str] = None

class AlumnoAsignaturaResponse(BaseModel):
    alumno_id: int
    asignatura_id: int
    anio: Optional[int] = None
    periodo: Optional[str] = None

    class Config:
        from_attributes = True

# Modelos de Autenticación
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class LoginResponse(BaseModel):
    success: bool
    rol: Optional[Literal['profesor', 'alumno', 'admin']] = None
    redirect_url: Optional[str] = None
    message: Optional[str] = None
    token: Optional[str] = None

# Modelos de Invitaciones Pendientes
class InvitacionCreate(BaseModel):
    correos: str  # Correos separados por coma
    asignatura_id: int

class InvitacionResponse(BaseModel):
    id: int
    correo: EmailStr
    asignatura_id: int
    token: str
    fecha_invitacion: datetime
    fecha_expiracion: datetime
    usado: bool
    fecha_uso: Optional[datetime] = None
    invitado_por: Optional[str] = None

    @field_serializer('fecha_invitacion', 'fecha_expiracion', 'fecha_uso')
    def serialize_datetime(self, dt: Optional[datetime], _info):
        return dt.isoformat() if dt else None

    class Config:
        from_attributes = True

class RegistroConTokenRequest(BaseModel):
    token: str
    nombre: str
    password: str

class RegistroConTokenResponse(BaseModel):
    success: bool
    message: str
    alumno_id: Optional[int] = None
    asignatura_id: Optional[int] = None

# Modelos de Recuperación de Contraseña
class SolicitarRecuperacionRequest(BaseModel):
    email: EmailStr

class SolicitarRecuperacionResponse(BaseModel):
    success: bool
    message: str

class ResetearPasswordRequest(BaseModel):
    token: str
    nueva_password: str = Field(..., min_length=6)

class ResetearPasswordResponse(BaseModel):
    success: bool
    message: str

class InvitacionesListResponse(BaseModel):
    """Lista de alumnos e invitaciones de una asignatura"""
    alumnos_registrados: list
    invitaciones_pendientes: list
    total_alumnos: int
    total_pendientes: int

# Modelos de Archivos (Google Drive)
class ArchivoBase(BaseModel):
    nombre: str
    mime_type: str
    size_bytes: int
    visible: bool = True

class ArchivoCreate(ArchivoBase):
    drive_file_id: str
    drive_folder_id: str
    asignatura_id: int
    profesor_id: int

class ArchivoResponse(ArchivoBase):
    id: int
    drive_file_id: str
    asignatura_id: int
    profesor_id: int
    fecha_subida: datetime

    @field_serializer('fecha_subida')
    def serialize_datetime(self, dt: datetime, _info):
        return dt.isoformat() if dt else None

    class Config:
        from_attributes = True

class ArchivoUploadResponse(BaseModel):
    success: bool
    archivo_id: int
    drive_file_id: str
    nombre: str
    size_bytes: int
    mensaje: str
