from app.database import engine, SessionLocal
from sqlalchemy import text
from app.models import Radiologist

# 1. Force add the missing column using raw SQL
try:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE radiologists ADD COLUMN signature_url VARCHAR(255);"))
    print("SUCCESS: Column 'signature_url' created in database.")
except Exception as e:
    print("Column might already exist, skipping creation.", e)

# 2. Update the doctor data
db = SessionLocal()
doctors = db.query(Radiologist).all()
for doc in doctors:
    doc.signature_url = "http://127.0.0.1:8000/uploads/signature.png"
    doc.registration_number = "G-73046"
db.commit()
db.close()
print("SUCCESS: Doctor signature and registration number updated.")