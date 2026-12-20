import os
import requests
from fastapi import APIRouter, Depends, HTTPException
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