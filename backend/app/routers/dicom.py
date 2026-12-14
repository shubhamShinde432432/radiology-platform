"""
Radiology Platform - DICOM upload router.

Endpoint:
    POST /api/dicom/upload

Flow:
    file -> Orthanc /instances -> ParentStudy
    -> fetch StudyInstanceUID from Orthanc
    -> save on Study row -> return viewer URL
"""

from io import BytesIO

from fastapi import (
    APIRouter,
    Depends,
    File,
    Header,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from sqlalchemy.orm import Session

import pydicom

from app.config import settings
from app.database import get_db
from app.deps import require_role
from app.models import Patient, Study, User
from app.services import orthanc


router = APIRouter(prefix="/api/dicom", tags=["dicom"])


def _is_admin(u: User) -> bool:
    return u.role.upper() == "ADMIN"


def _is_centre(u: User) -> bool:
    return u.role.upper() == "DIAGNOSTIC_CENTRE"


def _build_viewer_url(study_instance_uid: str) -> str:
    base = settings.OHIF_URL.rstrip("/")
    return f"{base}?StudyInstanceUIDs={study_instance_uid}"


def _extract_study_instance_uid(orthanc_study_id: str) -> str | None:
    """
    Try multiple Orthanc endpoints to find the StudyInstanceUID.

    1. /studies/{id} -> MainDicomTags.StudyInstanceUID
    2. /studies/{id}/shared-tags -> find entry with Name == StudyInstanceUID
    """
    # Try the simple endpoint first
    try:
        info = orthanc.get_study(orthanc_study_id)
        uid = (info.get("MainDicomTags") or {}).get("StudyInstanceUID")
        if uid:
            return uid
    except orthanc.OrthancError:
        pass

    # Fallback: walk shared-tags payload
    try:
        tags = orthanc.get_study_main_dicom_tags(orthanc_study_id)
    except orthanc.OrthancError:
        return None

    # Case 1: keyed by DICOM tag number, e.g. "0020,000d" -> {Name: "StudyInstanceUID", Value: "..."}
    for key, value in tags.items():
        if isinstance(value, dict):
            if value.get("Name") == "StudyInstanceUID":
                v = value.get("Value")
                if isinstance(v, list) and v:
                    return v[0]
                if isinstance(v, str):
                    return v

    # Case 2: keyed directly by "StudyInstanceUID" -> {Value: [...]}
    if "StudyInstanceUID" in tags:
        v = tags["StudyInstanceUID"]
        if isinstance(v, dict):
            value = v.get("Value")
            if isinstance(value, list) and value:
                return value[0]
            if isinstance(value, str):
                return value

    return None


@router.post("/upload")
async def upload_dicom(
    study_id: int = Query(...),
    accession_number: str = Query(...),
    modality: str = Query(...),
    body_part: str | None = Query(default=None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("ADMIN", "DIAGNOSTIC_CENTRE")),
):
    # 1. Study must exist
    study = db.query(Study).filter(Study.id == study_id).first()
    if study is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Study not found.",
        )

    # 2. Ownership
    patient = db.query(Patient).filter(Patient.id == study.patient_id).first()
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Study has no valid patient.",
        )

    if _is_centre(user):
        if (
            not user.diagnostic_centre_id
            or patient.diagnostic_centre_id != user.diagnostic_centre_id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have access to this study.",
            )
    elif not _is_admin(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to upload DICOM.",
        )

    # 3. Sanity checks
    if accession_number.strip() != study.accession_number:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Accession number does not match the study.",
        )

    if modality.strip().upper() != study.modality.upper():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Modality does not match the study.",
        )

    # 4. Read file bytes
    try:
        raw = await file.read()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not read uploaded file: {e}",
        )

    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    # 5. Send to Orthanc
    try:
        result = orthanc.upload_dicom(raw)
    except orthanc.OrthancError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Orthanc error: {e.message}",
        )

    orthanc_study_id = result.get("ParentStudy") or result.get("ID")
    if not orthanc_study_id:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Orthanc did not return a Study ID.",
        )

    # 6. Extract StudyInstanceUID via our multi-strategy helper
    study_instance_uid = _extract_study_instance_uid(orthanc_study_id)

    if not study_instance_uid:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not determine StudyInstanceUID from Orthanc.",
        )

    # 7. Persist
    study.orthanc_study_id = orthanc_study_id
    study.study_instance_uid = study_instance_uid
    if body_part:
        study.body_part = body_part
    if study.workflow_status not in ("ASSIGNED", "REPORTING", "FINAL", "DELIVERED"):
        study.workflow_status = "PENDING"

    db.commit()
    db.refresh(study)

    return {
        "message": "DICOM uploaded successfully.",
        "study_id": study.id,
        "orthanc_study_id": study.orthanc_study_id,
        "study_instance_uid": study.study_instance_uid,
        "viewer_url": _build_viewer_url(study.study_instance_uid),
    }


