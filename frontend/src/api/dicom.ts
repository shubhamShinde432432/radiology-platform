import { API_BASE_URL, getToken } from "./client";

export interface DicomUploadResult {
  message: string;
  study_id: number;
  orthanc_study_id: string;
  study_instance_uid: string;
  viewer_url: string;
}

export interface DicomUploadParams {
  studyId: number;
  accessionNumber: string;
  modality: string;
  bodyPart?: string | null;
  file: File;
}

/**
 * Uploads a DICOM file to /api/dicom/upload.
 *
 * The backend expects:
 *   - query params: study_id, accession_number, modality, body_part
 *   - multipart body: file
 *
 * The Authorization header is attached manually because this call cannot
 * use the standard apiRequest() helper (that one sends JSON).
 */
export async function uploadDicom(
  params: DicomUploadParams
): Promise<DicomUploadResult> {
  const {
    studyId,
    accessionNumber,
    modality,
    bodyPart,
    file,
  } = params;

  const qs = new URLSearchParams();
  qs.set("study_id", String(studyId));
  qs.set("accession_number", accessionNumber);
  qs.set("modality", modality);
  if (bodyPart) qs.set("body_part", bodyPart);

  const url = `${API_BASE_URL}/api/dicom/upload?${qs.toString()}`;

  const form = new FormData();
  form.append("file", file);

  const headers: Record<string, string> = { Accept: "application/json" };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: form,
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const detail =
      (data as any)?.detail ||
      (typeof data === "string" ? data : response.statusText);
    throw new Error(String(detail || `HTTP ${response.status}`));
  }

  return data as DicomUploadResult;
}

/**
 * Builds the OHIF viewer URL for a given StudyInstanceUID.
 */
export function buildViewerUrl(studyInstanceUid: string): string {
  const base = "http://127.0.0.1:8042/ohif/viewer";
  return `${base}?StudyInstanceUIDs=${encodeURIComponent(studyInstanceUid)}`;
}
