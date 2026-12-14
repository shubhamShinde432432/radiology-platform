from app.database import SessionLocal
from app.models import User

db = SessionLocal()
users = db.query(User).filter(User.role == "RADIOLOGIST").all()

print("--- DOCTOR LOGIN ACCOUNTS ---")
for u in users:
    print(f"Username: {u.username} | Linked Radiologist ID: {u.radiologist_id}")

db.close()