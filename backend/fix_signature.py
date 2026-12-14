from app.database import SessionLocal
from app.models import Radiologist

db = SessionLocal()
doctors = db.query(Radiologist).all()
for doc in doctors:
    doc.signature_url = "http://127.0.0.1:8000/uploads/signature.png"
    doc.registration_number = "G-73046"
db.commit()
db.close()
print("SUCCESS: Signature and RegNo updated for all doctors.")