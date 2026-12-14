// Radiology Platform - Print helper for invoices
//
// Builds a self-contained A4 invoice preview from an Invoice object.
// Opens it in a new browser window and triggers window.print().

import type { Invoice } from "../api/invoices";

interface InvoiceContext {
  patient_name?: string | null;
  patient_mrn?: string | null;
  patient_age?: number | null;
  patient_gender?: string | null;
  patient_phone?: string | null;
  patient_referring_doctor?: string | null;
  accession_number?: string | null;
  modality?: string | null;
  body_part?: string | null;
  diagnostic_centre_name?: string | null;
  diagnostic_centre_address?: string | null;
  diagnostic_centre_phone?: string | null;
}

function esc(s: string | number | null | undefined): string {
  if (s === null || s === undefined) return "-";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(n: number | null | undefined): string {
  if (n === null || n === undefined) return "-";
  try {
    return "Rs. " + Number(n).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  } catch {
    return "Rs. " + n;
  }
}

function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return String(iso);
  }
}

export function printInvoice(
  invoice: Invoice,
  ctx: InvoiceContext = {}
): void {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>${esc(invoice.invoice_number)}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif;
    color: #1f2a3d;
    font-size: 12.5px;
    line-height: 1.5;
    background: #fff;
  }
  .sheet { max-width: 780px; margin: 0 auto; padding: 4mm 0; }
  .letterhead {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    border-bottom: 2px solid #12233d;
    padding-bottom: 8px;
    margin-bottom: 14px;
  }
  .letterhead .centre-name {
    font-size: 17px;
    font-weight: 700;
    color: #12233d;
  }
  .letterhead .centre-meta { color: #4a5a75; font-size: 11.5px; margin-top: 2px; }
  .letterhead .doc-title { text-align: right; }
  .letterhead .doc-title .t1 {
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #12233d;
  }
  .letterhead .doc-title .t2 { color: #4a5a75; font-size: 11px; margin-top: 2px; }
  .parties {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 14px;
  }
  .parties .box {
    border: 1px solid #d9dee7;
    border-radius: 6px;
    padding: 10px 12px;
  }
  .parties .box h4 {
    margin: 0 0 6px 0;
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #5d6a83;
  }
  .parties .box .name { font-weight: 600; font-size: 13px; }
  .parties .box .meta { color: #4a5a75; font-size: 11.5px; margin-top: 2px; }
  table.items {
    width: 100%;
    border-collapse: collapse;
    margin-top: 4px;
  }
  table.items th, table.items td {
    padding: 8px 10px;
    border-bottom: 1px solid #d9dee7;
    text-align: left;
    vertical-align: top;
  }
  table.items th {
    background: #f4f6f9;
    font-size: 11px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #42526b;
  }
  table.items td.num, table.items th.num { text-align: right; }
  .totals {
    margin-top: 10px;
    display: flex;
    justify-content: flex-end;
  }
  .totals table { border-collapse: collapse; }
  .totals td { padding: 4px 10px; }
  .totals td.lbl { text-align: right; color: #5d6a83; }
  .totals td.val { text-align: right; font-weight: 600; min-width: 120px; }
  .status-line { margin-top: 14px; }
  .badge {
    display: inline-block;
    padding: 2px 10px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    border: 1px solid transparent;
  }
  .b-pending { background: #fdf3e2; color: #6a3d00; border-color: #f0d7a3; }
  .b-paid    { background: #e6f4ec; color: #145c33; border-color: #b6dfc5; }
  .b-cancel  { background: #fbeaea; color: #7a1414; border-color: #f0b7b7; }
  .footer {
    margin-top: 22px;
    border-top: 1px solid #d9dee7;
    padding-top: 8px;
    color: #4a5a75;
    font-size: 11px;
    text-align: center;
  }
  @media print {
    body { font-size: 12px; }
    .no-print { display: none !important; }
  }
  .no-print {
    position: fixed; top: 12px; right: 12px;
    background: #1e5fb4; color: #fff; border: none;
    padding: 8px 14px; border-radius: 6px; font-size: 12px;
    cursor: pointer;
  }
</style>
</head>
<body>
  <button class="no-print" onclick="window.print()">Print</button>
  <div class="sheet">

    <div class="letterhead">
      <div>
        <div class="centre-name">${esc(ctx.diagnostic_centre_name) || "Radiology Platform"}</div>
        <div class="centre-meta">${esc(ctx.diagnostic_centre_address)}</div>
        <div class="centre-meta">Ph: ${esc(ctx.diagnostic_centre_phone)}</div>
      </div>
      <div class="doc-title">
        <div class="t1">INVOICE</div>
        <div class="t2">No: ${esc(invoice.invoice_number)}</div>
        <div class="t2">Date: ${esc(fmtDate(invoice.created_at))}</div>
      </div>
    </div>

    <div class="parties">
      <div class="box">
        <h4>Billed To</h4>
        <div class="name">${esc(ctx.patient_name)}</div>
        <div class="meta">MRN: ${esc(ctx.patient_mrn)}</div>
        <div class="meta">Age / Gender: ${esc(ctx.patient_age)} / ${esc(ctx.patient_gender)}</div>
        <div class="meta">Phone: ${esc(ctx.patient_phone)}</div>
        <div class="meta">Referred by: ${esc(ctx.patient_referring_doctor)}</div>
      </div>
      <div class="box">
        <h4>Study</h4>
        <div class="name">${esc(ctx.accession_number)}</div>
        <div class="meta">Modality: ${esc(ctx.modality)}</div>
        <div class="meta">Body Part: ${esc(ctx.body_part)}</div>
      </div>
    </div>

    <table class="items">
      <thead>
        <tr>
          <th>Service</th>
          <th class="num" style="width:160px;">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${esc(invoice.service_name)}</td>
          <td class="num">${esc(money(invoice.amount))}</td>
        </tr>
      </tbody>
    </table>

    <div class="totals">
      <table>
        <tr><td class="lbl">Subtotal</td><td class="val">${esc(money(invoice.amount))}</td></tr>
        <tr><td class="lbl">Total</td><td class="val">${esc(money(invoice.amount))}</td></tr>
      </table>
    </div>

    <div class="status-line">
      <span class="badge 
        ${(invoice.status || "").toUpperCase() === "PAID" ? "b-paid"
        : (invoice.status || "").toUpperCase() === "CANCELLED" ? "b-cancel"
        : "b-pending"}
      ">${esc(invoice.status)}</span>
      ${invoice.payment_method ? `<span style="margin-left:10px;color:#4a5a75;">Paid via ${esc(invoice.payment_method)}</span>` : ""}
      ${invoice.paid_at ? `<span style="margin-left:10px;color:#4a5a75;">on ${esc(fmtDate(invoice.paid_at))}</span>` : ""}
    </div>

    ${invoice.notes ? `<div style="margin-top:14px;color:#4a5a75;"><strong>Notes:</strong> ${esc(invoice.notes)}</div>` : ""}

    <div class="footer">
      This is a computer-generated invoice from Radiology Platform.
    </div>
  </div>
</body>
</html>`;

  const w = window.open("", "_blank");
  if (!w) {
    alert("Please allow pop-ups for this site to print the invoice.");
    return;
  }

  w.document.open();
  w.document.write(html);
  w.document.close();

  const triggerPrint = () => {
    try { w.focus(); w.print(); } catch { /* ignore */ }
  };

  if (w.document.readyState === "complete") {
    setTimeout(triggerPrint, 400);
  } else {
    w.onload = () => setTimeout(triggerPrint, 400);
  }
}

export default printInvoice;

