"""
Servicio para interactuar con Google Drive API.
Permite subir, descargar, listar y eliminar archivos en Google Drive.
"""
from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseUpload, MediaIoBaseDownload
from googleapiclient.errors import HttpError
from ..config import settings
import json
import io
from typing import Dict, List, Optional


# Scopes necesarios para Google Drive
SCOPES = ['https://www.googleapis.com/auth/drive.file']

# Cliente de Drive (inicializado la primera vez que se usa)
_drive_service = None


def _get_credentials():
    """
    Obtiene las credenciales del service account desde las variables de entorno.

    Returns:
        Credentials object para autenticación con Google Drive
    """
    if not settings.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON:
        raise ValueError("GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON no configurada")

    try:
        # Parsear el JSON de las credenciales
        service_account_info = json.loads(settings.GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON)

        # Crear credenciales desde el diccionario
        credentials = service_account.Credentials.from_service_account_info(
            service_account_info,
            scopes=SCOPES
        )

        return credentials
    except json.JSONDecodeError as e:
        raise ValueError(f"Error al parsear GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON: {str(e)}")
    except Exception as e:
        raise ValueError(f"Error al crear credenciales de Google Drive: {str(e)}")


def _get_drive_service():
    """
    Obtiene el servicio de Google Drive (singleton).

    Returns:
        Resource object para interactuar con Google Drive API
    """
    global _drive_service

    if _drive_service is None:
        credentials = _get_credentials()
        _drive_service = build('drive', 'v3', credentials=credentials)

    return _drive_service


def crear_carpeta_asignatura(asignatura_id: int, nombre_asignatura: str) -> str:
    """
    Crea una carpeta para una asignatura en Google Drive si no existe.
    Si ya existe, retorna su ID.

    Args:
        asignatura_id: ID de la asignatura en la base de datos
        nombre_asignatura: Nombre de la asignatura

    Returns:
        ID de la carpeta creada o existente
    """
    if not settings.GOOGLE_DRIVE_ROOT_FOLDER_ID:
        raise ValueError("GOOGLE_DRIVE_ROOT_FOLDER_ID no configurada")

    service = _get_drive_service()

    # Nombre de carpeta: "{id}_{nombre}"
    folder_name = f"{asignatura_id}_{nombre_asignatura}"

    try:
        # Buscar si la carpeta ya existe
        query = f"name='{folder_name}' and '{settings.GOOGLE_DRIVE_ROOT_FOLDER_ID}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false"
        results = service.files().list(
            q=query,
            spaces='drive',
            fields='files(id, name)'
        ).execute()

        files = results.get('files', [])

        if files:
            # La carpeta ya existe
            print(f"✓ Carpeta '{folder_name}' ya existe (ID: {files[0]['id']})")
            return files[0]['id']

        # Crear nueva carpeta
        file_metadata = {
            'name': folder_name,
            'mimeType': 'application/vnd.google-apps.folder',
            'parents': [settings.GOOGLE_DRIVE_ROOT_FOLDER_ID]
        }

        folder = service.files().create(
            body=file_metadata,
            fields='id, name',
            supportsAllDrives=True
        ).execute()

        print(f"✓ Carpeta '{folder_name}' creada (ID: {folder.get('id')})")
        return folder.get('id')

    except HttpError as error:
        print(f"✗ Error al crear carpeta en Drive: {error}")
        raise Exception(f"Error al crear carpeta en Google Drive: {str(error)}")


def subir_archivo(
    file_content: bytes,
    file_name: str,
    folder_id: str,
    mime_type: str
) -> Dict:
    """
    Sube un archivo a Google Drive.

    Args:
        file_content: Contenido del archivo en bytes
        file_name: Nombre del archivo
        folder_id: ID de la carpeta de destino en Drive
        mime_type: Tipo MIME del archivo

    Returns:
        Dict con información del archivo subido (id, name, size, webViewLink)
    """
    service = _get_drive_service()

    try:
        # Metadata del archivo
        file_metadata = {
            'name': file_name,
            'parents': [folder_id]
        }

        # Crear media upload desde bytes
        media = MediaIoBaseUpload(
            io.BytesIO(file_content),
            mimetype=mime_type,
            resumable=True
        )

        # Subir archivo
        file = service.files().create(
            body=file_metadata,
            media_body=media,
            fields='id, name, size, webViewLink, mimeType',
            supportsAllDrives=True
        ).execute()

        print(f"✓ Archivo '{file_name}' subido a Drive (ID: {file.get('id')})")

        return {
            'id': file.get('id'),
            'name': file.get('name'),
            'size': int(file.get('size', 0)),
            'webViewLink': file.get('webViewLink'),
            'mimeType': file.get('mimeType')
        }

    except HttpError as error:
        print(f"✗ Error al subir archivo a Drive: {error}")
        raise Exception(f"Error al subir archivo a Google Drive: {str(error)}")


