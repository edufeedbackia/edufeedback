from fastapi import APIRouter, HTTPException, status, UploadFile, File, Form, Depends
from fastapi.responses import StreamingResponse
from typing import List
from ..models.schemas import ArchivoResponse, ArchivoUploadResponse
from ..config.database import get_db
from ..services import google_drive_service
from ..services import pinecone_indexer
from ..utils.jwt import get_current_user
import io

router = APIRouter(prefix="/archivos", tags=["archivos"], dependencies=[Depends(get_current_user)])

# Tipos MIME permitidos
ALLOWED_MIME_TYPES = {
    'application/pdf',
    'application/msword',  # .doc
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',  # .docx
    'application/vnd.ms-powerpoint',  # .ppt
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',  # .pptx
    'application/vnd.ms-excel',  # .xls
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',  # .xlsx
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'video/mp4',
    'video/mpeg',
    'video/quicktime',
    'text/plain',
    'text/csv',
    'application/zip',
    'application/x-rar-compressed',
}

# Tamaño máximo de archivo: 100 MB
MAX_FILE_SIZE = 100 * 1024 * 1024


@router.post("/upload", response_model=ArchivoUploadResponse, status_code=status.HTTP_201_CREATED)
async def subir_archivo(
    file: UploadFile = File(...),
    asignatura_id: int = Form(...),
    profesor_id: int = Form(...)
):
    """
    Sube un archivo a Google Drive y guarda su metadata en la base de datos.

    Args:
        file: Archivo a subir (multipart/form-data)
        asignatura_id: ID de la asignatura
        profesor_id: ID del profesor que sube el archivo

    Returns:
        Información del archivo subido
    """
    # Validar que el profesor está asignado a la asignatura
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT COUNT(*) as count FROM profesor_asignatura WHERE profesor_id = %s AND asignatura_id = %s",
            (profesor_id, asignatura_id)
        )
        result = cursor.fetchone()
        if result['count'] == 0:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="El profesor no está asignado a esta asignatura"
            )

    # Validar tipo MIME
    if file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Tipo de archivo no permitido: {file.content_type}. Tipos permitidos: PDF, Word, Excel, PowerPoint, imágenes, videos."
        )

    # Leer contenido del archivo
    file_content = await file.read()

    # Validar tamaño
    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Archivo demasiado grande. Tamaño máximo: 100 MB"
        )

    if len(file_content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El archivo está vacío"
        )

    try:
        # Obtener información de la asignatura
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT nombre FROM asignatura WHERE id = %s",
                (asignatura_id,)
            )
            asignatura = cursor.fetchone()
            if not asignatura:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Asignatura no encontrada"
                )
            nombre_asignatura = asignatura['nombre']

        # Crear o obtener carpeta de la asignatura en Drive
        folder_id = google_drive_service.crear_carpeta_asignatura(
            asignatura_id,
            nombre_asignatura
        )

        # Subir archivo a Drive
        drive_file = google_drive_service.subir_archivo(
            file_content=file_content,
            file_name=file.filename,
            folder_id=folder_id,
            mime_type=file.content_type
        )

        # Guardar metadata en la base de datos
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                INSERT INTO archivo_contenido
                (nombre, drive_file_id, drive_folder_id, asignatura_id, profesor_id, mime_type, size_bytes, visible)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id
                """,
                (
                    file.filename,
                    drive_file['id'],
                    folder_id,
                    asignatura_id,
                    profesor_id,
                    file.content_type,
                    drive_file['size'],
                    True  # visible por defecto
                )
            )
            result = cursor.fetchone()
            archivo_id = result['id']
            conn.commit()

        # Indexar en Pinecone si el archivo es indexable (PDF o texto)
        pinecone_indexed = False
        INDEXABLE_TYPES = {'application/pdf', 'text/plain', 'text/csv'}

        if file.content_type in INDEXABLE_TYPES:
            try:
                text = _extract_text(file_content, file.content_type)
                if text.strip():
                    pinecone_indexer.index_text(
                        text=text,
                        asignatura_id=asignatura_id,
                        metadata={
                            "archivo_id": archivo_id,
                            "nombre": file.filename,
                            "drive_file_id": drive_file['id'],
                            "mime_type": file.content_type
                        }
                    )
                    pinecone_indexed = True
            except Exception as e:
                print(f"⚠ Archivo subido pero no indexado en Pinecone: {str(e)}")

        mensaje = "Archivo subido exitosamente"
        if file.content_type in INDEXABLE_TYPES:
            mensaje += " e indexado en Pinecone" if pinecone_indexed else " (indexado en Pinecone falló, revisa los logs)"

        return ArchivoUploadResponse(
            success=True,
            archivo_id=archivo_id,
            drive_file_id=drive_file['id'],
            nombre=file.filename,
            size_bytes=drive_file['size'],
            mensaje=mensaje
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al subir archivo: {str(e)}"
        )


def _extract_text(file_content: bytes, mime_type: str) -> str:
    """Extrae texto de un archivo según su tipo MIME."""
    if mime_type == 'application/pdf':
        from PyPDF2 import PdfReader
        import io as _io
        reader = PdfReader(_io.BytesIO(file_content))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    else:
        # text/plain, text/csv
        return file_content.decode('utf-8', errors='ignore')


@router.get("/asignatura/{asignatura_id}", response_model=List[ArchivoResponse])
def listar_archivos_asignatura(asignatura_id: int):
    """
    Lista todos los archivos visibles de una asignatura.

    Args:
        asignatura_id: ID de la asignatura

    Returns:
        Lista de archivos de la asignatura
    """
    with get_db() as conn:
        cursor = conn.cursor()

        # Verificar que la asignatura existe
        cursor.execute("SELECT id FROM asignatura WHERE id = %s", (asignatura_id,))
        if not cursor.fetchone():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Asignatura no encontrada"
            )

        # Obtener archivos visibles
        cursor.execute(
            """
            SELECT id, nombre, drive_file_id, asignatura_id, profesor_id,
                   mime_type, size_bytes, fecha_subida, visible
            FROM archivo_contenido
            WHERE asignatura_id = %s AND visible = TRUE
            ORDER BY fecha_subida DESC
            """,
            (asignatura_id,)
        )

        archivos = []
        for row in cursor.fetchall():
            archivos.append(ArchivoResponse(
                id=row['id'],
                nombre=row['nombre'],
                drive_file_id=row['drive_file_id'],
                asignatura_id=row['asignatura_id'],
                profesor_id=row['profesor_id'],
                mime_type=row['mime_type'],
                size_bytes=row['size_bytes'],
                fecha_subida=row['fecha_subida'],
                visible=row['visible']
            ))

        return archivos


@router.get("/{archivo_id}", response_model=ArchivoResponse)
def obtener_archivo(archivo_id: int):
    """
    Obtiene la metadata de un archivo específico.

    Args:
        archivo_id: ID del archivo en la base de datos

    Returns:
        Información del archivo
    """
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id, nombre, drive_file_id, asignatura_id, profesor_id,
                   mime_type, size_bytes, fecha_subida, visible
            FROM archivo_contenido
            WHERE id = %s
            """,
            (archivo_id,)
        )

        row = cursor.fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Archivo no encontrado"
            )

        return ArchivoResponse(
            id=row['id'],
            nombre=row['nombre'],
            drive_file_id=row['drive_file_id'],
            asignatura_id=row['asignatura_id'],
            profesor_id=row['profesor_id'],
            mime_type=row['mime_type'],
            size_bytes=row['size_bytes'],
            fecha_subida=row['fecha_subida'],
            visible=row['visible']
        )


