"""
Radiology Platform - Reports Router
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_admin, require_role
from app.models import DiagnosticCentre, Patient, Radiologist, Report, Study, User

router = APIRouter(prefix="/api/reports", tags=["reports"])

# Schemas
class ReportCreate(BaseModel):
    study_id: int
    findings: str | None = None
    impression: str | None = None

class ReportUpdate(BaseModel):
    findings: str | None = None
    impression: str | None = None
    # Patient fields (editable from the report modal)
    patient_name: str | None = None
    patient_mrn: str | None = None
    patient_age: int | None = None
    patient_gender: str | None = None
    patient_referring_doctor: str | None = None
    patient_phone: str | None = None
    patient_history: str | None = None
    body_part: str | None = None

class ReportResponse(BaseModel):
    id: int
    study_id: int
    patient_id: int | None = None
    findings: str | None = None
    impression: str | None = None
    radiologist_name: str | None = None
    radiologist_signature: str | None = None
    radiologist_registration: str | None = None
    status: str
    finalized_at: datetime | None = None
    released_at: datetime | None = None
    released_by: int | None = None

    accession_number: str | None = None
    modality: str | None = None
    body_part: str | None = None

    patient_name: str | None = None
    patient_mrn: str | None = None
    patient_age: int | None = None
    patient_gender: str | None = None
    patient_referring_doctor: str | None = None
    patient_phone: str | None = None
    patient_history: str | None = None

    diagnostic_centre_name: str | None = None
    diagnostic_centre_address: str | None = None
    diagnostic_centre_phone: str | None = None

    class Config:
        from_attributes = True

# Helpers
def _is_admin(u: User) -> bool:
    return u.role.upper() == "ADMIN"

def _is_centre(u: User) -> bool:
    return u.role.upper() == "DIAGNOSTIC_CENTRE"

def _is_radiologist(u: User) -> bool:
    return u.role.upper() == "RADIOLOGIST"

def _load_study_or_404(db: Session, study_id: int) -> Study:
    study = db.query(Study).filter(Study.id == study_id).first()
    if study is None:
        raise HTTPException(status_code=404, detail="Study not found.")
    return study

def _load_patient_or_500(db: Session, patient_id: int) -> Patient:
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if patient is None:
        raise HTTPException(status_code=500, detail="Study has no valid patient.")
    return patient

def _assert_radiologist_owns_study(user: User, study: Study) -> None:
    if not user.radiologist_id or study.radiologist_id != user.radiologist_id:
        raise HTTPException(status_code=403, detail="This study is not assigned to you.")

def _radiologist_name_for(db: Session, user: User) -> str | None:
    if not user.radiologist_id:
        return user.full_name or user.username
    r = db.query(Radiologist).filter(Radiologist.id == user.radiologist_id).first()
    if r is None:
        return user.full_name or user.username
    return r.name

def _enrich_report(db: Session, report: Report, study: Study, patient: Patient) -> ReportResponse:
    centre = None
    if patient.diagnostic_centre_id:
        centre = db.query(DiagnosticCentre).filter(DiagnosticCentre.id == patient.diagnostic_centre_id).first()

    rad = None
    if study.radiologist_id:
        rad = db.query(Radiologist).filter(Radiologist.id == study.radiologist_id).first()

    payload = ReportResponse.model_validate(report)
    payload.accession_number = study.accession_number
    payload.modality = study.modality
    payload.body_part = study.body_part
    payload.patient_name = patient.name
    payload.patient_mrn = patient.mrn
    payload.patient_age = patient.age
    payload.patient_gender = patient.gender
    payload.patient_referring_doctor = patient.referring_doctor
    payload.patient_phone = patient.phone
    payload.patient_history = patient.history

    if rad:
        payload.radiologist_signature = rad.signature_url
        payload.radiologist_registration = rad.registration_number

    if centre is not None:
        payload.diagnostic_centre_name = centre.name
        payload.diagnostic_centre_address = centre.address
        payload.diagnostic_centre_phone = centre.phone
    return payload

# Endpoints
@router.get("", response_model=list[ReportResponse])
def list_reports(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("ADMIN", "RADIOLOGIST", "DIAGNOSTIC_CENTRE")),
):
    q = db.query(Report)

    if _is_admin(user):
        reports = q.order_by(Report.id.desc()).all()
    elif _is_radiologist(user):
        if not user.radiologist_id:
            return []
        reports = q.join(Study, Report.study_id == Study.id).filter(Study.radiologist_id == user.radiologist_id).order_by(Report.id.desc()).all()
    elif _is_centre(user):
        if not user.diagnostic_centre_id:
            return []
        reports = q.join(Study, Report.study_id == Study.id).join(Patient, Study.patient_id == Patient.id).filter(
            Patient.diagnostic_centre_id == user.diagnostic_centre_id,
            Report.released_at.isnot(None),
        ).order_by(Report.id.desc()).all()
    else:
        return []

    result = []
    for r in reports:
        study = _load_study_or_404(db, r.study_id)
        patient = _load_patient_or_500(db, study.patient_id)
        result.append(_enrich_report(db, r, study, patient))

    return result

@router.get("/by-study/{study_id}", response_model=ReportResponse | None)
def get_report_for_study(
    study_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    study = _load_study_or_404(db, study_id)
    patient = _load_patient_or_500(db, study.patient_id)

    if _is_admin(user):
        pass
    elif _is_radiologist(user):
        _assert_radiologist_owns_study(user, study)
    elif _is_centre(user):
        if not user.diagnostic_centre_id or patient.diagnostic_centre_id != user.diagnostic_centre_id:
            raise HTTPException(status_code=403, detail="You do not have access to this study.")
    else:
        raise HTTPException(status_code=403, detail="You do not have access to this report.")

    report = db.query(Report).filter(Report.study_id == study.id).first()
    if report is None:
        return None

    if _is_centre(user) and report.released_at is None:
        return None

    return _enrich_report(db, report, study, patient)

@router.post("", response_model=ReportResponse, status_code=status.HTTP_201_CREATED)
def create_report(
    payload: ReportCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("RADIOLOGIST")),
):
    study = _load_study_or_404(db, payload.study_id)
    _assert_radiologist_owns_study(user, study)

    existing = db.query(Report).filter(Report.study_id == study.id).first()
    if existing:
        raise HTTPException(status_code=409, detail="A report already exists for this study.")

    report = Report(
        study_id=study.id,
        patient_id=study.patient_id,
        findings=payload.findings,
        impression=payload.impression,
        radiologist_name=_radiologist_name_for(db, user),
        status="DRAFT",
    )
    db.add(report)

    if study.workflow_status not in ("FINAL", "DELIVERED"):
        study.workflow_status = "REPORTING"

    db.commit()
    db.refresh(report)
    return report

@router.patch("/{report_id}", response_model=ReportResponse)
def update_report(
    report_id: int,
    payload: ReportUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("RADIOLOGIST", "ADMIN")),
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found.")

    study = _load_study_or_404(db, report.study_id)
    patient = _load_patient_or_500(db, study.patient_id)

    # Radiologist must own the study; Admin can edit any
    if user.role.upper() == "RADIOLOGIST":
        _assert_radiologist_owns_study(user, study)

    # Allow editing DRAFT and FINAL (Admin can update after Doctor sends)
    if report.status not in ("DRAFT", "FINAL"):
        raise HTTPException(
            status_code=400,
            detail="Only draft or final reports can be edited.",
        )

    # --- Report content ---
    if payload.findings is not None:
        report.findings = payload.findings
    if payload.impression is not None:
        report.impression = payload.impression

    # --- Patient details (editable from the report modal) ---
    if payload.patient_name is not None:
        patient.name = payload.patient_name
    if payload.patient_mrn is not None:
        patient.mrn = payload.patient_mrn
    if payload.patient_age is not None:
        patient.age = payload.patient_age
    if payload.patient_gender is not None:
        patient.gender = payload.patient_gender
    if payload.patient_referring_doctor is not None:
        patient.referring_doctor = payload.patient_referring_doctor
    if payload.patient_phone is not None:
        patient.phone = payload.patient_phone
    if payload.patient_history is not None:
        patient.history = payload.patient_history
    if payload.body_part is not None:
        study.body_part = payload.body_part
        patient.body_part = payload.body_part

    if study.workflow_status not in ("FINAL", "DELIVERED"):
        study.workflow_status = "REPORTING"

    db.commit()
    db.refresh(report)
    return _enrich_report(db, report, study, patient)

@router.post("/{report_id}/finalize", response_model=ReportResponse)
def finalize_report(
    report_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("RADIOLOGIST")),
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found.")

    study = _load_study_or_404(db, report.study_id)
    _assert_radiologist_owns_study(user, study)

    if report.status != "DRAFT":
        raise HTTPException(status_code=400, detail="Only draft reports can be finalized.")

    if not (report.findings or "").strip() and not (report.impression or "").strip():
        raise HTTPException(status_code=400, detail="Report must have findings or impression before finalizing.")

    report.status = "FINAL"
    report.finalized_at = datetime.utcnow()
    study.status = "COMPLETED"
    study.workflow_status = "FINAL"

    patient = _load_patient_or_500(db, study.patient_id)
    if patient:
        patient.status = "REPORTED"

    db.commit()
    db.refresh(report)
    return report

@router.post("/{report_id}/release", response_model=ReportResponse)
def release_report(
    report_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found.")

    if report.status != "FINAL":
        raise HTTPException(status_code=400, detail="Only finalized reports can be released.")

    study = _load_study_or_404(db, report.study_id)

    report.status = "RELEASED"
    report.released_at = datetime.utcnow()
    report.released_by = admin.id
    study.workflow_status = "DELIVERED"

    patient = _load_patient_or_500(db, study.patient_id)
    if patient:
        patient.status = "COMPLETED"

    db.commit()
    db.refresh(report)
    return report