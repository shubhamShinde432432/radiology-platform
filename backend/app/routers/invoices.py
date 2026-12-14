"""
Radiology Platform - Invoices Router

Endpoints:
    GET    /api/invoices
    POST   /api/invoices
    GET    /api/invoices/{invoice_id}
    PATCH  /api/invoices/{invoice_id}/pay
    PATCH  /api/invoices/{invoice_id}/cancel

Role rules:
    ADMIN              -> full access (create, pay, cancel, list all)
    DIAGNOSTIC_CENTRE  -> read-only, only their own centre invoices
    RADIOLOGIST        -> not allowed
"""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_admin, require_role
from app.models import Invoice, Patient, Study, User


router = APIRouter(prefix="/api/invoices", tags=["invoices"])


ALLOWED_PAYMENT_METHODS = {
    "CASH",
    "UPI",
    "CARD",
    "BANK_TRANSFER",
    "ONLINE",
    "INSURANCE",
    "OTHER",
}


class InvoiceCreate(BaseModel):
    patient_id: int
    study_id: int | None = None
    service_name: str = Field(..., min_length=2, max_length=150)
    amount: float = Field(..., gt=0)
    notes: str | None = None


class InvoicePay(BaseModel):
    payment_method: str = Field(..., min_length=2, max_length=30)
    notes: str | None = None


class InvoiceResponse(BaseModel):
    id: int
    patient_id: int
    study_id: int | None = None
    invoice_number: str
    service_name: str
    amount: float
    status: str
    payment_method: str | None = None
    paid_at: datetime | None = None
    notes: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


def _is_admin(u: User) -> bool:
    return u.role.upper() == "ADMIN"


def _is_centre(u: User) -> bool:
    return u.role.upper() == "DIAGNOSTIC_CENTRE"


def _generate_invoice_number(db: Session) -> str:
    today = datetime.utcnow().strftime("%Y%m%d")
    prefix = f"INV-{today}-"
    count = (
        db.query(func.count(Invoice.id))
        .filter(Invoice.invoice_number.like(f"{prefix}%"))
        .scalar()
        or 0
    )
    return f"{prefix}{count + 1:04d}"


def _assert_centre_can_view(user: User, db: Session, invoice: Invoice) -> None:
    if _is_admin(user):
        return
    if not _is_centre(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this invoice.",
        )
    if not user.diagnostic_centre_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is not linked to a diagnostic centre.",
        )
    patient = (
        db.query(Patient)
        .filter(Patient.id == invoice.patient_id)
        .first()
    )
    if (
        patient is None
        or patient.diagnostic_centre_id != user.diagnostic_centre_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this invoice.",
        )


@router.get("", response_model=list[InvoiceResponse])
def list_invoices(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("ADMIN", "DIAGNOSTIC_CENTRE")),
):
    q = db.query(Invoice)
    if _is_admin(user):
        return q.order_by(Invoice.id.desc()).all()
    if _is_centre(user):
        if not user.diagnostic_centre_id:
            return []
        return (
            q.join(Patient, Invoice.patient_id == Patient.id)
            .filter(Patient.diagnostic_centre_id == user.diagnostic_centre_id)
            .order_by(Invoice.id.desc())
            .all()
        )
    return []


@router.post(
    "",
    response_model=InvoiceResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_invoice(
    payload: InvoiceCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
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
    if payload.study_id is not None:
        study = (
            db.query(Study)
            .filter(Study.id == payload.study_id)
            .first()
        )
        if study is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Study not found.",
            )
        if study.patient_id != patient.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The selected study does not belong to the selected patient.",
            )
    invoice = Invoice(
        patient_id=patient.id,
        study_id=payload.study_id,
        invoice_number=_generate_invoice_number(db),
        service_name=payload.service_name.strip(),
        amount=payload.amount,
        status="PENDING",
        notes=payload.notes,
    )
    db.add(invoice)
    db.commit()
    db.refresh(invoice)
    return invoice


@router.get("/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if invoice is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found.",
        )
    _assert_centre_can_view(user, db, invoice)
    return invoice


@router.patch("/{invoice_id}/pay", response_model=InvoiceResponse)
def pay_invoice(
    invoice_id: int,
    payload: InvoicePay,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if invoice is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found.",
        )
    if invoice.status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only pending invoices can be marked as paid.",
        )
    method = payload.payment_method.strip().upper()
    if method not in ALLOWED_PAYMENT_METHODS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"payment_method must be one of {sorted(ALLOWED_PAYMENT_METHODS)}.",
        )
    invoice.status = "PAID"
    invoice.payment_method = method
    invoice.paid_at = datetime.utcnow()
    if payload.notes is not None:
        invoice.notes = payload.notes
    db.commit()
    db.refresh(invoice)
    return invoice


@router.patch("/{invoice_id}/cancel", response_model=InvoiceResponse)
def cancel_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if invoice is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found.",
        )
    if invoice.status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only pending invoices can be cancelled.",
        )
    invoice.status = "CANCELLED"
    db.commit()
    db.refresh(invoice)
    return invoice

