from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Consent, User
from app.deps import get_current_user

router = APIRouter(prefix="/api/consent", tags=["consent"])

class ConsentCreate(BaseModel):
    centre_name: str
    authorized_person: str
    designation: str
    mobile: str

@router.get("/status")
def consent_status(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    existing = db.query(Consent).filter(Consent.user_id == user.id).first()
    return {"agreed": existing is not None, "agreed_at": existing.agreed_at if existing else None}

@router.post("")
def accept_consent(payload: ConsentCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    existing = db.query(Consent).filter(Consent.user_id == user.id).first()
    if existing:
        return {"message": "Consent already recorded."}
    c = Consent(
        user_id=user.id,
        centre_name=payload.centre_name,
        authorized_person=payload.authorized_person,
        designation=payload.designation,
        mobile=payload.mobile,
    )
    db.add(c)
    db.commit()
    return {"message": "Consent recorded."}