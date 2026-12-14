from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Patient, Study, DiagnosticCentre, Radiologist, User
from app.deps import get_current_user

router = APIRouter(prefix="/api/billing-stats", tags=["billing-stats"])

@router.get("")
def get_billing_stats(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Count patients by Diagnostic Centre
    centres = db.query(DiagnosticCentre).all()
    centre_stats = []
    for c in centres:
        count = db.query(Patient).filter(Patient.diagnostic_centre_id == c.id).count()
        centre_stats.append({"name": c.name, "patient_count": count})

    # Count studies/patients by Radiologist
    radiologists = db.query(Radiologist).all()
    doctor_stats = []
    for r in radiologists:
        study_count = db.query(Study).filter(Study.radiologist_id == r.id).count()
        patient_count = db.query(Study.patient_id).filter(Study.radiologist_id == r.id).distinct().count()
        doctor_stats.append({
            "name": r.name,
            "study_count": study_count,
            "patient_count": patient_count
        })

    # Count Urgent vs Routine vs STAT
    urgent_count = db.query(Study).filter(Study.priority == "URGENT").count()
    routine_count = db.query(Study).filter(Study.priority == "ROUTINE").count()
    stat_count = db.query(Study).filter(Study.priority == "STAT").count()

    return {
        "centres": centre_stats,
        "doctors": doctor_stats,
        "priority": {
            "urgent": urgent_count,
            "routine": routine_count,
            "stat": stat_count
        }
    }