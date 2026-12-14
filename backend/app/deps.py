"""
Radiology Platform - Authentication / Authorization Dependencies
These helpers are used by FastAPI routes to:

  - Read the JWT from the Authorization header
  - Load the current User from the database
  - Enforce role-based access

Usage examples (later, inside routers):

    from app.deps import get_current_user, require_role

    @router.get("/patients")
    def list_patients(
        user: User = Depends(require_role("ADMIN", "DIAGNOSTIC_CENTRE")),
    ):
        ...
"""

from typing import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.security import decode_access_token


# ---------------------------------------------------------------------
# HTTP Bearer scheme (reads "Authorization: Bearer <token>")
# auto_error=False so we can raise our own 401 with a clear message.
# ---------------------------------------------------------------------
bearer_scheme = HTTPBearer(auto_error=False)


# ---------------------------------------------------------------------
# Load the current user from the JWT
# ---------------------------------------------------------------------
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. Missing bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(credentials.credentials)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id_raw = payload.get("sub")
    if user_id_raw is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        user_id = int(user_id_raw)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token subject.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )

    return user


# ---------------------------------------------------------------------
# Role guard factory
# ---------------------------------------------------------------------
def require_role(*allowed_roles: str) -> Callable:
    """
    Returns a dependency that:
      - loads the current user (via get_current_user)
      - raises 403 if the user's role is not in allowed_roles

    Example:
        user = Depends(require_role("ADMIN", "RADIOLOGIST"))
    """
    allowed = {r.upper() for r in allowed_roles}

    def _guard(user: User = Depends(get_current_user)) -> User:
        if user.role.upper() not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    "You do not have permission to perform this action."
                ),
            )
        return user

    return _guard


# ---------------------------------------------------------------------
# Shortcut for admin-only endpoints
# ---------------------------------------------------------------------
def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role.upper() != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )
    return user