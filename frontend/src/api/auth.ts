/**
 * Radiology Platform - Auth API
 */

import { apiRequest, setToken, setStoredUser } from "./client";

export type UserRole = "ADMIN" | "DIAGNOSTIC_CENTRE" | "RADIOLOGIST" | string;

export interface AuthUser {
  id: number;
  username: string;
  role: UserRole;
  full_name: string | null;
  radiologist_id: number | null;
  diagnostic_centre_id: number | null;
  active: boolean;
}

interface LoginResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export async function login(
  username: string,
  password: string
): Promise<AuthUser> {
  const res = await apiRequest<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: { username, password },
    auth: false,
  });

  setToken(res.access_token);
  setStoredUser(res.user);
  return res.user;
}

export async function fetchMe(): Promise<AuthUser> {
  return apiRequest<AuthUser>("/api/auth/me", { method: "GET" });
}