@router.get("/{archivo_id}/download")
def descargar_archivo(archivo_id: int):
    """
    Descarga un archivo desde Google Drive.

    Args:
        archivo_id: ID del archivo en la base de datos

    Returns:
        Stream del archivo para descarga
    """
    # Obtener información del archivo de la BD
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT nombre, drive_file_id, mime_type, visible
            FROM archivo_contenido
            WHERE id = %s
            """,
            (archivo_id,)
        )

        row = cursor.fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Archivo no encontrado"
            )

        nombre, drive_file_id, mime_type, visible = row

        # Verificar que el archivo es visible
        if not visible:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Este archivo no está disponible para descarga"
            )

    try:
        # Descargar archivo de Drive
        file_content = google_drive_service.descargar_archivo(drive_file_id)

        # Crear stream para respuesta
        file_stream = io.BytesIO(file_content)

        # Retornar como streaming response
        return StreamingResponse(
            file_stream,
            media_type=mime_type,
            headers={
                'Content-Disposition': f'attachment; filename="{nombre}"'
            }
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al descargar archivo: {str(e)}"
        )


@router.delete("/{archivo_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_archivo(archivo_id: int, profesor_id: int):
    """
    Elimina un archivo de Google Drive y su metadata de la base de datos.
    Solo el profesor que subió el archivo puede eliminarlo.

    Args:
        archivo_id: ID del archivo en la base de datos
        profesor_id: ID del profesor que intenta eliminar (query param)

    Returns:
        Status 204 No Content si se eliminó correctamente
    """
    # Obtener información del archivo
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT drive_file_id, profesor_id
            FROM archivo_contenido
            WHERE id = %s
            """,
            (archivo_id,)
        )

        row = cursor.fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Archivo no encontrado"
            )

        drive_file_id, archivo_profesor_id = row

        # Verificar que el profesor que intenta eliminar es el dueño
        if archivo_profesor_id != profesor_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo el profesor que subió el archivo puede eliminarlo"
            )

    try:
        # Eliminar de Drive
        google_drive_service.eliminar_archivo(drive_file_id)

        # Eliminar de la base de datos
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "DELETE FROM archivo_contenido WHERE id = %s",
                (archivo_id,)
            )
            conn.commit()

        return None

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error al eliminar archivo: {str(e)}"
        )
