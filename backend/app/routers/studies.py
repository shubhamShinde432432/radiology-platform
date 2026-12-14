"""
Radiology Platform - Studies Router
"""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_admin, require_role
from app.models import Patient, Radiologist, Study, User


router = APIRouter(prefix="/api/studies", tags=["studies"])


ALLOWED_PRIORITIES = {"ROUTINE", "URGENT", "STAT"}


class StudyCreate(BaseModel):
    patient_id: int
    accession_number: str = Field(..., min_length=1, max_length=60)
    modality: str = Field(..., min_length=1, max_length=20)
    body_part: str | None = Field(default=None, max_length=60)
    priority: str = Field(default="ROUTINE", max_length=20)


class StudyResponse(BaseModel):
    id: int
    patient_id: int
    radiologist_id: int | None = None
    accession_number: str
    modality: str
    body_part: str | None = None
    priority: str
    status: str
    workflow_status: str
    orthanc_study_id: str | None = None
    study_instance_uid: str | None = None
    created_at: datetime | None = None # ADDED CREATED_AT HERE

    class Config:
        from_attributes = True


class AssignRequest(BaseModel):
    radiologist_id: int


def _is_admin(u: User) -> bool:
    return u.role.upper() == "ADMIN"


def _is_centre(u: User) -> bool:
    return u.role.upper() == "DIAGNOSTIC_CENTRE"


def _is_radiologist(u: User) -> bool:
    return u.role.upper() == "RADIOLOGIST"


def _assert_can_view_study(user: User, study: Study, patient: Patient) -> None:
    if _is_admin(user):
        return

    if _is_centre(user):
        if (
            not user.diagnostic_centre_id
            or patient.diagnostic_centre_id != user.diagnostic_centre_id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have access to this study.",
            )
        return

    if _is_radiologist(user):
        if not user.radiologist_id or study.radiologist_id != user.radiologist_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have access to this study.",
            )
        return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have access to this study.",
    )


@router.get("", response_model=list[StudyResponse])
def list_studies(
    db: Session = Depends(get_db),
    user: User = Depends(
        require_role("ADMIN", "DIAGNOSTIC_CENTRE", "RADIOLOGIST")
    ),
):
    q = db.query(Study)

    if _is_admin(user):
        return q.order_by(Study.id.desc()).all()

    if _is_centre(user):
        if not user.diagnostic_centre_id:
            return []
        rows = (
            q.join(Patient, Study.patient_id == Patient.id)
            .filter(Patient.diagnostic_centre_id == user.diagnostic_centre_id)
            .order_by(Study.id.desc())
            .all()
        )
        return rows

    if _is_radiologist(user):
        if not user.radiologist_id:
            return []
        return (
            q.filter(Study.radiologist_id == user.radiologist_id)
            .order_by(Study.id.desc())
            .all()
        )

    return []


@router.post(
    "",
    response_model=StudyResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_study(
    payload: StudyCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("ADMIN", "DIAGNOSTIC_CENTRE")),
):
    patient = (
        db.query(Patient)
        .filter(Patient.id == payload.patient_id)
        .first()
    )
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found.",
        )

    if _is_centre(user):
        if (
            not user.diagnostic_centre_id
            or patient.diagnostic_centre_id != user.diagnostic_centre_id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have access to this patient.",
            )

    priority = payload.priority.strip().upper()
    if priority not in ALLOWED_PRIORITIES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"priority must be one of {sorted(ALLOWED_PRIORITIES)}.",
        )

    accession = payload.accession_number.strip()
    dup = (
        db.query(Study)
        .filter(Study.accession_number == accession)
        .first()
    )
    if dup:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A study with this accession number already exists.",
        )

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
    db.refresh(study)
    return study


@router.get("/{study_id}", response_model=StudyResponse)
def get_study(
    study_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    study = db.query(Study).filter(Study.id == study_id).first()
    if study is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Study not found.",
        )
    patient = db.query(Patient).filter(Patient.id == study.patient_id).first()
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Study has no valid patient.",
        )
    _assert_can_view_study(user, study, patient)
    return study


@router.patch("/{study_id}/assign", response_model=StudyResponse)
def assign_radiologist(
    study_id: int,
    payload: AssignRequest,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    study = db.query(Study).filter(Study.id == study_id).first()
    if study is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Study not found.",
        )

    radiologist = (
        db.query(Radiologist)
        .filter(Radiologist.id == payload.radiologist_id)
        .first()
    )
    if radiologist is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Radiologist not found.",
        )

    study.radiologist_id = radiologist.id
    if study.workflow_status == "PENDING":
        study.workflow_status = "ASSIGNED"
    if study.status == "PENDING":
        study.status = "ASSIGNED"

    # EXPLICIT UPDATE FOR PATIENT STATUS
    patient = db.query(Patient).filter(Patient.id == study.patient_id).first()
    if patient:
        patient.status = "READ"
        db.add(patient)

    db.commit()
    db.refresh(study)
    return study