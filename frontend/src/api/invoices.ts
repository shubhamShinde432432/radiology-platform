import { apiRequest } from "./client";

export type InvoiceStatus = "PENDING" | "PAID" | "CANCELLED";

export type PaymentMethod =
  | "CASH"
  | "UPI"
  | "CARD"
  | "BANK_TRANSFER"
  | "ONLINE"
  | "INSURANCE"
  | "OTHER";

export interface Invoice {
  id: number;
  patient_id: number;
  study_id: number | null;
  invoice_number: string;
  service_name: string;
  amount: number;
  status: InvoiceStatus | string;
  payment_method: string | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface InvoiceCreate {
  patient_id: number;
  study_id?: number | null;
  service_name: string;
  amount: number;
  notes?: string | null;
}

export interface InvoicePay {
  payment_method: PaymentMethod;
  notes?: string | null;
}

export async function listInvoices(): Promise<Invoice[]> {
  return apiRequest<Invoice[]>("/api/invoices");
}

export async function createInvoice(
  payload: InvoiceCreate
): Promise<Invoice> {
  return apiRequest<Invoice>("/api/invoices", {
    method: "POST",
    body: payload,
  });
}

export async function payInvoice(
  id: number,
  payload: InvoicePay
): Promise<Invoice> {
  return apiRequest<Invoice>(`/api/invoices/${id}/pay`, {
    method: "PATCH",
    body: payload,
  });
}

export async function cancelInvoice(id: number): Promise<Invoice> {
  return apiRequest<Invoice>(`/api/invoices/${id}/cancel`, {
    method: "PATCH",
  });
}

