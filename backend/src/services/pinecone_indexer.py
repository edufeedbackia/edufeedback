"""
Script para indexar documentos en Pinecone con namespaces por asignatura.

Uso:
    python -m src.services.pinecone_indexer --asignatura_id 1 --file contenido.pdf
    python -m src.services.pinecone_indexer --asignatura_id 1 --text "Texto a indexar"
    python -m src.services.pinecone_indexer --list-namespaces
    python -m src.services.pinecone_indexer --delete-namespace asignatura_1
"""

import os
import argparse
from typing import Optional
from pinecone import Pinecone
from openai import OpenAI

# Configuración
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME", "demo")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
EMBEDDING_MODEL = "text-embedding-3-small"
EMBEDDING_DIMENSION = 512


def get_pinecone_index():
    """Inicializa y retorna el índice de Pinecone."""
    if not PINECONE_API_KEY:
        raise ValueError("PINECONE_API_KEY no está configurada")

    pc = Pinecone(api_key=PINECONE_API_KEY)
    return pc.Index(PINECONE_INDEX_NAME)


def get_openai_client():
    """Inicializa y retorna el cliente de OpenAI."""
    if not OPENAI_API_KEY:
        raise ValueError("OPENAI_API_KEY no está configurada")

    return OpenAI(api_key=OPENAI_API_KEY)


def generate_embedding(text: str) -> list[float]:
    """Genera un embedding para el texto dado usando OpenAI."""
    client = get_openai_client()
    response = client.embeddings.create(
        model=EMBEDDING_MODEL,
        input=text,
        dimensions=EMBEDDING_DIMENSION
    )
    return response.data[0].embedding


def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> list[str]:
    """
    Divide el texto en chunks con overlap.

    Args:
        text: Texto a dividir
        chunk_size: Tamaño máximo de cada chunk en caracteres
        overlap: Cantidad de caracteres de overlap entre chunks

    Returns:
        Lista de chunks de texto
    """
    chunks = []
    start = 0

    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]

        # Si no es el último chunk, intenta cortar en un espacio
        if end < len(text):
            last_space = chunk.rfind(' ')
            if last_space > chunk_size // 2:
                chunk = chunk[:last_space]
                end = start + last_space

        chunks.append(chunk.strip())
        start = end - overlap

    return [c for c in chunks if c]  # Filtrar chunks vacíos


def index_text(
    text: str,
    asignatura_id: int,
    metadata: Optional[dict] = None,
    chunk_size: int = 1000
) -> dict:
    """
    Indexa texto en Pinecone bajo el namespace de la asignatura.

    Args:
        text: Texto a indexar
        asignatura_id: ID de la asignatura (se usa como namespace)
        metadata: Metadata adicional para los vectores
        chunk_size: Tamaño de los chunks

    Returns:
        Diccionario con estadísticas de la indexación
    """
    namespace = f"asignatura_{asignatura_id}"
    index = get_pinecone_index()

    # Dividir en chunks
    chunks = chunk_text(text, chunk_size=chunk_size)

    vectors = []
    for i, chunk in enumerate(chunks):
        embedding = generate_embedding(chunk)

        vector_metadata = {
            "text": chunk,
            "chunk_index": i,
            "asignatura_id": asignatura_id,
            **(metadata or {})
        }

        vectors.append({
            "id": f"asig_{asignatura_id}_chunk_{i}_{hash(chunk) % 10000}",
            "values": embedding,
            "metadata": vector_metadata
        })

    # Upsert en batches de 100
    batch_size = 100
    for i in range(0, len(vectors), batch_size):
        batch = vectors[i:i + batch_size]
        index.upsert(vectors=batch, namespace=namespace)

    return {
        "namespace": namespace,
        "chunks_indexed": len(chunks),
        "total_characters": len(text)
    }


def index_file(
    file_path: str,
    asignatura_id: int,
    metadata: Optional[dict] = None
) -> dict:
    """
    Indexa un archivo en Pinecone.

    Soporta: .txt, .md, .pdf (requiere PyPDF2)

    Args:
        file_path: Ruta al archivo
        asignatura_id: ID de la asignatura
        metadata: Metadata adicional

    Returns:
        Diccionario con estadísticas
    """
    file_extension = os.path.splitext(file_path)[1].lower()

    if file_extension in ['.txt', '.md']:
        with open(file_path, 'r', encoding='utf-8') as f:
            text = f.read()

    elif file_extension == '.pdf':
        try:
            from PyPDF2 import PdfReader
            reader = PdfReader(file_path)
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
        except ImportError:
            raise ImportError("PyPDF2 es requerido para procesar PDFs. Instala con: pip install PyPDF2")

    else:
        raise ValueError(f"Formato de archivo no soportado: {file_extension}")

    file_metadata = {
        "source_file": os.path.basename(file_path),
        "file_type": file_extension,
        **(metadata or {})
    }

    return index_text(text, asignatura_id, metadata=file_metadata)


def list_namespaces() -> list[str]:
    """Lista todos los namespaces en el índice."""
    index = get_pinecone_index()
    stats = index.describe_index_stats()
    return list(stats.namespaces.keys())


def delete_namespace(namespace: str) -> dict:
    """
    Elimina todos los vectores de un namespace.

    Args:
        namespace: Nombre del namespace a eliminar

    Returns:
        Diccionario con resultado
    """
    index = get_pinecone_index()
    index.delete(delete_all=True, namespace=namespace)
    return {"deleted_namespace": namespace}


def get_namespace_stats(namespace: str) -> dict:
    """Obtiene estadísticas de un namespace específico."""
    index = get_pinecone_index()
    stats = index.describe_index_stats()

    if namespace in stats.namespaces:
        return {
            "namespace": namespace,
            "vector_count": stats.namespaces[namespace].vector_count
        }
    return {"namespace": namespace, "vector_count": 0}


# CLI
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Indexar documentos en Pinecone")

    parser.add_argument("--asignatura_id", "-a", type=int, help="ID de la asignatura")
    parser.add_argument("--file", "-f", type=str, help="Archivo a indexar")
    parser.add_argument("--text", "-t", type=str, help="Texto a indexar directamente")
    parser.add_argument("--list-namespaces", action="store_true", help="Listar namespaces")
    parser.add_argument("--delete-namespace", type=str, help="Eliminar un namespace")
    parser.add_argument("--stats", type=str, help="Ver estadísticas de un namespace")

    args = parser.parse_args()

    if args.list_namespaces:
        namespaces = list_namespaces()
        print("Namespaces disponibles:")
        for ns in namespaces:
            stats = get_namespace_stats(ns)
            print(f"  - {ns}: {stats['vector_count']} vectores")

    elif args.delete_namespace:
        result = delete_namespace(args.delete_namespace)
        print(f"Namespace eliminado: {result['deleted_namespace']}")

    elif args.stats:
        stats = get_namespace_stats(args.stats)
        print(f"Namespace: {stats['namespace']}")
        print(f"Vectores: {stats['vector_count']}")

    elif args.asignatura_id:
        if args.file:
            result = index_file(args.file, args.asignatura_id)
            print(f"Archivo indexado exitosamente:")
            print(f"  Namespace: {result['namespace']}")
            print(f"  Chunks: {result['chunks_indexed']}")
        elif args.text:
            result = index_text(args.text, args.asignatura_id)
            print(f"Texto indexado exitosamente:")
            print(f"  Namespace: {result['namespace']}")
            print(f"  Chunks: {result['chunks_indexed']}")
        else:
            print("Debes especificar --file o --text junto con --asignatura_id")

    else:
        parser.print_help()