# =====================================================================
# POST /api/dicom/auto-ingest
# ---------------------------------------------------------------------
# Machine-to-machine ingest for the scanner folder watcher.
#
#   Header:  X-API-Key: <settings.AUTO_INGEST_API_KEY>
#   Body:    multipart file (DICOM)
#
# Rules (Strategy A - strict patient match):
#   - Read PatientID from the DICOM header
#   - If a Patient with that mrn exists -> attach / create study
#   - If not  -> reject with 422. Nothing is saved.
# =====================================================================
def _require_ingest_key(x_api_key: str | None) -> None:
    expected = (settings.AUTO_INGEST_API_KEY or "").strip()
    if not expected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Auto-ingest is not configured. Set AUTO_INGEST_API_KEY in .env.",
        )
    if not x_api_key or x_api_key != expected:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-API-Key.",
        )


def _read_dicom_header(raw: bytes) -> dict:
    """Parse a DICOM byte string and return the tags we care about."""
    try:
        ds = pydicom.dcmread(BytesIO(raw), stop_before_pixels=True, force=True)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not read DICOM header: {e}",
        )

    def _s(tag: str) -> str | None:
        v = ds.get(tag)
        if v is None:
            return None
        s = str(v).strip()
        return s or None

    return {
        "patient_id": _s("PatientID"),
        "accession_number": _s("AccessionNumber"),
        "modality": _s("Modality"),
        "body_part": _s("BodyPartExamined"),
    }


@router.post("/auto-ingest")
async def auto_ingest_dicom(
    x_api_key: str | None = Header(default=None, alias="X-API-Key"),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    # 1. API key check
    _require_ingest_key(x_api_key)

    # 2. Read file bytes
    try:
        raw = await file.read()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not read uploaded file: {e}",
        )
    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    # 3. Parse DICOM header
    tags = _read_dicom_header(raw)

    patient_id = tags["patient_id"]
    accession_number = tags["accession_number"]
    modality = tags["modality"]
    body_part = tags["body_part"]

    if not patient_id:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="DICOM header has no PatientID.",
        )
    if not accession_number:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="DICOM header has no AccessionNumber.",
        )
    if not modality:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="DICOM header has no Modality.",
        )

    # 4. STRICT patient match: PatientID must equal an existing Patient.mrn
    patient = (
        db.query(Patient)
        .filter(Patient.mrn == patient_id)
        .first()
    )
    if patient is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"No patient with MRN '{patient_id}'. "
                "Create the patient in the app first, then scan."
            ),
        )

    # 5. Find or create the study
    study = (
        db.query(Study)
        .filter(
            Study.patient_id == patient.id,
            Study.accession_number == accession_number,
        )
        .first()
    )

    if study is None:
        study = Study(
            patient_id=patient.id,
            radiologist_id=None,
            accession_number=accession_number,
            modality=modality.upper(),
            body_part=body_part,
            priority="ROUTINE",
            status="PENDING",
            workflow_status="PENDING",
        )
        db.add(study)
        db.commit()
        db.refresh(study)

    # 6. Upload to Orthanc
    try:
        result = orthanc.upload_dicom(raw)
    except orthanc.OrthancError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Orthanc error: {e.message}",
        )

    orthanc_study_id = result.get("ParentStudy") or result.get("ID")
    if not orthanc_study_id:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Orthanc did not return a Study ID.",
        )

    study_instance_uid = _extract_study_instance_uid(orthanc_study_id)
    if not study_instance_uid:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not determine StudyInstanceUID from Orthanc.",
        )

    # 7. Persist
    study.orthanc_study_id = orthanc_study_id
    study.study_instance_uid = study_instance_uid
    if study.workflow_status not in ("ASSIGNED", "REPORTING", "FINAL", "DELIVERED"):
        study.workflow_status = "PENDING"
    db.commit()
    db.refresh(study)

    return {
        "message": "DICOM auto-ingested.",
        "study_id": study.id,
        "patient_id": patient.id,
        "accession_number": study.accession_number,
        "orthanc_study_id": study.orthanc_study_id,
        "study_instance_uid": study.study_instance_uid,
        "viewer_url": _build_viewer_url(study.study_instance_uid),
    }
