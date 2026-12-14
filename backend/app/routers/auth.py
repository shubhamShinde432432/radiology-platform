"""
Radiology Platform - Authentication Router

Endpoints:
    POST /api/auth/login   -> validates credentials, returns JWT + user info
    GET  /api/auth/me      -> returns the currently authenticated user
"""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import User
from app.security import create_access_token, verify_password


router = APIRouter(
    prefix="/api/auth",
    tags=["auth"],
)


# ---------------------------------------------------------------------
# Request / Response schemas
# ---------------------------------------------------------------------
class LoginRequest(BaseModel):
    username: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    full_name: str | None = None
    radiologist_id: int | None = None
    diagnostic_centre_id: int | None = None
    active: bool


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ---------------------------------------------------------------------
# POST /api/auth/login
# ---------------------------------------------------------------------
@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    username = payload.username.strip()

    user = (
        db.query(User)
        .filter(User.username == username)
        .first()
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )

    if not user.active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive.",
        )

    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
        )

    token = create_access_token(
        {
            "sub": str(user.id),
            "username": user.username,
            "role": user.role,
        }
    )

    return LoginResponse(
        access_token=token,
        token_type="bearer",
        user=UserResponse(
            id=user.id,
            username=user.username,
            role=user.role,
            full_name=user.full_name,
            radiologist_id=user.radiologist_id,
            diagnostic_centre_id=user.diagnostic_centre_id,
            active=user.active,
        ),
    )


# ---------------------------------------------------------------------
# GET /api/auth/me
# ---------------------------------------------------------------------
@router.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)):
    return UserResponse(
        id=current_user.id,
        username=current_user.username,
        role=current_user.role,
        full_name=current_user.full_name,
        radiologist_id=current_user.radiologist_id,
        diagnostic_centre_id=current_user.diagnostic_centre_id,
        active=current_user.active,
    )