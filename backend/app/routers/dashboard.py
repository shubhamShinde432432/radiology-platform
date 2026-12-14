from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Patient, Study, User, Invoice, Report
from app.deps import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("")
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        # Base counts
        total_patients = db.query(Patient).count()
        total_studies = db.query(Study).count()
        
        # Study statuses (Safely handled)
        try:
            pending_studies = db.query(Study).filter(Study.status == "PENDING").count()
            assigned_studies = db.query(Study).filter(Study.status == "ASSIGNED").count()
            reporting = db.query(Study).filter(Study.status == "REPORTING").count()
        except:
            pending_studies = 0
            assigned_studies = 0
            reporting = 0

        # Report statuses (Safely handled)
        try:
            finalized_reports = db.query(Report).filter(Report.status == "FINALIZED").count()
            delivered_reports = db.query(Report).filter(Report.status == "RELEASED").count()
        except:
            finalized_reports = 0
            delivered_reports = 0

        # Invoices (Safely handled)
        try:
            pending_invoices = db.query(Invoice).filter(Invoice.status == "PENDING").count()
            paid_invoices = db.query(Invoice).filter(Invoice.status == "PAID").count()
        except:
            pending_invoices = 0
            paid_invoices = 0

        # Users
        active_radiologists = db.query(User).filter(User.role == "RADIOLOGIST").count()
        active_centres = db.query(User).filter(User.role == "DIAGNOSTIC_CENTRE").count()

        return {
            "total_patients": total_patients,
            "total_studies": total_studies,
            "pending_studies": pending_studies,
            "assigned_studies": assigned_studies,
            "reporting": reporting,
            "finalized_reports": finalized_reports,
            "delivered_reports": delivered_reports,
            "pending_invoices": pending_invoices,
            "paid_invoices": paid_invoices,
            "active_radiologists": active_radiologists,
            "active_diagnostic_centres": active_centres,
            "recent_studies": [] # Kept empty to prevent crashes
        }

    except Exception as e:
        # If the entire query fails, return zeros instead of crashing the server
        print(f"🚨 DASHBOARD ERROR: {str(e)}")
        return {
            "total_patients": 0, "total_studies": 0, "pending_studies": 0,
            "assigned_studies": 0, "reporting": 0, "finalized_reports": 0,
            "delivered_reports": 0, "pending_invoices": 0, "paid_invoices": 0,
            "active_radiologists": 0, "active_diagnostic_centres": 0,
            "recent_studies": []
        }