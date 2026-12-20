import { apiRequest } from "./client";

export type ReportStatus = "DRAFT" | "FINAL" | "RELEASED";

export interface Report {
  id: number;
  study_id: number;
  findings: string | null;
  impression: string | null;
  radiologist_name: string | null;
  status: ReportStatus | string;
  finalized_at: string | null;
  released_at: string | null;
  released_by: number | null;

  // Context fields (populated by /api/reports/by-study/{id})
  accession_number?: string | null;
  modality?: string | null;
  body_part?: string | null;

  patient_name?: string | null;
  patient_mrn?: string | null;
  patient_age?: number | null;
  patient_gender?: string | null;
  patient_referring_doctor?: string | null;
  patient_phone?: string | null;
  patient_history?: string | null;

  diagnostic_centre_name?: string | null;
  diagnostic_centre_address?: string | null;
  diagnostic_centre_phone?: string | null;
}

export interface ReportCreate {
  study_id: number;
  findings?: string | null;
  impression?: string | null;
}

export interface ReportUpdate {
  findings?: string | null;
  impression?: string | null;
  patient_name?: string | null;
  patient_mrn?: string | null;
  patient_age?: number | null;
  patient_gender?: string | null;
  patient_referring_doctor?: string | null;
  patient_phone?: string | null;
  patient_history?: string | null;
  body_part?: string | null;
}

export async function listReports(): Promise<Report[]> {
  return apiRequest<Report[]>("/api/reports");
}

export async function getReportByStudy(studyId: number): Promise<Report | null> {
  return apiRequest<Report | null>(`/api/reports/by-study/${studyId}`);
}

export async function createReport(payload: ReportCreate): Promise<Report> {
  return apiRequest<Report>("/api/reports", {
    method: "POST",
    body: payload,
  });
}

export async function updateReport(
  reportId: number,
  payload: ReportUpdate
): Promise<Report> {
  return apiRequest<Report>(`/api/reports/${reportId}`, {
    method: "PATCH",
    body: payload,
  });
}

export async function finalizeReport(reportId: number): Promise<Report> {
  return apiRequest<Report>(`/api/reports/${reportId}/finalize`, {
    method: "POST",
  });
}

export async function releaseReport(reportId: number): Promise<Report> {
  return apiRequest<Report>(`/api/reports/${reportId}/release`, {
    method: "POST",
  });
}