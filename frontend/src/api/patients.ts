import { apiRequest, getToken, API_BASE_URL } from "./client";

export interface Patient {
  id: number;
  diagnostic_centre_id: number;
  mrn: string | null;
  name: string;
  age: number | null;
  gender: string | null;
  phone: string | null;
  referring_doctor: string | null;
  history?: string | null;
  created_at?: string;
  study_instance_uid?: string | null;
  file_url?: string | null;
  file_type?: string | null;
  status?: string;
  priority?: string;
  body_part?: string;
}

export interface PatientCreate {
  mrn?: string | null;
  name: string;
  age?: number | null;
  gender?: string | null;
  phone?: string | null;
  referring_doctor?: string | null;
  diagnostic_centre_id?: number | null;
  history?: string | null;
}

export interface PatientWithStudyCreate extends PatientCreate {
  accession_number?: string;
  body_part?: string | null;
  priority?: string | null;
  modality?: string | null;
}

export interface PatientWithStudyResponse {
  patient: Patient;
  study: {
    id: number;
    patient_id: number;
    accession_number?: string | null;
    study_instance_uid?: string | null;
    [key: string]: any;
  };
}

// ADDED CACHE BUSTER HERE
export async function listPatients(): Promise<Patient[]> {
  return apiRequest<Patient[]>(`/api/patients?t=${new Date().getTime()}`);
}

export async function createPatient(payload: PatientCreate): Promise<Patient> {
  return apiRequest<Patient>("/api/patients", {
    method: "POST",
    body: payload,
  });
}

export async function createPatientWithStudy(
  payload: PatientWithStudyCreate
): Promise<PatientWithStudyResponse> {
  return apiRequest<PatientWithStudyResponse>("/api/patients", {
    method: "POST",
    body: payload,
  });
}

export async function uploadDicom(patientId: number, file: File): Promise<{ study_instance_uid: string; file_url: string; file_type: string }> {
  const formData = new FormData();
  formData.append("file", file);

  const token = getToken();
  const response = await fetch(`${API_BASE_URL}/api/patients/${patientId}/dicom-db-db`, {
    method: "POST",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Failed to upload file");
  }

  return response.json();
}

