import { apiRequest } from "./client";

export interface WorklistItem {
  study_id: number;
  accession_number: string;
  modality: string;
  body_part: string | null;
  priority: string;
  workflow_status: string;
  status: string;
  study_created_at: string;
  orthanc_study_id: string | null;
  study_instance_uid: string | null;

  patient_id: number;
  patient_mrn: string;
  patient_name: string;
  patient_age: number | null;
  patient_gender: string | null;

  diagnostic_centre_id: number | null;
  diagnostic_centre_name: string | null;

  radiologist_id: number | null;
  radiologist_name: string | null;
}

export interface WorklistFilters {
  search?: string;
  modality?: string;
  priority?: string;
  workflow_status?: string;
  radiologist_id?: number;
}

export async function listWorklist(
  filters: WorklistFilters = {}
): Promise<WorklistItem[]> {
  return apiRequest<WorklistItem[]>("/api/worklist", {
    query: {
      search: filters.search,
      modality: filters.modality,
      priority: filters.priority,
      workflow_status: filters.workflow_status,
      radiologist_id: filters.radiologist_id,
    },
  });
}
