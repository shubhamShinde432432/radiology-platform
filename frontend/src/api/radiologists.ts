import { apiRequest } from "./client";

export interface Radiologist {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  registration_number: string | null;
  active: boolean;
  signature_url?: string | null;
}

export interface RadiologistCreate {
  name: string;
  email?: string | null;
  phone?: string | null;
  registration_number?: string | null;
  active?: boolean;
  
}

export interface RadiologistWithUserCreate extends RadiologistCreate {
  username: string;
  password: string;
}

export interface RadiologistWithUserResult {
  radiologist: Radiologist;
  user_id: number;
  username: string;
}

export async function listRadiologists(): Promise<Radiologist[]> {
  return apiRequest<Radiologist[]>("/api/radiologists");
}

export async function createRadiologist(
  payload: RadiologistCreate
): Promise<Radiologist> {
  return apiRequest<Radiologist>("/api/radiologists", {
    method: "POST",
    body: payload,
  });
}

export async function createRadiologistWithUser(
  payload: RadiologistWithUserCreate
): Promise<RadiologistWithUserResult> {
  return apiRequest<RadiologistWithUserResult>("/api/radiologists/with-user", {
    method: "POST",
    body: payload,
  });
}