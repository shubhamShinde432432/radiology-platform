import { apiRequest } from "./client";

export type StudyPriority = "ROUTINE" | "URGENT" | "STAT";

export interface Study {
  id: number;
  patient_id: number;
  radiologist_id: number | null;
  accession_number: string;
  modality: string;
  body_part: string | null;
  priority: string;
  status: string;
  workflow_status: string;
  orthanc_study_id: string | null;
  study_instance_uid: string | null;
  created_at?: string;
}

export interface StudyCreate {
  patient_id: number;
  accession_number: string;
  modality: string;
  body_part?: string | null;
  priority?: StudyPriority;
}

export async function listStudies(): Promise<Study[]> {
  return apiRequest<Study[]>("/api/studies");
}

export async function getStudy(id: number): Promise<Study> {
  return apiRequest<Study>(`/api/studies/${id}`);
}

export async function createStudy(payload: StudyCreate): Promise<Study> {
  return apiRequest<Study>("/api/studies", {
    method: "POST",
    body: payload,
  });
}

export async function assignRadiologist(
  studyId: number,
  radiologistId: number
): Promise<Study> {
  return apiRequest<Study>(`/api/studies/${studyId}/assign`, {
    method: "PATCH",
    body: { radiologist_id: radiologistId },
  });
}