import os
import secrets
import smtplib
from datetime import datetime, timedelta
from email.mime.text import MIMEText

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.security import hash_password

router = APIRouter(prefix="/api/auth", tags=["password-reset"])

RESET_TOKEN_TTL_MINUTES = 30

# Email settings — put in .env:
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_USER=your_email@gmail.com
# SMTP_PASSWORD=your_app_password
# FRONTEND_URL=https://your-vercel-app.vercel.app

def _send_reset_email(to_email: str, token: str):
    frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")
    reset_link = f"{frontend_url}/reset-password?token={token}"

    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER")
    smtp_password = os.getenv("SMTP_PASSWORD")

    if not smtp_user or not smtp_password:
        print(f"[DEV] Reset link for {to_email}: {reset_link}")
        return

    msg = MIMEText(f"Use this link to reset your password:\n\n{reset_link}\n\nLink expires in {RESET_TOKEN_TTL_MINUTES} minutes.")
    msg["Subject"] = "RADVIEW — Password Reset"
    msg["From"] = smtp_user
    msg["To"] = to_email

    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.starttls()
            server.login(smtp_user, smtp_password)
            server.send_message(msg)
        print(f"Reset email sent to {to_email}")
    except Exception as e:
        print(f"Email send failed: {e}")

class ForgotPasswordRequest(BaseModel):
    email: str  # username or email

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    # User model uses `username` as the identifier; accept username or email
    user = db.query(User).filter(
        (User.username == payload.email) | (User.email == payload.email)
    ).first()

    # Always return success to avoid leaking whether the account exists
    if user is None:
        return {"message": "If an account exists, a reset link has been sent."}

    token = secrets.token_urlsafe(32)
    user.reset_token = token
    user.reset_token_expires = datetime.utcnow() + timedelta(minutes=RESET_TOKEN_TTL_MINUTES)
    db.commit()

    _send_reset_email(payload.email, token)
    return {"message": "If an account exists, a reset link has been sent."}

@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.reset_token == payload.token).first()
    if user is None:
        raise HTTPException(status_code=400, detail="Invalid reset token.")

    if user.reset_token_expires is None or user.reset_token_expires < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Reset token has expired.")

    if len(payload.new_password) < 5:
        raise HTTPException(status_code=422, detail="Password must be at least 5 characters.")

    user.password_hash = hash_password(payload.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()
    return {"message": "Password reset successfully."}