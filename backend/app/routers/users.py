"""
Radiology Platform - Users Router

Admin-only user management.

Endpoints:
    GET   /api/users                  -> list
    POST  /api/users                  -> create
    PATCH /api/users/{id}/active      -> activate / deactivate
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_admin
from app.models import DiagnosticCentre, Radiologist, User
from app.security import hash_password


router = APIRouter(prefix="/api/users", tags=["users"])


ALLOWED_ROLES = {"ADMIN", "DIAGNOSTIC_CENTRE", "RADIOLOGIST"}


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=5, max_length=128)
    role: str = Field(..., min_length=3, max_length=30)
    full_name: str | None = Field(default=None, max_length=150)
    radiologist_id: int | None = None
    diagnostic_centre_id: int | None = None
    active: bool = True


class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    full_name: str | None = None
    radiologist_id: int | None = None
    diagnostic_centre_id: int | None = None
    active: bool

    class Config:
        from_attributes = True


class UserActiveUpdate(BaseModel):
    active: bool


# ---------------------------------------------------------------------
# GET /api/users
# ---------------------------------------------------------------------
@router.get("", response_model=list[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    return db.query(User).order_by(User.id.asc()).all()


# ---------------------------------------------------------------------
# POST /api/users
# ---------------------------------------------------------------------
@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    role = payload.role.strip().upper()
    if role not in ALLOWED_ROLES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Role must be one of: {', '.join(sorted(ALLOWED_ROLES))}.",
        )

    username = payload.username.strip()
    if not username:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Username cannot be empty.",
        )

    existing = (
        db.query(User)
        .filter(User.username == username)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this username already exists.",
        )

    # Role-based linking rules
    radiologist_id = payload.radiologist_id
    diagnostic_centre_id = payload.diagnostic_centre_id

    if role == "DIAGNOSTIC_CENTRE":
        if not diagnostic_centre_id:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="diagnostic_centre_id is required for DIAGNOSTIC_CENTRE users.",
            )
        centre = (
            db.query(DiagnosticCentre)
            .filter(DiagnosticCentre.id == diagnostic_centre_id)
            .first()
        )
        if centre is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Diagnostic centre not found.",
            )
        radiologist_id = None

    elif role == "RADIOLOGIST":
        if not radiologist_id:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="radiologist_id is required for RADIOLOGIST users.",
            )
        radiologist = (
            db.query(Radiologist)
            .filter(Radiologist.id == radiologist_id)
            .first()
        )
        if radiologist is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Radiologist not found.",
            )
        diagnostic_centre_id = None

    else:  # ADMIN
        radiologist_id = None
        diagnostic_centre_id = None

    user = User(
        username=username,
        password_hash=hash_password(payload.password),
        role=role,
        full_name=payload.full_name,
        radiologist_id=radiologist_id,
        diagnostic_centre_id=diagnostic_centre_id,
        active=payload.active,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# ---------------------------------------------------------------------
# PATCH /api/users/{user_id}/active
# ---------------------------------------------------------------------
@router.patch("/{user_id}/active", response_model=UserResponse)
def set_user_active(
    user_id: int,
    payload: UserActiveUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    if user.id == admin.id and payload.active is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own account.",
        )

    user.active = payload.active
    db.commit()
    db.refresh(user)
    return user
