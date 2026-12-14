"""
Radiology Platform - Security Utilities
Password hashing (bcrypt via passlib) and JWT tokens (python-jose).
"""

from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.config import settings


# ---------------------------------------------------------------------
# Password hashing
# ---------------------------------------------------------------------
# We use bcrypt. The `bcrypt` library has a hard 72-byte limit on the
# password input, so passlib may raise a warning; we keep bcrypt only,
# no sha256 pre-hash, for standard behaviour.
# ---------------------------------------------------------------------
pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto",
)


def hash_password(plain_password: str) -> str:
    """Return a bcrypt hash of the given plain password."""
    return pwd_context.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Return True if the plain password matches the stored hash."""
    try:
        return pwd_context.verify(plain_password, password_hash)
    except Exception:
        return False


# ---------------------------------------------------------------------
# JWT tokens
# ---------------------------------------------------------------------
def create_access_token(
    data: dict,
    expires_minutes: Optional[int] = None,
) -> str:
    """
    Create a signed JWT with the given payload.
    A copy of `data` is made; we add an `exp` claim automatically.
    """
    to_encode: dict[str, Any] = dict(data)

    minutes = (
        expires_minutes
        if expires_minutes is not None
        else settings.JWT_EXPIRE_MINUTES
    )

    expire = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    to_encode["exp"] = expire

    return jwt.encode(
        to_encode,
        settings.JWT_SECRET,
        algorithm=settings.JWT_ALGORITHM,
    )


def decode_access_token(token: str) -> Optional[dict]:
    """
    Decode a JWT. Returns the payload dict on success,
    or None if the token is invalid or expired.
    """
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload
    except JWTError:
        return None