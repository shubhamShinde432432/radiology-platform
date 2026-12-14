from app.database import SessionLocal
from app.models import Patient, Report

db = SessionLocal()

print("--- PATIENT STATUSES ---")
patients = db.query(Patient).all()
for p in patients:
    print(f"ID: {p.id} | Name: {p.name} | Status: {p.status}")

print("\n--- REPORTS ---")
reports = db.query(Report).all()
for r in reports:
    print(f"Report ID: {r.id} | Patient ID: {r.patient_id} | Status: {r.status}")

db.close()