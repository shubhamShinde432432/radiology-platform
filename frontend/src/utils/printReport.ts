// Radiology Platform - Print helper for reports
//
// Builds a self-contained, print-friendly HTML document
// from a Report object returned by the backend, opens it in a new
// browser window, and triggers window.print().

import type { Report } from "../api/reports";

function esc(s: string | number | null | undefined): string {
  if (s === null || s === undefined) return "-";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

function nl2br(s: string | null | undefined): string {
  if (!s) return '<span class="muted">(not entered)</span>';
  return esc(s).replace(/\n/g, "<br/>");
}

export function printReport(report: Report): void {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>Report ${esc(report.id)} - ${esc(report.patient_name)}</title>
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
    margin-bottom: 12px;
  }
  .letterhead .centre-name {
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: #12233d;
  }
  .letterhead .centre-meta { color: #4a5a75; font-size: 11.5px; margin-top: 2px; }
  .letterhead .report-title { text-align: right; }
  .letterhead .report-title .t1 {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #12233d;
  }
  .letterhead .report-title .t2 { color: #4a5a75; font-size: 11px; margin-top: 2px; }
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 24px;
    margin-bottom: 10px;
  }
  .grid .row { display: flex; gap: 6px; }
  .grid .k { color: #5d6a83; min-width: 92px; }
  .grid .v { font-weight: 500; }
  .section { margin-top: 14px; }
  .section h3 {
    margin: 0 0 4px 0;
    font-size: 11.5px;
    letter-spacing: 0.10em;
    text-transform: uppercase;
    color: #12233d;
    border-bottom: 1px solid #d9dee7;
    padding-bottom: 3px;
  }
  .body-text { white-space: pre-wrap; }
  .muted { color: #93a1b8; }
  .footer {
    margin-top: 20px;
    border-top: 1px solid #d9dee7;
    padding-top: 8px;
    color: #4a5a75;
    font-size: 11px;
    text-align: center;
  }
  .sig-block {
    margin-top: 22px;
    display: flex;
    justify-content: space-between;
  }
  .sig-block .sign { text-align: right; }
  .sig-block .sign .line {
    display: inline-block;
    border-top: 1px solid #1f2a3d;
    width: 220px;
    margin-bottom: 4px;
  }
  @media print {
    body { font-size: 12px; }
    .no-print { display: none !important; }
  }
  .no-print {
    position: fixed;
    top: 12px;
    right: 12px;
    background: #1e5fb4;
    color: #fff;
    border: none;
    padding: 8px 14px;
    border-radius: 6px;
    font-size: 12px;
    cursor: pointer;
  }
</style>
</head>
<body>
  <button class="no-print" onclick="window.print()">Print</button>
  <div class="sheet">
    <div class="letterhead">
      <div>
        <div class="centre-name">${esc(report.diagnostic_centre_name) || "Diagnostic Centre"}</div>
        <div class="centre-meta">${esc(report.diagnostic_centre_address)}</div>
        <div class="centre-meta">Ph: ${esc(report.diagnostic_centre_phone)}</div>
      </div>
      <div class="report-title">
        <div class="t1">RADIOLOGY REPORT</div>
        <div class="t2">Accession: ${esc(report.accession_number)}</div>
        <div class="t2">Report #: ${esc(report.id)}</div>
      </div>
    </div>

    <div class="grid">
      <div class="row"><div class="k">Patient</div><div class="v">${esc(report.patient_name)}</div></div>
      <div class="row"><div class="k">MRN</div><div class="v">${esc(report.patient_mrn)}</div></div>
      <div class="row"><div class="k">Age / Gender</div><div class="v">${esc(report.patient_age)} / ${esc(report.patient_gender)}</div></div>
      <div class="row"><div class="k">Referred by</div><div class="v">${esc(report.patient_referring_doctor)}</div></div>
      <div class="row"><div class="k">Modality</div><div class="v">${esc(report.modality)}</div></div>
      <div class="row"><div class="k">Body Part</div><div class="v">${esc(report.body_part)}</div></div>
    </div>

    <div class="section">
      <h3>Findings</h3>
      <div class="body-text">${nl2br(report.findings)}</div>
    </div>

    <div class="section">
      <h3>Impression</h3>
      <div class="body-text">${nl2br(report.impression)}</div>
    </div>

    <div class="sig-block">
      <div>
        <div class="muted" style="font-size:11px;">Finalized: ${esc(fmtDate(report.finalized_at))}</div>
        <div class="muted" style="font-size:11px;">Released: ${esc(fmtDate(report.released_at))}</div>
      </div>
      <div class="sign">
        <div class="line"></div>
        <div><strong>${esc(report.radiologist_name)}</strong></div>
        <div class="muted" style="font-size:11px;">Reporting Radiologist</div>
      </div>
    </div>

    <div class="footer">
      This is a computer-generated radiology report. Not valid unless released by an authorized radiologist.
    </div>
  </div>
</body>
</html>`;

  const w = window.open("", "_blank");
  if (!w) {
    alert("Please allow pop-ups for this site to print the report.");
    return;
  }

  w.document.open();
  w.document.write(html);
  w.document.close();

  const triggerPrint = () => {
    try {
      w.focus();
      w.print();
    } catch {
      // ignore
    }
  };

  if (w.document.readyState === "complete") {
    setTimeout(triggerPrint, 400);
  } else {
    w.onload = () => setTimeout(triggerPrint, 400);
  }
}

export default printReport;