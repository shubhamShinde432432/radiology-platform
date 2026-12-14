import { apiRequest } from "./client";

export interface DiagnosticCentre {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  active: boolean;
}

export interface DiagnosticCentreCreate {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  active?: boolean;
}

export async function listCentres(): Promise<DiagnosticCentre[]> {
  return apiRequest<DiagnosticCentre[]>("/api/diagnostic-centres");
}

export async function createCentre(
  payload: DiagnosticCentreCreate
): Promise<DiagnosticCentre> {
  return apiRequest<DiagnosticCentre>("/api/diagnostic-centres", {
    method: "POST",
    body: payload,
  });
}