def listar_archivos_carpeta(folder_id: str) -> List[Dict]:
    """
    Lista todos los archivos en una carpeta de Google Drive.

    Args:
        folder_id: ID de la carpeta en Drive

    Returns:
        Lista de dicts con información de archivos (id, name, size, mimeType, createdTime)
    """
    service = _get_drive_service()

    try:
        # Query para listar archivos en la carpeta (excluir subcarpetas)
        query = f"'{folder_id}' in parents and mimeType!='application/vnd.google-apps.folder' and trashed=false"

        results = service.files().list(
            q=query,
            spaces='drive',
            fields='files(id, name, size, mimeType, createdTime)',
            orderBy='createdTime desc',
            supportsAllDrives=True,
            includeItemsFromAllDrives=True
        ).execute()

        files = results.get('files', [])

        return [
            {
                'id': file.get('id'),
                'name': file.get('name'),
                'size': int(file.get('size', 0)),
                'mimeType': file.get('mimeType'),
                'createdTime': file.get('createdTime')
            }
            for file in files
        ]

    except HttpError as error:
        print(f"✗ Error al listar archivos de Drive: {error}")
        raise Exception(f"Error al listar archivos de Google Drive: {str(error)}")


def descargar_archivo(file_id: str) -> bytes:
    """
    Descarga un archivo de Google Drive.

    Args:
        file_id: ID del archivo en Drive

    Returns:
        Contenido del archivo en bytes
    """
    service = _get_drive_service()

    try:
        # Crear stream para descargar
        request = service.files().get_media(fileId=file_id, supportsAllDrives=True)
        file_stream = io.BytesIO()

        downloader = MediaIoBaseDownload(file_stream, request)

        done = False
        while not done:
            status, done = downloader.next_chunk()
            _ = status  # Evitar warning de variable no usada

        # Obtener bytes del archivo
        file_content = file_stream.getvalue()

        print(f"✓ Archivo descargado de Drive (ID: {file_id}, {len(file_content)} bytes)")

        return file_content

    except HttpError as error:
        print(f"✗ Error al descargar archivo de Drive: {error}")
        raise Exception(f"Error al descargar archivo de Google Drive: {str(error)}")


def eliminar_archivo(file_id: str) -> bool:
    """
    Elimina un archivo de Google Drive (lo mueve a la papelera).

    Args:
        file_id: ID del archivo en Drive

    Returns:
        True si se eliminó correctamente
    """
    service = _get_drive_service()

    try:
        service.files().delete(fileId=file_id).execute()

        print(f"✓ Archivo eliminado de Drive (ID: {file_id})")

        return True

    except HttpError as error:
        print(f"✗ Error al eliminar archivo de Drive: {error}")
        raise Exception(f"Error al eliminar archivo de Google Drive: {str(error)}")


def obtener_metadata_archivo(file_id: str) -> Optional[Dict]:
    """
    Obtiene los metadatos de un archivo en Google Drive.

    Args:
        file_id: ID del archivo en Drive

    Returns:
        Dict con metadata del archivo o None si no existe
    """
    service = _get_drive_service()

    try:
        file = service.files().get(
            fileId=file_id,
            fields='id, name, size, mimeType, createdTime, modifiedTime'
        ).execute()

        return {
            'id': file.get('id'),
            'name': file.get('name'),
            'size': int(file.get('size', 0)),
            'mimeType': file.get('mimeType'),
            'createdTime': file.get('createdTime'),
            'modifiedTime': file.get('modifiedTime')
        }

    except HttpError as error:
        if error.resp.status == 404:
            return None
        print(f"✗ Error al obtener metadata de archivo: {error}")
        raise Exception(f"Error al obtener metadata de Google Drive: {str(error)}")
