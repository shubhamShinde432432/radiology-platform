from app.database import SessionLocal
from app.models import Radiologist

db = SessionLocal()
doctors = db.query(Radiologist).all()
for doc in doctors:
    print(f"Name: {doc.name} | Signature: {doc.signature_url} | Reg No: {doc.registration_number}")
db.close()