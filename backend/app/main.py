"""
Radiology Platform - Backend Entry Point
"""

import os
import shutil
import datetime
from fastapi import FastAPI, UploadFile, File, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import engine, get_db, Base
from app.models import (
    Patient, User, Study, Report, DiagnosticCentre,
    Radiologist, Consent, Invoice, AuditLog, EmergencyMessage,
)
from app.deps import get_current_user

from app.routers import auth as auth_router
from app.routers import diagnostic_centres as dc_router
from app.routers import radiologists as rad_router
from app.routers import users as users_router
from app.routers import patients as patients_router
from app.routers import studies as studies_router
from app.routers import dicom as dicom_router
from app.routers import worklist as worklist_router
from app.routers import reports as reports_router
from app.routers import invoices as invoices_router
from app.routers import dashboard as dashboard_router
from app.routers import emergency as emergency_router
from app.routers import password_reset as password_reset_router
from app.routers import consents as consents_router

app = FastAPI(title="Radiology Platform API", version="0.1.0")


@app.on_event("startup")
def init_tables():
    Base.metadata.create_all(bind=engine)


# -------------------------------------------------------------------
# CORS â€” explicit origins only (no wildcard with credentials).
# Update ALLOWED_ORIGINS if your Vercel URL changes.
# -------------------------------------------------------------------
ALLOWED_ORIGINS = [
    "https://radiology-platform-logo.vercel.app",
    "https://radiology-platform-loqq-mjiy71s3c-unknown-268f.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https://.*\.vercel\.app|http://localhost:5173|http://127\.0\.0\.1:5173",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------------------------------------------------------
# Global exception handler â€” ensures 500s still carry CORS headers
# so the browser doesn't mask the real backend error as a CORS error.
# -------------------------------------------------------------------
@app.exception_handler(Exception)
async def catch_all_exception(request: Request, exc: Exception):
    origin = request.headers.get("Origin")
    headers = {}
    if origin in ALLOWED_ORIGINS:
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "false"
    return JSONResponse(
        status_code=500,
        content={"detail": f"Server error: {str(exc)}"},
        headers=headers,
    )


BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/db-check")
def db_check():
    try:
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1")).scalar()
        return {"database": "ok", "result": result}
    except Exception as e:
        return {"database": "error", "message": str(e)}


# -------------------------------------------------------------------
# BILLING STATS ENDPOINT (MONTHLY BREAKDOWN, URGENT vs ROUTINE)
# -------------------------------------------------------------------
@app.get("/api/billing-stats")
def get_billing_stats(db: Session = Depends(get_db)):
    try:
        from collections import defaultdict
        from sqlalchemy import extract

        patient_rows = db.query(
            Patient.diagnostic_centre_id,
            Patient.priority,
            extract('year', Patient.created_at).label('year'),
            extract('month', Patient.created_at).label('month'),
        ).all()

        centre_month = defaultdict(lambda: {"urgent": 0, "routine": 0, "total": 0})
        for row in patient_rows:
            key = (f"{int(row.year)}-{int(row.month):02d}", row.diagnostic_centre_id)
            pr = (row.priority or "ROUTINE").upper()
            centre_month[key]["total"] += 1
            if pr in ("URGENT", "STAT"):
                centre_month[key]["urgent"] += 1
            else:
                centre_month[key]["routine"] += 1

        study_rows = db.query(
            Study.radiologist_id,
            Study.priority,
            extract('year', Study.created_at).label('year'),
            extract('month', Study.created_at).label('month'),
        ).all()

        doctor_month = defaultdict(lambda: {
            "urgent": 0, "routine": 0, "total_studies": 0, "patient_ids": set()
        })
        for row in study_rows:
            key = (f"{int(row.year)}-{int(row.month):02d}", row.radiologist_id)
            pr = (row.priority or "ROUTINE").upper()
            doctor_month[key]["total_studies"] += 1
            if pr in ("URGENT", "STAT"):
                doctor_month[key]["urgent"] += 1
            else:
                doctor_month[key]["routine"] += 1

        study_patient_rows = db.query(
            Study.radiologist_id,
            Study.patient_id,
            extract('year', Study.created_at).label('year'),
            extract('month', Study.created_at).label('month'),
        ).all()
        for row in study_patient_rows:
            key = (f"{int(row.year)}-{int(row.month):02d}", row.radiologist_id)
            doctor_month[key]["patient_ids"].add(row.patient_id)

        centre_names = {c.id: c.name for c in db.query(DiagnosticCentre).all()}
        doctor_names = {r.id: r.name for r in db.query(Radiologist).all()}

        all_months = sorted(
            {k[0] for k in centre_month.keys()} |
            {k[0] for k in doctor_month.keys()},
            reverse=True
        )

        months = []
        for m in all_months:
            centre_list = []
            for (ym, cid), stats in centre_month.items():
                if ym == m:
                    centre_list.append({
                        "centre_id": cid,
                        "name": centre_names.get(cid, f"#{cid}"),
                        "patient_count": stats["total"],
                        "urgent": stats["urgent"],
                        "routine": stats["routine"],
                    })

            doctor_list = []
            for (ym, did), stats in doctor_month.items():
                if ym == m and did is not None:
                    doctor_list.append({
                        "doctor_id": did,
                        "name": doctor_names.get(did, f"#{did}"),
                        "study_count": stats["total_studies"],
                        "patient_count": len(stats["patient_ids"]),
                        "urgent": stats["urgent"],
                        "routine": stats["routine"],
                    })

            centre_list.sort(key=lambda x: x["name"])
            doctor_list.sort(key=lambda x: x["name"])

            months.append({
                "month": m,
                "centres": centre_list,
                "doctors": doctor_list,
            })

        return {"months": months}
    except Exception as e:
        print(f"BILLING STATS ERROR: {e}")
        return {"error": str(e)}


@app.post("/api/patients/{patient_id}/dicom")
async def upload_dicom_file(
    patient_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    safe_filename = f"patient_{patient_id}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    is_dicom = file.filename.lower().endswith(".dcm") or file.filename.lower().endswith(".zip")
    file_type = "dicom" if is_dicom else "image"
    # Build a relative URL that the browser resolves against the API base
    file_url = f"/uploads/{safe_filename}"

    patient.file_url = file_url
    patient.file_type = file_type

    fake_uid = f"1.2.840.113619.2.55.3.{patient_id}{int(datetime.datetime.now().timestamp())}"

    existing_study = db.query(Study).filter(Study.patient_id == patient.id).first()
    if existing_study:
        existing_study.study_instance_uid = fake_uid
        if not existing_study.body_part and patient.body_part:
            existing_study.body_part = patient.body_part
    else:
        new_study = Study(
            patient_id=patient.id,
            accession_number=f"ACC-{patient.id}-{int(datetime.datetime.now().timestamp())}",
            modality="OT",
            body_part=patient.body_part,
            status="PENDING",
            workflow_status="PENDING",
            study_instance_uid=fake_uid
        )
        db.add(new_study)
    db.commit()

    return {
        "study_instance_uid": fake_uid,
        "file_url": file_url,
        "file_type": file_type
    }


# -------------------------------------------------------------------
# Routers â€” all include_router calls AFTER app is created
# -------------------------------------------------------------------
@app.post("/api/patients/{patient_id}/dicom-db")
async def upload_dicom_to_db(
    patient_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    data = await file.read()
    safe_filename = f"patient_{patient_id}_{file.filename}"
    is_dicom = file.filename.lower().endswith(".dcm") or file.filename.lower().endswith(".zip")
    file_type = "dicom" if is_dicom else "image"

    patient.file_url = f"/api/uploads/{safe_filename}"
    patient.file_type = file_type
    patient.file_data = data

    fake_uid = f"1.2.840.113619.2.55.3.{patient_id}{int(datetime.datetime.now().timestamp())}"
    existing_study = db.query(Study).filter(Study.patient_id == patient.id).first()
    if existing_study:
        existing_study.study_instance_uid = fake_uid
        if not existing_study.body_part and patient.body_part:
            existing_study.body_part = patient.body_part
    else:
        db.add(Study(
            patient_id=patient.id,
            accession_number=f"ACC-{patient.id}-{int(datetime.datetime.now().timestamp())}",
            modality="OT",
            body_part=patient.body_part,
            status="PENDING",
            workflow_status="PENDING",
            study_instance_uid=fake_uid
        ))
    db.commit()

    return {"study_instance_uid": fake_uid, "file_url": patient.file_url, "file_type": file_type}


@app.get("/api/uploads/{filename}")
def serve_upload_from_db(filename: str, db: Session = Depends(get_db)):
    from fastapi.responses import Response
    patient = db.query(Patient).filter(Patient.file_url == f"/api/uploads/{filename}").first()
    if not patient or not getattr(patient, "file_data", None):
        raise HTTPException(status_code=404, detail="File not found")
    media = "application/dicom" if filename.lower().endswith((".dcm", ".zip")) else "application/octet-stream"
    return Response(content=patient.file_data, media_type=media)

app.include_router(auth_router.router)
app.include_router(dc_router.router)
app.include_router(rad_router.router)
app.include_router(users_router.router)
app.include_router(patients_router.router)
app.include_router(studies_router.router)
app.include_router(dicom_router.router)
app.include_router(worklist_router.router)
app.include_router(reports_router.router)
app.include_router(invoices_router.router)
app.include_router(dashboard_router.router)
app.include_router(emergency_router.router)
app.include_router(password_reset_router.router)
app.include_router(consents_router.router)

frontend_dist = os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist")
if os.path.isdir(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path.startswith("uploads/") or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not Found")
        candidate = os.path.join(frontend_dist, full_path)
        if os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(frontend_dist, "index.html"))

