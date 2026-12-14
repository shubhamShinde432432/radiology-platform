"""
Radiology Platform - Orthanc PACS client.

Thin wrapper around the Orthanc REST API.

Orthanc is expected at the URL configured in app.config.settings.ORTHANC_URL
(usually http://127.0.0.1:8042).

This module does not raise on every Orthanc error; instead it raises
OrthancError with a clear message that callers can convert to HTTP errors.
"""

import requests

from app.config import settings


class OrthancError(Exception):
    """Raised when Orthanc returns a non-2xx response or is unreachable."""

    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _base() -> str:
    return settings.ORTHANC_URL.rstrip("/")


def system_info() -> dict:
    """GET /system"""
    try:
        r = requests.get(f"{_base()}/system", timeout=10)
    except requests.RequestException as e:
        raise OrthancError(f"Cannot reach Orthanc: {e}") from e
    if r.status_code != 200:
        raise OrthancError(
            f"Orthanc /system returned {r.status_code}: {r.text[:200]}",
            status_code=r.status_code,
        )
    return r.json()


def upload_dicom(dicom_bytes: bytes) -> dict:
    """
    Upload a DICOM file (raw bytes) to Orthanc.

    Returns the JSON response from Orthanc, which typically looks like:
        {"ID": "<orthanc_instance_id>",
         "ParentPatient": "<...>",
         "ParentSeries": "<...>",
         "ParentStudy": "<orthanc_study_id>",
         "Status": "Success"}
    """
    try:
        r = requests.post(
            f"{_base()}/instances",
            data=dicom_bytes,
            headers={"Content-Type": "application/dicom"},
            timeout=60,
        )
    except requests.RequestException as e:
        raise OrthancError(f"Cannot reach Orthanc: {e}") from e

    if r.status_code not in (200, 201):
        raise OrthancError(
            f"Orthanc rejected DICOM upload: {r.status_code} {r.text[:300]}",
            status_code=r.status_code,
        )

    try:
        return r.json()
    except ValueError as e:
        raise OrthancError("Orthanc returned non-JSON response.") from e


def get_study(orthanc_study_id: str) -> dict:
    """GET /studies/{id}"""
    try:
        r = requests.get(f"{_base()}/studies/{orthanc_study_id}", timeout=10)
    except requests.RequestException as e:
        raise OrthancError(f"Cannot reach Orthanc: {e}") from e
    if r.status_code != 200:
        raise OrthancError(
            f"Orthanc /studies/{orthanc_study_id} returned {r.status_code}",
            status_code=r.status_code,
        )
    return r.json()


def get_study_main_dicom_tags(orthanc_study_id: str) -> dict:
    """GET /studies/{id}/shared-tags"""
    try:
        r = requests.get(
            f"{_base()}/studies/{orthanc_study_id}/shared-tags",
            timeout=10,
        )
    except requests.RequestException as e:
        raise OrthancError(f"Cannot reach Orthanc: {e}") from e
    if r.status_code != 200:
        raise OrthancError(
            f"Orthanc /studies/{orthanc_study_id}/shared-tags returned {r.status_code}",
            status_code=r.status_code,
        )
    return r.json()
