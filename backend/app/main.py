"""
Radiology Platform - Backend Entry Point
"""
from app.database import engine, get_db, Base
import os
import shutil
import datetime
from fastapi import FastAPI, UploadFile, File, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import engine, get_db
from app.models import Patient, User, Study, DiagnosticCentre, Radiologist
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
from app.routers import emergency as emergency_router

app = FastAPI(title="Radiology Platform API", version="0.1.0")
Base.metadata.create_all(bind=engine)


@app.exception_handler(Exception)
async def catch_all_exception(request: Request, exc: Exception):
    origin = request.headers.get("Origin")
    headers = {}
    if origin:
        headers["Access-Control-Allow-Origin"] = origin
    return JSONResponse(
        status_code=500,
        content={"detail": f"Server error: {str(exc)}"},
        headers=headers
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


# -------------------------------------------------------------------
# ROOT + HEALTH
# -------------------------------------------------------------------
@app.get("/")
def root():
    return {
        "message": "Radiology Platform API is running",
        "docs": "/docs",
        "health": "/api/health"
    }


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
# BILLING STATS ENDPOINT (MONTHLY RESET, STAT REMOVED)
# -------------------------------------------------------------------
@app.get("/api/billing-stats")
def get_billing_stats(db: Session = Depends(get_db)):
    try:
        now = datetime.datetime.utcnow()
        month_start = datetime.datetime(now.year, now.month, 1)

        centres = db.query(DiagnosticCentre).all()
        centre_stats = []
        for c in centres:
            count = db.query(Patient).filter(
                Patient.diagnostic_centre_id == c.id,
                Patient.created_at >= month_start
            ).count()
            centre_stats.append({"name": c.name, "patient_count": count})

        radiologists = db.query(Radiologist).all()
        doctor_stats = []
        for r in radiologists:
            study_count = db.query(Study).filter(
                Study.radiologist_id == r.id,
                Study.created_at >= month_start
            ).count()
            patient_count = db.query(Study.patient_id).filter(
                Study.radiologist_id == r.id,
                Study.created_at >= month_start
            ).distinct().count()
            doctor_stats.append({
                "name": r.name,
                "study_count": study_count,
                "patient_count": patient_count
            })

        urgent_count = db.query(Study).filter(
            Study.priority == "URGENT",
            Study.created_at >= month_start
        ).count()
        routine_count = db.query(Study).filter(
            Study.priority == "ROUTINE",
            Study.created_at >= month_start
        ).count()

        return {
            "centres": centre_stats,
            "doctors": doctor_stats,
            "priority": {
                "urgent": urgent_count,
                "routine": routine_count
            }
        }
    except Exception as e:
        print(f"BILLING STATS ERROR: {e}")
        return {"error": str(e)}


# -------------------------------------------------------------------
# DICOM UPLOAD (fixed deployed URL)
# -------------------------------------------------------------------
@app.post("/api/patients/{patient_id}/dicom")
async def upload_dicom_file(
    request: Request,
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

    # Build absolute URL from incoming request origin instead of hardcoded localhost
    base_url = str(request.base_url).rstrip("/")
    file_url = f"{base_url}/uploads/{safe_filename}"

    patient.file_url = file_url
    patient.file_type = file_type

    fake_uid = f"1.2.840.113619.2.55.3.{patient_id}{int(datetime.datetime.now().timestamp())}"

    existing_study = db.query(Study).filter(Study.patient_id == patient.id).first()
    if existing_study:
        existing_study.study_instance_uid = fake_uid
    else:
        new_study = Study(
            patient_id=patient.id,
            accession_number=f"ACC-{patient.id}-{int(datetime.datetime.now().timestamp())}",
            modality="OT",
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
# ROUTERS
# -------------------------------------------------------------------
app.include_router(auth_router.router)
app.include_router(dc_router.router)
app.include_router(rad_router.router)
app.include_router(users_router.router)
app.include_router(patients_router.router)
app.include_router(studies_router.router)
app.include_router(dicom_router.router)
app.include_router(worklist_router.router)
app.include_router(reports_router.router)
app.include_router(emergency_router.router)

# NOTE: invoices + dashboard routers intentionally not mounted (removed per Diagnostic Centre update)

# -------------------------------------------------------------------
# FRONTEND SPA SERVING (safe path check)
# -------------------------------------------------------------------
frontend_dist = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend", "dist"))
if os.path.isdir(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        candidate = os.path.join(frontend_dist, full_path)
        if os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(frontend_dist, "index.html"))
@app.post("/api/seed-admin")
def seed_admin():
    from app.database import SessionLocal
    from app.models import User
    from app.security import get_password_hash  # adjust if your hash function is named differently

    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.username == "Sachin@2008").first()
        if existing:
            return {"message": "Admin already exists"}
        user = User(
            username="Sachin@2008",
            password_hash=get_password_hash("Sachin@2008"),
            role="ADMIN",
            full_name="Sachin Admin",
            active=True
        )
        db.add(user)
        db.commit()
        return {"message": "Admin created successfully"}
    finally:
        db.close()    