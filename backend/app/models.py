"""
Radiology Platform - Database Models
Uses SQLAlchemy 2.0 declarative style.
"""

from datetime import datetime
from sqlalchemy import (
    LargeBinary,
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.database import Base

class DiagnosticCentre(Base):
    __tablename__ = "diagnostic_centres"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), unique=True, nullable=False)
    email = Column(String(150), nullable=True)
    phone = Column(String(30), nullable=True)
    address = Column(String(300), nullable=True)
    active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    users = relationship("User", back_populates="diagnostic_centre")
    patients = relationship("Patient", back_populates="diagnostic_centre")

class Radiologist(Base):
    __tablename__ = "radiologists"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    email = Column(String(150), nullable=True)
    phone = Column(String(30), nullable=True)
    registration_number = Column(String(60), nullable=True)
    signature_url = Column(String(255), nullable=True)
    active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    users = relationship("User", back_populates="radiologist")
    studies = relationship("Study", back_populates="radiologist")

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(30), nullable=False)
    full_name = Column(String(150), nullable=True)
    radiologist_id = Column(Integer, ForeignKey("radiologists.id"), nullable=True)
    diagnostic_centre_id = Column(Integer, ForeignKey("diagnostic_centres.id"), nullable=True)
    active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    radiologist = relationship("Radiologist", back_populates="users")
    diagnostic_centre = relationship("DiagnosticCentre", back_populates="users")
    reset_token = Column(String(100), nullable=True)
    reset_token_expires = Column(DateTime, nullable=True)

class Patient(Base):
    __tablename__ = "patients"
    id = Column(Integer, primary_key=True, index=True)
    diagnostic_centre_id = Column(Integer, ForeignKey("diagnostic_centres.id"), nullable=False, index=True)
    mrn = Column(String(50), nullable=True)
    name = Column(String(150), nullable=False)
    age = Column(Integer, nullable=True)
    gender = Column(String(20), nullable=True)
    phone = Column(String(30), nullable=True)
    referring_doctor = Column(String(150), nullable=True)
    history = Column(Text, nullable=True)
    file_url = Column(String(255), nullable=True)
    file_type = Column(String(20), nullable=True)
    file_data = Column(LargeBinary, nullable=True)
    status = Column(String(30), default="SENT", nullable=False)
    priority = Column(String(20), default="ROUTINE", nullable=False)
    body_part = Column(String(60), nullable=True)  # ADDED

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    diagnostic_centre = relationship("DiagnosticCentre", back_populates="patients")
    studies = relationship("Study", back_populates="patient")
    reports = relationship("Report", back_populates="patient")

class Study(Base):
    __tablename__ = "studies"
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    radiologist_id = Column(Integer, ForeignKey("radiologists.id"), nullable=True, index=True)
    accession_number = Column(String(60), unique=True, nullable=False, index=True)
    modality = Column(String(20), nullable=False)
    body_part = Column(String(60), nullable=True)
    priority = Column(String(20), default="ROUTINE", nullable=False)
    status = Column(String(30), default="PENDING", nullable=False)
    workflow_status = Column(String(30), default="PENDING", nullable=False)
    orthanc_study_id = Column(String(100), nullable=True)
    study_instance_uid = Column(String(150), nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    patient = relationship("Patient", back_populates="studies")
    radiologist = relationship("Radiologist", back_populates="studies")
    report = relationship("Report", back_populates="study", uselist=False, cascade="all, delete-orphan")
    invoices = relationship("Invoice", back_populates="study")

class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=True, index=True)
    study_id = Column(Integer, ForeignKey("studies.id"), nullable=True, unique=True, index=True)
    findings = Column(Text, nullable=True)
    impression = Column(Text, nullable=True)
    radiologist_name = Column(String(150), nullable=True)
    status = Column(String(30), default="DRAFT", nullable=False)
    finalized_at = Column(DateTime, nullable=True)
    released_at = Column(DateTime, nullable=True)
    released_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    study = relationship("Study", back_populates="report")
    patient = relationship("Patient", back_populates="reports")

class Invoice(Base):
    __tablename__ = "invoices"
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    study_id = Column(Integer, ForeignKey("studies.id"), nullable=True, index=True)
    invoice_number = Column(String(50), unique=True, nullable=False, index=True)
    service_name = Column(String(150), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False, default=0)
    status = Column(String(20), default="PENDING", nullable=False)
    payment_method = Column(String(30), nullable=True)
    paid_at = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    study = relationship("Study", back_populates="invoices")

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(80), nullable=False)
    entity_type = Column(String(50), nullable=True)
    entity_id = Column(Integer, nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class EmergencyMessage(Base):
    __tablename__ = "emergency_messages"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    created_by_role = Column(String(50), nullable=False)
    created_by_name = Column(String(150), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Consent(Base):
    __tablename__ = "consents"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    centre_name = Column(String(200), nullable=True)
    authorized_person = Column(String(150), nullable=True)
    designation = Column(String(100), nullable=True)
    mobile = Column(String(30), nullable=True)
    agreed_at = Column(DateTime, default=datetime.utcnow, nullable=False)


