import hashlib
import bcrypt


def hash_password(password: str) -> str:
    """Genera hash bcrypt de una contraseña."""
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, stored_hash: str) -> bool:
    """
    Verifica una contraseña contra el hash almacenado.
    Soporta hashes bcrypt (nuevos) y SHA-256 (legacy).
    """
    if stored_hash.startswith("$2b$") or stored_hash.startswith("$2a$"):
        return bcrypt.checkpw(password.encode(), stored_hash.encode())
    # Legacy SHA-256
    return hashlib.sha256(password.encode()).hexdigest() == stored_hash


def needs_upgrade(stored_hash: str) -> bool:
    """Indica si el hash debe migrarse a bcrypt."""
    return not (stored_hash.startswith("$2b$") or stored_hash.startswith("$2a$"))
