import { useState, useEffect } from 'react';
import { X, Send } from 'lucide-react';
import { getToken, API_BASE_URL } from '../api/client';

interface ReportModalProps {
  patientId: number | null;
  patientName: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ReportModal({ patientId, patientName, onClose, onSuccess }: ReportModalProps) {
  const [radiologist, setRadiologist] = useState('');
  const [findings, setFindings] = useState('');
  const [impression, setImpression] = useState('');
  const [reportId, setReportId] = useState<number | null>(null);
  const [status, setStatus] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Editable patient fields
  const [pName, setPName] = useState('');
  const [pMrn, setPMrn] = useState('');
  const [pAge, setPAge] = useState<string>('');
  const [pGender, setPGender] = useState('');
  const [pReferrer, setPReferrer] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pHistory, setPHistory] = useState('');
  const [bodyPart, setBodyPart] = useState('');

  useEffect(() => {
    if (!patientId) return;
    setLoading(true);
    const token = getToken();

    fetch(`${API_BASE_URL}/api/reports?t=${new Date().getTime()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(res => res.json())
      .then(reports => {
        const r = reports.find((rep: any) => Number(rep.patient_id) === patientId);
        if (r) {
          setReportId(r.id);
          setRadiologist(r.radiologist_name || '');
          setFindings(r.findings || '');
          setImpression(r.impression || '');
          setStatus(r.status);

          setPName(r.patient_name || '');
          setPMrn(r.patient_mrn || '');
          setPAge(r.patient_age != null ? String(r.patient_age) : '');
          setPGender(r.patient_gender || '');
          setPReferrer(r.patient_referring_doctor || '');
          setPPhone(r.patient_phone || '');
          setPHistory(r.patient_history || '');
          setBodyPart(r.body_part || '');
        }
      })
      .finally(() => setLoading(false));
  }, [patientId]);

  if (!patientId) return null;

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!reportId) return;
    setSaving(true);
    setError(null);

    try {
      const token = getToken();
      const ageNum = pAge.trim() === '' ? null : Number(pAge);

      const res = await fetch(`${API_BASE_URL}/api/reports/${reportId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          findings,
          impression,
          patient_name: pName,
          patient_mrn: pMrn,
          patient_age: Number.isNaN(ageNum) ? null : ageNum,
          patient_gender: pGender,
          patient_referring_doctor: pReferrer,
          patient_phone: pPhone,
          patient_history: pHistory,
          body_part: bodyPart,
        })
      });

      if (!res.ok) throw new Error("Failed to update report");
      alert("Report updated successfully!");
      onSuccess();
    } catch (err) {
      setError("Failed to update report.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRelease() {
    if (!reportId) return;
    setSaving(true);
    setError(null);

    try {
      const token = getToken();
      const res = await fetch(`${API_BASE_URL}/api/reports/${reportId}/release`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });

      if (!res.ok) throw new Error("Failed to release report");

      alert("Report successfully sent to Diagnostic Centre!");
      onSuccess();
      onClose();
    } catch (err) {
      setError("Failed to send report to Diagnostic Centre.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
      <div style={{ backgroundColor: 'white', borderRadius: '8px', width: '650px', maxWidth: '92%', maxHeight: '90vh', overflowY: 'auto', padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>Report: {patientName}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} /></button>
        </div>

        {error && <div style={{ color: 'red', marginBottom: 12 }}>{error}</div>}

        {loading ? (
          <p>Loading report...</p>
        ) : !reportId ? (
          <p>No report has been submitted by the Doctor for this patient yet.</p>
        ) : (
          <form onSubmit={handleUpdate} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label className="label">Radiologist</label>
              <input className="input" disabled value={radiologist} />
            </div>

            {/* --- Editable patient details --- */}
            <div style={{ border: '1px solid #e5e7eb', borderRadius: '6px', padding: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label className="label">Patient Name</label>
                <input className="input" value={pName} onChange={(e) => setPName(e.target.value)} />
              </div>
              <div>
                <label className="label">Patient ID (MRN)</label>
                <input className="input" value={pMrn} onChange={(e) => setPMrn(e.target.value)} />
              </div>
              <div>
                <label className="label">Age</label>
                <input className="input" type="number" value={pAge} onChange={(e) => setPAge(e.target.value)} />
              </div>
              <div>
                <label className="label">Gender</label>
                <input className="input" value={pGender} onChange={(e) => setPGender(e.target.value)} />
              </div>
              <div>
                <label className="label">Referring Doctor</label>
                <input className="input" value={pReferrer} onChange={(e) => setPReferrer(e.target.value)} />
              </div>
              <div>
                <label className="label">Phone</label>
                <input className="input" value={pPhone} onChange={(e) => setPPhone(e.target.value)} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label">Body Part / Study</label>
                <input className="input" value={bodyPart} onChange={(e) => setBodyPart(e.target.value)} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="label">Patient History</label>
                <textarea className="input" rows={2} value={pHistory} onChange={(e) => setPHistory(e.target.value)} />
              </div>
            </div>

            <div>
              <label className="label">Findings</label>
              <textarea className="input" rows={4} value={findings} onChange={(e) => setFindings(e.target.value)} />
            </div>
            <div>
              <label className="label">Impression</label>
              <textarea className="input" rows={3} value={impression} onChange={(e) => setImpression(e.target.value)} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>

              <div style={{ display: 'flex', gap: 12 }}>
                <button type="submit" className="btn btn-secondary" disabled={saving}>
                  {saving ? "Saving..." : "Update Report"}
                </button>

                {status === "FINAL" && (
                  <button type="button" className="btn btn-primary" onClick={handleRelease} disabled={saving} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Send size={16} /> Send to Diagnostic Centre
                  </button>
                )}

                {status === "RELEASED" && (
                  <span style={{ color: '#16a34a', fontWeight: 'bold', padding: '10px' }}>Sent to Centre</span>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}