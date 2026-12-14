from app.database import SessionLocal
from app.models import Radiologist

db = SessionLocal()

# Find the doctor you want to update (e.g., Swapnil)
doctor = db.query(Radiologist).filter(Radiologist.name.like("%Swapnil%")).first()

if doctor:
    # Set the signature URL. 
    # Make sure you have an image named 'signature.png' in your 'backend/uploads' folder.
    doctor.signature_url = "http://127.0.0.1:8000/uploads/signature.png"
    db.commit()
    print(f"SUCCESS: Signature updated for Dr. {doctor.name}")
else:
    print("ERROR: Doctor not found. Please check the exact name in the database.")

db.close()