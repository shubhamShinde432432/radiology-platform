from typing import Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_role
from app.models import DiagnosticCentre, Patient, Study, User
from app.routers.studies import StudyResponse

router = APIRouter(prefix="/api/patients", tags=["patients"])

class PatientCreate(BaseModel):
    mrn: Optional[str] = Field(default=None, max_length=50)
    name: str = Field(..., min_length=2, max_length=150)
    age: int | None = Field(default=None, ge=0, le=130)
    gender: str | None = Field(default=None, max_length=20)
    phone: str | None = Field(default=None, max_length=30)
    referring_doctor: str | None = Field(default=None, max_length=150)
    diagnostic_centre_id: Optional[int] = None
    history: Optional[str] = None
    body_part: Optional[str] = Field(default=None, max_length=60)
    priority: Optional[str] = Field(default="ROUTINE", max_length=20)

class PatientResponse(BaseModel):
    id: int
    diagnostic_centre_id: Optional[int] = None
    mrn: Optional[str] = None
    name: str
    age: int | None = None
    gender: str | None = None
    phone: str | None = None
    referring_doctor: str | None = None
    history: Optional[str] = None
    body_part: Optional[str] = None
    priority: Optional[str] = None
    created_at: Optional[datetime] = None
    study_instance_uid: Optional[str] = None
    file_url: Optional[str] = None
    file_type: Optional[str] = None
    status: str

    class Config:
        from_attributes = True

def _is_admin(user: User) -> bool:
    return user.role.upper() == "ADMIN"

def _is_centre(user: User) -> bool:
    return user.role.upper() == "DIAGNOSTIC_CENTRE"

def _is_radiologist(user: User) -> bool:
    return user.role.upper() == "RADIOLOGIST"

@router.get("", response_model=list[PatientResponse])
def list_patients(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("ADMIN", "DIAGNOSTIC_CENTRE", "RADIOLOGIST")),
):
    db.expire_all()

    q = db.query(Patient)

    if _is_admin(user):
        rows = q.order_by(Patient.id.desc()).all()
    elif _is_centre(user):
        if not user.diagnostic_centre_id:
            raise HTTPException(status_code=403, detail="Your account is not linked to a diagnostic centre.")
        rows = q.filter(Patient.diagnostic_centre_id == user.diagnostic_centre_id).order_by(Patient.id.desc()).all()
    elif _is_radiologist(user):
        rows = q.order_by(Patient.id.desc()).all()
    else:
        raise HTTPException(status_code=403, detail="You are not allowed to list patients.")

    result = []
    for p in rows:
        db.refresh(p)
        p_dict = PatientResponse.model_validate(p).model_dump()
        latest_study = db.query(Study).filter(Study.patient_id == p.id).order_by(Study.id.desc()).first()
        if latest_study:
            if latest_study.study_instance_uid:
                p_dict["study_instance_uid"] = latest_study.study_instance_uid
            # Fallback: if patient has no body_part, use study's
            if not p_dict.get("body_part") and latest_study.body_part:
                p_dict["body_part"] = latest_study.body_part
        result.append(p_dict)
    return result

