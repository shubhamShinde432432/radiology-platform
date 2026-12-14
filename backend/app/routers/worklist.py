"""
Radiology Platform - Worklist router.

Endpoint:
    GET /api/worklist

Role scoping:
    ADMIN               -> all studies
    RADIOLOGIST         -> only studies assigned to their radiologist_id
    DIAGNOSTIC_CENTRE   -> only studies of their centre's patients

Optional query filters:
    search, modality, priority, workflow_status, radiologist_id (admin only)
"""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_role
from app.models import (
    DiagnosticCentre,
    Patient,
    Radiologist,
    Study,
    User,
)


router = APIRouter(prefix="/api/worklist", tags=["worklist"])


class WorklistItem(BaseModel):
    # Study
    study_id: int
    accession_number: str
    modality: str
    body_part: Optional[str] = None
    priority: str
    workflow_status: str
    status: str
    study_created_at: datetime
    orthanc_study_id: Optional[str] = None
    study_instance_uid: Optional[str] = None

    # Patient
    patient_id: int
    patient_mrn: str
    patient_name: str
    patient_age: Optional[int] = None
    patient_gender: Optional[str] = None

    # Diagnostic centre
    diagnostic_centre_id: Optional[int] = None
    diagnostic_centre_name: Optional[str] = None

    # Radiologist
    radiologist_id: Optional[int] = None
    radiologist_name: Optional[str] = None


@router.get("", response_model=list[WorklistItem])
def get_worklist(
    search: Optional[str] = Query(default=None),
    modality: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    workflow_status: Optional[str] = Query(default=None),
    radiologist_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(
        require_role("ADMIN", "RADIOLOGIST", "DIAGNOSTIC_CENTRE")
    ),
):
    role = user.role.upper()

    # ----------------------------------------------------------------
    # Build the base query with joins
    # ----------------------------------------------------------------
    q = (
        db.query(Study, Patient, DiagnosticCentre, Radiologist)
        .join(Patient, Study.patient_id == Patient.id)
        .outerjoin(
            DiagnosticCentre,
            Patient.diagnostic_centre_id == DiagnosticCentre.id,
        )
        .outerjoin(Radiologist, Study.radiologist_id == Radiologist.id)
    )

    # ----------------------------------------------------------------
    # Role-based scoping
    # ----------------------------------------------------------------
    if role == "RADIOLOGIST":
        if not user.radiologist_id:
            return []
        q = q.filter(Study.radiologist_id == user.radiologist_id)
    elif role == "DIAGNOSTIC_CENTRE":
        if not user.diagnostic_centre_id:
            return []
        q = q.filter(
            Patient.diagnostic_centre_id == user.diagnostic_centre_id
        )
    elif role == "ADMIN":
        # Admin sees all. Optional radiologist_id filter allowed.
        if radiologist_id is not None:
            q = q.filter(Study.radiologist_id == radiologist_id)
    else:
        return []

    # ----------------------------------------------------------------
    # Optional filters
    # ----------------------------------------------------------------
    if modality:
        q = q.filter(Study.modality == modality.strip().upper())

    if priority:
        q = q.filter(Study.priority == priority.strip().upper())

    if workflow_status:
        q = q.filter(
            Study.workflow_status == workflow_status.strip().upper()
        )

    if search:
        s = f"%{search.strip().lower()}%"
        q = q.filter(
            (Study.accession_number.ilike(s))
            | (Patient.mrn.ilike(s))
            | (Patient.name.ilike(s))
        )

    q = q.order_by(Study.id.desc())
    rows = q.all()

    # ----------------------------------------------------------------
    # Flatten the join into WorklistItem
    # ----------------------------------------------------------------
    items: list[WorklistItem] = []
    for study, patient, centre, radiologist in rows:
        items.append(
            WorklistItem(
                study_id=study.id,
                accession_number=study.accession_number,
                modality=study.modality,
                body_part=study.body_part,
                priority=study.priority,
                workflow_status=study.workflow_status,
                status=study.status,
                study_created_at=study.created_at,
                orthanc_study_id=study.orthanc_study_id,
                study_instance_uid=study.study_instance_uid,
                patient_id=patient.id,
                patient_mrn=patient.mrn,
                patient_name=patient.name,
                patient_age=patient.age,
                patient_gender=patient.gender,
                diagnostic_centre_id=centre.id if centre else None,
                diagnostic_centre_name=centre.name if centre else None,
                radiologist_id=radiologist.id if radiologist else None,
                radiologist_name=radiologist.name if radiologist else None,
            )
        )
    return items
