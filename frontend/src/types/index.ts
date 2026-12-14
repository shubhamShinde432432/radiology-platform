export type PageKey = 
  | "dashboard" 
  | "patients" 
  | "studies" 
  | "worklist" 
  | "reports" 
  | "radiologists" 
  | "centres" 
  | "users" 
  | "billing"
  | "emergency";

export interface AuthUser {
  id: number;
  username: string;
  full_name: string | null;
  role: string;
  radiologist_id: number | null;
  diagnostic_centre_id: number | null;
}