"""
Radiology Platform - Radiologists Router
"""

from fastapi import APIRouter, Depends, HTTPException, status, Form, UploadFile, File
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
import os
import shutil
import uuid

from app.database import get_db
from app.deps import require_admin
from app.models import Radiologist, User
from app.security import hash_password

router = APIRouter(prefix="/api/radiologists", tags=["radiologists"])

class RadiologistResponse(BaseModel):
    id: int
    name: str
    email: str | None = None
    phone: str | None = None
    registration_number: str | None = None
    signature_url: str | None = None
    active: bool

    class Config:
        from_attributes = True

@router.get("", response_model=list[RadiologistResponse])
def list_radiologists(
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    return db.query(Radiologist).order_by(Radiologist.name.asc()).all()

@router.post("", response_model=RadiologistResponse, status_code=status.HTTP_201_CREATED)
def create_radiologist(
    name: str = Form(...),
    email: str = Form(None),
    phone: str = Form(None),
    registration_number: str = Form(None),
    signature_file: UploadFile = File(None),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    signature_url = None
    
    # Save the image if uploaded
    if signature_file:
        file_extension = os.path.splitext(signature_file.filename)[1]
        unique_filename = f"signature_{uuid.uuid4()}{file_extension}"
        
        # Absolute path to the uploads folder
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        upload_dir = os.path.join(base_dir, "uploads")
        os.makedirs(upload_dir, exist_ok=True)
        
        file_path = os.path.join(upload_dir, unique_filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(signature_file.file, buffer)
            
        signature_url = f"http://127.0.0.1:8000/uploads/{unique_filename}"

    radiologist = Radiologist(
        name=name.strip(),
        email=email,
        phone=phone,
        registration_number=registration_number,
        signature_url=signature_url,
        active=True,
    )
    db.add(radiologist)
    db.commit()
    db.refresh(radiologist)
    return radiologist

@router.get("/{radiologist_id}", response_model=RadiologistResponse)
def get_radiologist(
    radiologist_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    radiologist = db.query(Radiologist).filter(Radiologist.id == radiologist_id).first()
    if radiologist is None:
        raise HTTPException(status_code=404, detail="Radiologist not found.")
    return radiologist

# =====================================================================
# POST /api/radiologists/with-user (For creating login + profile at once)
# =====================================================================
@router.post("/with-user", status_code=status.HTTP_201_CREATED)
def create_radiologist_with_user(
    name: str = Form(...),
    email: str = Form(None),
    phone: str = Form(None),
    registration_number: str = Form(None),
    username: str = Form(...),
    password: str = Form(...),
    signature_file: UploadFile = File(None),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    username = username.strip()
    if not username:
        raise HTTPException(status_code=422, detail="Username cannot be empty.")

    existing_user = db.query(User).filter(User.username == username).first()
    if existing_user:
        raise HTTPException(status_code=409, detail="A user with this username already exists.")

    signature_url = None
    if signature_file:
        file_extension = os.path.splitext(signature_file.filename)[1]
        unique_filename = f"signature_{uuid.uuid4()}{file_extension}"
        
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        upload_dir = os.path.join(base_dir, "uploads")
        os.makedirs(upload_dir, exist_ok=True)
        
        file_path = os.path.join(upload_dir, unique_filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(signature_file.file, buffer)
            
        signature_url = f"http://127.0.0.1:8000/uploads/{unique_filename}"

    try:
        radiologist = Radiologist(
            name=name.strip(),
            email=email,
            phone=phone,
            registration_number=registration_number,
            signature_url=signature_url,
            active=True,
        )
        db.add(radiologist)
        db.flush()

        user = User(
            username=username,
            password_hash=hash_password(password),
            role="RADIOLOGIST",
            full_name=name.strip(),
            radiologist_id=radiologist.id,
            diagnostic_centre_id=None,
            active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(radiologist)
        db.refresh(user)
    except Exception:
        db.rollback()
        raise

    return {
        "radiologist": RadiologistResponse.model_validate(radiologist),
        "user_id": user.id,
        "username": user.username
    }