import { apiRequest } from "./client";

export type UserRole = "ADMIN" | "DIAGNOSTIC_CENTRE" | "RADIOLOGIST";

export interface AppUser {
  id: number;
  username: string;
  role: UserRole;
  full_name: string | null;
  radiologist_id: number | null;
  diagnostic_centre_id: number | null;
  active: boolean;
}

export interface UserCreate {
  username: string;
  password: string;
  role: UserRole;
  full_name?: string | null;
  radiologist_id?: number | null;
  diagnostic_centre_id?: number | null;
  active?: boolean;
}

export async function listUsers(): Promise<AppUser[]> {
  return apiRequest<AppUser[]>("/api/users");
}

export async function createUser(payload: UserCreate): Promise<AppUser> {
  return apiRequest<AppUser>("/api/users", {
    method: "POST",
    body: payload,
  });
}

export async function setUserActive(
  id: number,
  active: boolean
): Promise<AppUser> {
  return apiRequest<AppUser>(`/api/users/${id}/active`, {
    method: "PATCH",
    body: { active },
  });
}
