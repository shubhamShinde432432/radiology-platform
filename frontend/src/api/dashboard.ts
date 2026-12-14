import { apiRequest } from "./client";

export interface DashboardStudy {
  study_id: number;
  accession_number: string;
  modality: string;
  body_part: string | null;
  workflow_status: string;
  patient_id: number | null;
  patient_name: string | null;
  patient_mrn: string | null;
  radiologist_name: string | null;
}

export interface DashboardReport {
  report_id: number;
  study_id: number;
  accession_number: string;
  patient_name: string | null;
  status: string;
  radiologist_name: string | null;
}

export interface DashboardResponse {
  role: string;
  cards: Record<string, number>;
  recent_studies: DashboardStudy[];
  recent_reports: DashboardReport[];
}

export async function getDashboard(): Promise<DashboardResponse> {
  return apiRequest<DashboardResponse>("/api/dashboard");
}

