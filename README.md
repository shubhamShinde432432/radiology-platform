# Radiology Platform

A web-based Radiology Tele-Reporting / PACS Management Platform.

- **Frontend**: React + TypeScript + Vite
- **Backend**: FastAPI + SQLAlchemy 2 + PostgreSQL
- **PACS**: Orthanc
- **Viewer**: OHIF (served by Orthanc)

---

## Features

| Module | What it does |
|---|---|
| Authentication | JWT login, bcrypt passwords, role-based access |
| Diagnostic Centres | Admin creates centres; centres own patients and studies |
| Radiologists | Admin creates radiologist records |
| Users | Admin creates login accounts and links them to centres/radiologists |
| Patients | Created by centre or admin; centre ownership enforced on the server |
| Studies | Created with accession, modality, body part; role-scoped lists |
| DICOM Upload | Browser -> FastAPI -> Orthanc -> StudyInstanceUID -> PostgreSQL |
| OHIF Viewer | Opens the correct study from the StudyInstanceUID |
| Combined Form | "New Patient + Study" in a single click |
| Worklist | Role-scoped, filterable; assignment to radiologists |
| Reports | Draft -> Finalize -> Release; per-role print |
| Report Print | A4 letterhead preview ready for printing |
| Billing | Create, pay, cancel invoices; role-scoped; printable |
| Dashboards | Per-role overview cards and mini-lists |

---

## Prerequisites

Install once on the machine:

- Python 3.11 or newer (with `python` and `pip` on PATH)
- Node.js 20 or newer (with `node` and `npm` on PATH)
- PostgreSQL 17
- Orthanc with the OHIF plugin, listening on `http://127.0.0.1:8042`

---

## First-time setup

Run these once. Skip if you have already done it.

### 1. Backend virtual environment

```powershell
cd "D:\Radiology software\radiology-platform\backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

If activation is blocked:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

### 2. Configure .env

Copy `backend\.env.example` to `backend\.env` and edit the values:

```
DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@127.0.0.1:5432/radiology_platform
ORTHANC_URL=http://127.0.0.1:8042
OHIF_URL=http://127.0.0.1:8042/ohif/viewer
JWT_SECRET=change-me-to-a-long-random-string
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=480
```

### 3. PostgreSQL database

Create the database once:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h 127.0.0.1 -d postgres -c "CREATE DATABASE radiology_platform;"
```

Create the tables:

```powershell
cd "D:\Radiology software\radiology-platform\backend"
.\.venv\Scripts\Activate.ps1
python create_tables.py
```

Seed the first admin:

```powershell
python create_admin.py
```

This creates `admin` / `admin123`.

### 4. Frontend dependencies

```powershell
cd "D:\Radiology software\radiology-platform\frontend"
npm install
```

---

## Starting the platform

From any PowerShell window:

```powershell
cd "D:\Radiology software\radiology-platform"
powershell -ExecutionPolicy Bypass -File .\scripts\start-all.ps1
```

This will:

- Check Orthanc on port 8042
- Start the backend on `http://127.0.0.1:8010` in a new window
- Start the frontend on `http://localhost:5173` in a new window
- Verify both services and print the URLs

Open the app at:

```
http://localhost:5173/
```

## Stopping the platform

```powershell
cd "D:\Radiology software\radiology-platform"
powershell -ExecutionPolicy Bypass -File .\scripts\stop-all.ps1
```

---

## Default logins

| Username | Password | Role |
|---|---|---|
| admin | admin123 | ADMIN |
| centre1 | centre123 | DIAGNOSTIC_CENTRE |
| radiologist1 | radio123 | RADIOLOGIST |

**Change these before any real use.** See "Security" below.

---

## Folder map

```
radiology-platform/
  backend/
    app/
      main.py                 FastAPI entry point
      config.py               Settings loaded from .env
      database.py             SQLAlchemy engine + session
      models.py               All SQLAlchemy models
      security.py             bcrypt + JWT
      deps.py                 get_current_user, require_role, require_admin
      routers/
        auth.py
        diagnostic_centres.py
        radiologists.py
        users.py
        patients.py
        studies.py
        dicom.py
        worklist.py
        reports.py
        invoices.py
        dashboard.py
      services/
        orthanc.py            Orthanc REST client
    create_tables.py          One-time table creation
    create_admin.py           One-time admin seeding
    requirements.txt
    .env                      Secrets (never commit)
    .env.example              Template
  frontend/
    src/
      main.tsx
      App.tsx                 App shell, sidebar, routing
      api/                    One file per backend area
      components/             Sidebar, Topbar, modals
      pages/                  One file per screen
      types/index.ts          Shared TypeScript types
      utils/
        printReport.ts
        printInvoice.ts
    index.html
    package.json
  scripts/
    start-all.ps1             Start backend + frontend
    stop-all.ps1              Stop them
  docs/
    ARCHITECTURE.md
  README.md                   This file
```

---

## How the workflow fits together

```
Diagnostic Centre
      |  creates patient + study, uploads DICOM
      v
Study (PENDING)
      |  admin assigns a radiologist
      v
Study (ASSIGNED)
      |  radiologist opens viewer, writes report
      v
Report (DRAFT -> FINAL)
      |  admin releases
      v
Report (RELEASED)  +  Study (DELIVERED)
      |  diagnostic centre views + prints
      v
Done
```

---

## Security

The current implementation is **MVP-level**:

- Passwords are hashed with bcrypt (good).
- Authentication uses JWT tokens (good).
- Backend enforces role and ownership rules on every endpoint (good).
- **Tokens are stored in browser localStorage** (acceptable for a controlled environment, not for the public internet).
- No HTTPS, no rate limiting, no audit log persistence yet.

Before using with real patient data in a regulated environment, the following must be added:

- HTTPS everywhere
- Token storage in HTTP-only secure cookies
- Rate limiting and account lockout
- Full audit logging to a durable store
- Access logs and monitoring
- Backups and disaster recovery
- Formal security review

**Do not claim HIPAA / GDPR / ABDM compliance** until an audit has been completed.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Unable to reach the server on login | Backend not running | Run scripts\start-all.ps1 |
| WinError 10013 when starting backend | Port 8010 in use | Close the old backend window, or stop it with scripts\stop-all.ps1 |
| Orthanc not reachable | Orthanc service not running | Start Orthanc; make sure it listens on 8042 |
| OHIF shows blank or 404 | OHIF plugin missing | Install the OHIF plugin for Orthanc |
| psycopg build error on Windows | Old psycopg2 pinned | Use psycopg[binary] (already in requirements.txt) |
| Login works but dashboard empty | No studies/invoices yet | Create a study or invoice first |
| Frontend white screen | Build error or missing file | Check browser console and the npm run dev window |

---

## License

Internal project. Not for public distribution without review.