@router.post("", response_model=PatientResponse, status_code=status.HTTP_201_CREATED)
def create_patient(
    payload: PatientCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("ADMIN", "DIAGNOSTIC_CENTRE")),
):
    if _is_admin(user):
        if not payload.diagnostic_centre_id:
            raise HTTPException(status_code=422, detail="diagnostic_centre_id is required for admin users.")
        centre_id = payload.diagnostic_centre_id
    elif _is_centre(user):
        if not user.diagnostic_centre_id:
            raise HTTPException(status_code=403, detail="Your account is not linked to a diagnostic centre.")
        centre_id = user.diagnostic_centre_id
    else:
        raise HTTPException(status_code=403, detail="You are not allowed to create patients.")

    centre = db.query(DiagnosticCentre).filter(DiagnosticCentre.id == centre_id).first()
    if centre is None:
        raise HTTPException(status_code=404, detail="Diagnostic centre not found.")

    mrn = payload.mrn.strip() if payload.mrn else None
    if mrn:
        duplicate = db.query(Patient).filter(Patient.diagnostic_centre_id == centre_id, Patient.mrn == mrn).first()
        if duplicate:
            raise HTTPException(status_code=409, detail="A patient with this MRN already exists for this centre.")

    patient = Patient(
        diagnostic_centre_id=centre_id,
        mrn=mrn,
        name=payload.name.strip(),
        age=payload.age,
        gender=payload.gender,
        phone=payload.phone,
        referring_doctor=payload.referring_doctor,
        history=payload.history,
        body_part=payload.body_part,
        priority=(payload.priority or "ROUTINE").upper(),
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient

@router.get("/{patient_id}", response_model=PatientResponse)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found.")
    if _is_admin(user):
        return patient
    if _is_centre(user) and patient.diagnostic_centre_id == user.diagnostic_centre_id:
        return patient
    if _is_radiologist(user):
        return patient
    raise HTTPException(status_code=403, detail="You do not have access to this patient.")

# =====================================================================
# POST /api/patients/with-study
# =====================================================================
class PatientWithStudyCreate(BaseModel):
    mrn: Optional[str] = Field(default=None, max_length=50)
    name: str = Field(..., min_length=2, max_length=150)
    age: int | None = Field(default=None, ge=0, le=130)
    gender: str | None = Field(default=None, max_length=20)
    phone: str | None = Field(default=None, max_length=30)
    referring_doctor: str | None = Field(default=None, max_length=150)
    diagnostic_centre_id: Optional[int] = None
    history: Optional[str] = None
    accession_number: str = Field(..., min_length=1, max_length=60)
    modality: str = Field(..., min_length=1, max_length=20)
    body_part: str | None = Field(default=None, max_length=60)
    priority: str = Field(default="ROUTINE", max_length=20)

class PatientWithStudyResponse(BaseModel):
    patient: PatientResponse
    study: StudyResponse

@router.post("/with-study", response_model=PatientWithStudyResponse, status_code=status.HTTP_201_CREATED)
def create_patient_with_study(
    payload: PatientWithStudyCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("ADMIN", "DIAGNOSTIC_CENTRE")),
):
    if _is_admin(user):
        if not payload.diagnostic_centre_id:
            raise HTTPException(status_code=422, detail="diagnostic_centre_id is required for admin users.")
        centre_id = payload.diagnostic_centre_id
    elif _is_centre(user):
        if not user.diagnostic_centre_id:
            raise HTTPException(status_code=403, detail="Your account is not linked to a diagnostic centre.")
        centre_id = user.diagnostic_centre_id
    else:
        raise HTTPException(status_code=403, detail="You are not allowed to create patients.")

    centre = db.query(DiagnosticCentre).filter(DiagnosticCentre.id == centre_id).first()
    if centre is None:
        raise HTTPException(status_code=404, detail="Diagnostic centre not found.")

    mrn = payload.mrn.strip() if payload.mrn else None
    if mrn:
        dup_mrn = db.query(Patient).filter(Patient.diagnostic_centre_id == centre_id, Patient.mrn == mrn).first()
        if dup_mrn:
            raise HTTPException(status_code=409, detail="A patient with this MRN already exists for this centre.")

    accession = payload.accession_number.strip()
    dup_acc = db.query(Study).filter(Study.accession_number == accession).first()
    if dup_acc:
        raise HTTPException(status_code=409, detail="A study with this accession number already exists.")

    priority = payload.priority.strip().upper()
    if priority not in {"ROUTINE", "URGENT", "STAT"}:
        raise HTTPException(status_code=422, detail="priority must be ROUTINE, URGENT or STAT.")

    try:
        patient = Patient(
            diagnostic_centre_id=centre_id,
            mrn=mrn,
            name=payload.name.strip(),
            age=payload.age,
            gender=payload.gender,
            phone=payload.phone,
            referring_doctor=payload.referring_doctor,
            history=payload.history,
            body_part=payload.body_part,
            priority=priority,
        )
        db.add(patient)
        db.flush()

        study = Study(
            patient_id=patient.id,
            radiologist_id=None,
            accession_number=accession,
            modality=payload.modality.strip().upper(),
            body_part=payload.body_part,
            priority=priority,
            status="PENDING",
            workflow_status="PENDING",
        )
        db.add(study)
        db.commit()
        db.refresh(patient)
        db.refresh(study)
    except Exception:
        db.rollback()
        raise

    return PatientWithStudyResponse(
        patient=PatientResponse.model_validate(patient),
        study=StudyResponse.model_validate(study),
    )

# =====================================================================
# PATCH /api/patients/{patient_id} (Update History)
# =====================================================================
class PatientHistoryUpdate(BaseModel):
    history: str | None = None

@router.patch("/{patient_id}", response_model=PatientResponse)
def update_patient_history(
    patient_id: int,
    payload: PatientHistoryUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("ADMIN", "DIAGNOSTIC_CENTRE")),
):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found.")

    if _is_centre(user):
        if not user.diagnostic_centre_id or patient.diagnostic_centre_id != user.diagnostic_centre_id:
            raise HTTPException(status_code=403, detail="You do not have access to this patient.")

    patient.history = payload.history
    db.commit()
    db.refresh(patient)
    return patient