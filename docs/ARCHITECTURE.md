# Architecture

Quick reference for how the Radiology Platform is structured.

---

## High-level layering

```
Browser (React + TypeScript)
   |
   |  HTTPS/HTTP JSON
   v
FastAPI application  (backend/app/main.py)
   |
   |  SQLAlchemy 2 ORM
   v
PostgreSQL  (radiology_platform)

FastAPI also calls:
   Orthanc REST  (http://127.0.0.1:8042)
      - stores DICOM studies
      - serves the OHIF viewer
```

---

## Backend layout

```
backend/
  app/
    main.py         FastAPI app, CORS, router registration
    config.py       Settings loaded from .env (DATABASE_URL, ORTHANC_URL, JWT_*)
    database.py     SQLAlchemy engine, SessionLocal, Base, get_db
    models.py       All ORM models
    security.py     hash_password, verify_password, JWT create/decode
    deps.py         get_current_user, require_role, require_admin
    routers/
      auth.py               login / me
      diagnostic_centres.py admin-managed centres
      radiologists.py       admin-managed radiologists
      users.py              admin-managed login accounts
      patients.py           patients + combined patient+study
      studies.py            studies CRUD + assign
      dicom.py              DICOM upload -> Orthanc
      worklist.py           role-scoped worklist
      reports.py            draft / finalize / release
      invoices.py           billing
      dashboard.py          role-scoped counts + recents
    services/
      orthanc.py            Orthanc REST client
  create_tables.py          Base.metadata.create_all
  create_admin.py           Seeds the first admin user
```

---

## Data model

```
DiagnosticCentre
    |  1:N
    +--> User         (role = DIAGNOSTIC_CENTRE)
    +--> Patient
            |  1:N
            +--> Study
                    |  1:1
                    +--> Report
                    |  N:1
                    +--> Radiologist
                    |  N:1
                    +--> Invoice (optional link)

Radiologist
    |  1:N
    +--> User         (role = RADIOLOGIST)
    +--> Study

User (role = ADMIN) has no centre/radiologist link.
AuditLog references a User but is optional.
```

### Model summary

| Model | Key fields | Notes |
|---|---|---|
| User | username, password_hash, role, radiologist_id, diagnostic_centre_id, active | role in {ADMIN, DIAGNOSTIC_CENTRE, RADIOLOGIST} |
| DiagnosticCentre | name (unique), email, phone, address, active | |
| Radiologist | name, email, phone, registration_number, active | |
| Patient | diagnostic_centre_id, mrn, name, age, gender, phone, referring_doctor | |
| Study | patient_id, radiologist_id, accession_number (unique), modality, body_part, priority, status, workflow_status, orthanc_study_id, study_instance_uid | workflow_status drives the visible lifecycle |
| Report | study_id (unique), findings, impression, radiologist_name, status, finalized_at, released_at, released_by | one report per study |
| Invoice | patient_id, study_id (nullable), invoice_number (unique), service_name, amount, status, payment_method, paid_at, notes | |
| AuditLog | user_id, action, entity_type, entity_id, details | Reserved for future use |

---

## Workflow statuses

### Study.workflow_status

| Value | Meaning |
|---|---|
| PENDING | Study created, no radiologist yet |
| ASSIGNED | Admin assigned a radiologist |
| REPORTING | Radiologist saved a draft report |
| FINAL | Radiologist finalized the report |
| DELIVERED | Admin released the report to the diagnostic centre |

### Report.status

| Value | Meaning |
|---|---|
| DRAFT | Editable by the owning radiologist |
| FINAL | Locked; admin can release |
| RELEASED | Visible to the diagnostic centre |

### Invoice.status

| Value | Meaning |
|---|---|
| PENDING | Created, awaiting payment |
| PAID | Marked paid with a payment method |
| CANCELLED | Voided before payment |

---

## Role rules per endpoint

Legend: A = ADMIN, C = DIAGNOSTIC_CENTRE, R = RADIOLOGIST, - = no access

| Endpoint | A | C | R | Notes |
|---|---|---|---|---|
| POST /api/auth/login | yes | yes | yes | Public |
| GET /api/auth/me | yes | yes | yes | Any authenticated user |
| GET /api/diagnostic-centres | yes | - | - | Admin only |
| POST /api/diagnostic-centres | yes | - | - | Admin only |
| GET /api/radiologists | yes | - | - | Admin only |
| POST /api/radiologists | yes | - | - | Admin only |
| GET /api/users | yes | - | - | Admin only |
| POST /api/users | yes | - | - | Admin only |
| PATCH /api/users/{id}/active | yes | - | - | Admin only |
| GET /api/patients | yes | own | - | Centre sees own centre only |
| POST /api/patients | yes | own | - | Centre ownership derived from JWT |
| POST /api/patients/with-study | yes | own | - | Combined form |
| GET /api/studies | yes | own | own assigned | Role-scoped |
| POST /api/studies | yes | own | - | |
| PATCH /api/studies/{id}/assign | yes | - | - | Admin only |
| POST /api/dicom/upload | yes | own | - | Orthanc upload |
| GET /api/worklist | yes | own | own assigned | Role-scoped + filters |
| GET /api/reports | yes | released only | own assigned | Role-scoped |
| GET /api/reports/by-study/{id} | yes | released only | own assigned | Role-scoped |
| POST /api/reports | - | - | yes | Radiologist only |
| PATCH /api/reports/{id} | - | - | yes | Radiologist only |
| POST /api/reports/{id}/finalize | - | - | yes | Radiologist only |
| POST /api/reports/{id}/release | yes | - | - | Admin only |
| GET /api/invoices | yes | own | - | |
| POST /api/invoices | yes | - | - | Admin only |
| PATCH /api/invoices/{id}/pay | yes | - | - | Admin only |
| PATCH /api/invoices/{id}/cancel | yes | - | - | Admin only |
| GET /api/dashboard | yes | own | own | Role-scoped |

