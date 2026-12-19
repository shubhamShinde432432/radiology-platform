import { useState } from "react";
import { apiRequest } from "../api/client";

const CONSENT_TEXT = `RADVIEW TELEREPORTING - DIAGNOSTIC CENTER CONSENT & AGREEMENT

1. Introduction
By installing and using the Radview Telereporting App, the Diagnostic Center agrees to the following terms and conditions. This consent is mandatory to use our teleradiology reporting services.

2. Consent for Data Sharing
The Diagnostic Center hereby gives consent to share patient details, including name, age, gender, clinical history, and DICOM images / scans with Radview Telereporting for the sole purpose of radiology reporting.
The Center confirms that it has obtained necessary consent from the patient for sharing such data for reporting purposes.

3. Purpose of Use
All patient data shared through the App shall be used only for teleradiology reporting, quality check, and report delivery. The data shall not be used for any other commercial purpose.

4. Confidentiality and Data Security
Radview Telereporting shall maintain strict confidentiality of all patient and Center data. All data transmitted through the App shall be encrypted and access shall be restricted to authorized Radiologists only.
Radview shall not disclose patient data to any third party without prior written consent of the Center, except as required by law.

5. Responsibility of the Diagnostic Center
The Center shall be responsible for:
a) Providing complete and correct patient history and clinical details.
b) Uploading good quality, complete DICOM images.
c) Ensuring proper patient identification on images.
Radview shall not be liable for any error in reporting arising due to incomplete, incorrect, or poor-quality images / history provided by the Center.

6. Nature of Report
The report provided by Radview is a professional radiological opinion based on the images and information provided. Final diagnosis and treatment decisions must be based on clinical correlation by the referring physician.

7. Turnaround Time (TAT)
a) Routine Reports: Within 30 to 45 Minutes of receiving complete images.
b) Emergency / STAT Reports: Within 15 to 20 minutes.
Delay due to network failure, power failure, server downtime, or incomplete data shall not be considered as a deficiency in service.

8. Payment Terms
The Center agrees to pay as per the agreed per-report rate / monthly package. Invoices shall be cleared within the agreed due date.
In case of delay in payment, Radview reserves the right to temporarily suspend reporting services until dues are cleared.

9. Data Storage and Backup
Reports and images shall be stored in the App for a 3 Months as per company policy. The Center is advised to maintain its own backup of all reports and images. Radview shall not be liable for loss of data after the storage period.

10. Termination
Either party may terminate this agreement by giving 30 days prior written notice. All pending payments must be cleared before termination.

11. Liability
Radview's liability shall be limited to the reporting fee for the concerned report only. Radview shall not be liable for any indirect loss, clinical outcome, or treatment decision taken based on the report.

12. Jurisdiction
Any dispute arising out of this agreement shall be subject to the jurisdiction of Nashik, Maharashtra, India.

13. Declaration and Acceptance
I, the authorized representative of the Diagnostic Center, have read and understood all the above terms and conditions. I agree to abide by them.
By clicking "I Agree", I hereby give my consent to proceed.`;

export default function ConsentPage({ onAccepted }: { onAccepted: () => void }) {
  const [centreName, setCentreName] = useState("");
  const [person, setPerson] = useState("");
  const [designation, setDesignation] = useState("");
  const [mobile, setMobile] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!agreed) {
      alert("Please check 'I Agree' to proceed.");
      return;
    }
    setSaving(true);
    try {
      await apiRequest("/api/consent", {
        method: "POST",
        body: {
          centre_name: centreName.trim(),
          authorized_person: person.trim(),
          designation: designation.trim(),
          mobile: mobile.trim(),
        },
      });
      onAccepted();
    } catch (err) {
      alert("Failed to save consent.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page" style={{ padding: 20, maxWidth: 900, margin: "0 auto" }}>
      <div className="card">
        <div className="card-header">Diagnostic Centre Consent & Agreement</div>
        <div className="card-body">
          <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 14, lineHeight: 1.6, maxHeight: "50vh", overflowY: "auto", border: "1px solid #e5e7eb", padding: 16, borderRadius: 6, background: "#f9fafb" }}>
            {CONSENT_TEXT}
          </pre>

          <form onSubmit={handleSubmit} style={{ marginTop: 20 }}>
            <div className="row" style={{ gap: 12 }}>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Center Name *</label>
                <input className="input" value={centreName} onChange={(e) => setCentreName(e.target.value)} required />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Authorized Person Name *</label>
                <input className="input" value={person} onChange={(e) => setPerson(e.target.value)} required />
              </div>
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Designation *</label>
                <input className="input" value={designation} onChange={(e) => setDesignation(e.target.value)} required />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Mobile No *</label>
                <input className="input" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
              </div>
            </div>

            <div className="field" style={{ marginTop: 12 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
                <span>I Agree to all Terms & Conditions</span>
              </label>
            </div>

            <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : "I Agree"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}