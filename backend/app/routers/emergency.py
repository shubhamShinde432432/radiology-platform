from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.deps import get_current_user
from app.models import EmergencyMessage, User

router = APIRouter(prefix="/api/emergency", tags=["emergency"])

class MessageCreate(BaseModel):
    title: str
    message: str

class MessageResponse(BaseModel):
    id: int
    title: str
    message: str
    created_by_role: str
    created_by_name: str
    created_at: str

    class Config:
        from_attributes = True

@router.get("", response_model=List[MessageResponse])
def list_messages(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    messages = db.query(EmergencyMessage).order_by(EmergencyMessage.created_at.desc()).all()
    result = []
    for m in messages:
        result.append({
            "id": m.id,
            "title": m.title,
            "message": m.message,
            "created_by_role": m.created_by_role,
            "created_by_name": m.created_by_name,
            "created_at": m.created_at.isoformat()
        })
    return result

@router.post("", response_model=MessageResponse)
def create_message(
    payload: MessageCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    new_msg = EmergencyMessage(
        title=payload.title,
        message=payload.message,
        created_by_role=user.role,
        created_by_name=user.full_name or user.username
    )
    db.add(new_msg)
    db.commit()
    db.refresh(new_msg)
    return {
        "id": new_msg.id,
        "title": new_msg.title,
        "message": new_msg.message,
        "created_by_role": new_msg.created_by_role,
        "created_by_name": new_msg.created_by_name,
        "created_at": new_msg.created_at.isoformat()
    }