---

## Frontend layout

```
frontend/
  src/
    main.tsx                 React entry point
    App.tsx                  Login state, sidebar + topbar, page switching
    index.css                Global CSS (medical theme)
    api/
      client.ts              fetch wrapper, JWT storage, apiRequest, ApiError
      auth.ts                login, fetchMe
      centres.ts             diagnostic centres API
      radiologists.ts        radiologists API
      users.ts               users API
      patients.ts            patients API + combined endpoint
      studies.ts             studies API
      dicom.ts               DICOM upload + buildViewerUrl
      worklist.ts            worklist API
      reports.ts             reports API
      invoices.ts            invoices API
      dashboard.ts           dashboard API
    components/
      Sidebar.tsx            Role-filtered navigation
      Topbar.tsx             Page title + logout
      DicomUploadModal.tsx   Upload DICOM to a study
      PatientWithStudyModal.tsx  Combined form
      ReportModal.tsx        Draft / finalize / release / print
    pages/
      LoginPage.tsx
      DashboardPage.tsx
      PatientsPage.tsx
      StudiesPage.tsx
      WorklistPage.tsx
      ReportsPage.tsx
      RadiologistsPage.tsx
      DiagnosticCentresPage.tsx
      UsersPage.tsx
      BillingPage.tsx
    types/
      index.ts               PageKey type
    utils/
      printReport.ts         A4 report print window
      printInvoice.ts        A4 invoice print window
```

---

## Authentication flow

1. Login page POSTs `{username, password}` to `/api/auth/login`.
2. Backend verifies bcrypt hash and returns a JWT.
3. Frontend stores the token in `localStorage` under `radiology_token` and the user object under `radiology_user`.
4. Every subsequent API call adds `Authorization: Bearer <token>` via `apiRequest()`.
5. Backend `get_current_user` decodes the JWT, loads the user, and returns it. On failure, HTTP 401. A 401 clears the token in the frontend and forces a re-login.

The token payload contains `sub` (user id), `username`, `role`, and `exp`.

---

## DICOM flow

```
Frontend UploadModal
   |  file (multipart) + query params (study_id, accession_number, modality, body_part)
   v
FastAPI /api/dicom/upload
   |  1. Load study; verify patient ownership
   |  2. Verify accession & modality match the study
   |  3. POST file bytes to Orthanc /instances
   |  4. Read Orthanc response: ParentStudy (Study ID)
   |  5. GET Orthanc /studies/{id} for MainDicomTags.StudyInstanceUID
   |  6. Save orthanc_study_id + study_instance_uid on the Study row
   v
Frontend receives viewer_url = OHIF_URL + "?StudyInstanceUIDs=" + uid
```

The OHIF viewer runs inside Orthanc at `/ohif/viewer`. No additional infrastructure is needed.

---

## Print flows

Both print helpers work the same way:

1. Build a self-contained HTML document with embedded CSS.
2. Open a new browser window with `window.open("", "_blank")` (no `noopener`, so we can write into it).
3. `document.write(html)`, then `document.close()`.
4. Trigger `w.print()` after a short delay so layout settles.

The printed pages do not depend on the app CSS, so future design changes do not break them.

---

## Known limitations

- JWT is stored in `localStorage`. For production, prefer HTTP-only secure cookies or a robust token store.
- No HTTPS by default. Add TLS before exposing the app on a network.
- No audit log persistence yet, although the `AuditLog` table exists.
- No rate limiting, no account lockout, no login attempt throttling.
- No pagination on lists. For large datasets, add `limit`/`offset`.
- Single-node deployment. No horizontal scaling, no background workers.
- `create_tables.py` uses SQLAlchemy create_all, which is fine for a fresh database but not for evolving schema. Introduce Alembic for migrations when the schema starts changing.

---

## Directory conventions

- One router file per feature area under `backend/app/routers/`.
- One API wrapper file per feature area under `frontend/src/api/`.
- One page file per screen under `frontend/src/pages/`.
- Shared UI components under `frontend/src/components/`.
- Pure utilities (print, formatting) under `frontend/src/utils/`.
- Never duplicate endpoints, models, or API wrappers.

