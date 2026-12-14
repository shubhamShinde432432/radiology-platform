"""
Radiology Platform - Diagnostic Centres Router
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_admin
from app.models import DiagnosticCentre, User
from app.security import hash_password


router = APIRouter(prefix="/api/diagnostic-centres", tags=["diagnostic-centres"])


class DiagnosticCentreCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    email: str | None = Field(default=None, max_length=150)
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = Field(default=None, max_length=300)
    active: bool = True


class DiagnosticCentreResponse(BaseModel):
    id: int
    name: str
    email: str | None = None
    phone: str | None = None
    address: str | None = None
    active: bool

    class Config:
        from_attributes = True


@router.get("", response_model=list[DiagnosticCentreResponse])
def list_diagnostic_centres(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    return db.query(DiagnosticCentre).order_by(DiagnosticCentre.name.asc()).all()


@router.post("", response_model=DiagnosticCentreResponse, status_code=status.HTTP_201_CREATED)
def create_diagnostic_centre(
    payload: DiagnosticCentreCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    existing = (
        db.query(DiagnosticCentre)
        .filter(DiagnosticCentre.name == payload.name.strip())
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A diagnostic centre with this name already exists.",
        )

    centre = DiagnosticCentre(
        name=payload.name.strip(),
        email=payload.email,
        phone=payload.phone,
        address=payload.address,
        active=payload.active,
    )
    db.add(centre)
    db.commit()
    db.refresh(centre)
    return centre


@router.get("/{centre_id}", response_model=DiagnosticCentreResponse)
def get_diagnostic_centre(
    centre_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    centre = (
        db.query(DiagnosticCentre)
        .filter(DiagnosticCentre.id == centre_id)
        .first()
    )
    if centre is None:
        raise HTTPException(status_code=404, detail="Diagnostic centre not found.")
    return centre


# =====================================================================
# POST /api/diagnostic-centres/with-user
# ---------------------------------------------------------------------
# Creates a DiagnosticCentre record AND a User login in one transaction.
# If either step fails, both roll back.
# =====================================================================
class DiagnosticCentreWithUserCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    email: str | None = Field(default=None, max_length=150)
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = Field(default=None, max_length=300)
    active: bool = True

    username: str = Field(..., min_length=3, max_length=100)
    password: str = Field(..., min_length=5, max_length=128)


class DiagnosticCentreWithUserResponse(BaseModel):
    centre: DiagnosticCentreResponse
    user_id: int
    username: str


@router.post(
    "/with-user",
    response_model=DiagnosticCentreWithUserResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_diagnostic_centre_with_user(
    payload: DiagnosticCentreWithUserCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    name = payload.name.strip()
    username = payload.username.strip()

    if not name:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Centre name cannot be empty.",
        )
    if not username:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Username cannot be empty.",
        )

    dup_centre = (
        db.query(DiagnosticCentre)
        .filter(DiagnosticCentre.name == name)
        .first()
    )
    if dup_centre:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A diagnostic centre with this name already exists.",
        )

    dup_user = (
        db.query(User)
        .filter(User.username == username)
        .first()
    )
    if dup_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this username already exists.",
        )

    try:
        centre = DiagnosticCentre(
            name=name,
            email=payload.email,
            phone=payload.phone,
            address=payload.address,
            active=payload.active,
        )
        db.add(centre)
        db.flush()

        user = User(
            username=username,
            password_hash=hash_password(payload.password),
            role="DIAGNOSTIC_CENTRE",
            full_name=name,
            radiologist_id=None,
            diagnostic_centre_id=centre.id,
            active=payload.active,
        )
        db.add(user)
        db.commit()
        db.refresh(centre)
        db.refresh(user)
    except Exception:
        db.rollback()
        raise

    return DiagnosticCentreWithUserResponse(
        centre=DiagnosticCentreResponse.model_validate(centre),
        user_id=user.id,
        username=user.username,
    )