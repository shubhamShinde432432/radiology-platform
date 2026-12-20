import os
import secrets
import datetime
import requests
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User

router = APIRouter(prefix="/api/auth", tags=["password_reset"])


def send_reset_email(to_email: str, code: str) -> bool:
    api_key = os.environ.get("RESEND_API_KEY")
    if not api_key:
        print("RESEND_API_KEY not set")
        return False
    try:
        r = requests.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "from": "Radiology Platform <onboarding@resend.dev>",
                "to": [to_email],
                "subject": "Password Reset Code",
                "html": f"<p>Your password reset code is <b>{code}</b>. It expires in 15 minutes.</p>",
            },
            timeout=10,
        )
        if r.status_code not in (200, 201):
            print("Resend error:", r.status_code, r.text)
            return False
        return True
    except Exception as e:
        print("Email send error:", e)
        return False


class ForgotPasswordRequest(BaseModel):
    email: str  # frontend label says "Email or Username"; adjust below if it sends username


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    # Try username first, then email-ish match. User model has `username` and no email column,
    # so match username; if your User has an `email` attribute, add that check here.
    user = db.query(User).filter(User.username == payload.email).first()
    if not user:
        # Don't reveal whether the account exists
        return {"message": "If an account exists, a reset code has been sent."}

    code = secrets.token_urlsafe(24)
    user.reset_token = code
    user.reset_token_expires = datetime.datetime.utcnow() + datetime.timedelta(minutes=15)
    db.commit()

    recipient = payload.email  # or user.email if you add that field
    ok = send_reset_email(recipient, code)
    if not ok:
        raise HTTPException(status_code=500, detail="Failed to send reset email")
    return {"message": "Reset code sent."}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.reset_token == payload.token).first()
    if not user or not user.reset_token_expires:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    if user.reset_token_expires < datetime.datetime.utcnow():
        raise HTTPException(status_code=400, detail="Token expired")

    from passlib.context import CryptContext
    pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")
    user.password_hash = pwd_ctx.hash(payload.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()
    return {"message": "Password reset successful"}