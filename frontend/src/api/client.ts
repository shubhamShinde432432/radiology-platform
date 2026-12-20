/**
 * Radiology Platform - Frontend API Client
 *
 * Wraps fetch() so that:
 *   - The backend base URL is centralised
 *   - JWT is attached automatically when present
 *   - Response errors are turned into useful objects
 */

// Changed from 8010 to 8000 to match your running Uvicorn backend
export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export const TOKEN_STORAGE_KEY = "radiology_token";
export const USER_STORAGE_KEY = "radiology_user";


export function getToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearAuth(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

export function getStoredUser(): unknown | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setStoredUser(user: unknown): void {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}


export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}


type ApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  auth?: boolean;
};


export async function apiRequest<T = unknown>(
  path: string,
  options: ApiOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    query,
    auth = true,
  } = options;

  const url = new URL(API_BASE_URL + path);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(url.toString(), {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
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
    let errorDetail = (data as any)?.detail || response.statusText || `HTTP ${response.status}`;
    
    // Safely parse FastAPI validation errors so they don't show as [object Object]
    if (typeof errorDetail === "object") {
      try {
        errorDetail = JSON.stringify(errorDetail);
      } catch {
        errorDetail = "Validation error";
      }
    }

    if (response.status === 401) {
      // Token expired/invalid -> clear and force re-login
      clearAuth();
    }

    throw new ApiError(response.status, String(errorDetail));
  }

  return data as T;
}
export function resolveUploadUrl(url?: string | null): string {
  if (!url) return "";
  const cleaned = url.replace(/^https?:\/\/(127\.0\.0\.1|localhost):\d+/, "");
  return `${API_BASE_URL}${cleaned.startsWith("/") ? "" : "/"}${cleaned}`;
}