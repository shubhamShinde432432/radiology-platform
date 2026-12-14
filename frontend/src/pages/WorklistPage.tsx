import { useEffect, useState, useRef } from "react";
import { listStudies, type Study } from "../api/studies";
import { listPatients, type Patient } from "../api/patients";
import { getStoredUser, apiRequest, getToken, API_BASE_URL } from "../api/client";
import type { AuthUser } from "../api/auth";
import { Eye, UploadCloud, X, FileText, Printer } from "lucide-react";
import DoctorReportModal, { type DoctorReportModalRef } from "../components/DoctorReportModal";
import PrintReport from "../components/PrintReport";

export default function WorklistPage() {
  const me = getStoredUser() as AuthUser | null;
  const [studies, setStudies] = useState<Study[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [imagePreview, setImagePreview] = useState<{ url: string; name: string } | null>(null);
  const [historyPatient, setHistoryPatient] = useState<{ id: number; name: string; history: string } | null>(null);
  
  const [reportStudy, setReportStudy] = useState<{ id: number; patientId: number; name: string } | null>(null);
  const [viewReportPatientId, setViewReportPatientId] = useState<number | null>(null);
  
  const formRef = useRef<DoctorReportModalRef>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const s = await listStudies(); 
      setStudies(s);
      const p = await listPatients();
      setPatients(p);
      const r = await apiRequest<any[]>("/api/reports");
      setReports(r);
    } catch (err: any) {
      setError(err.message || "Failed to load worklist");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const patientObj = (id: number) => patients.find((p) => p.id === id);
  const patientName = (id: number) => patientObj(id)?.name || `Patient #${id}`;
  
  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return "-";
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return "-";
    }
  };

  async function handleSaveAndSend(status: "DRAFT" | "FINAL") {
    if (!reportStudy || !formRef.current) return;
    setSaving(true);
    
    const { findings, impression } = formRef.current.getData();
    
    if (!findings.trim() && !impression.trim()) {
      alert("Please enter some findings or impression before saving.");
      setSaving(false);
      return;
    }

    const token = getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };

    try {
      let reportId = reports.find((r) => r.study_id === reportStudy.id)?.id;

      // 1. Create or Update report
      if (!reportId) {
        const createRes = await fetch(`${API_BASE_URL}/api/reports`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ study_id: reportStudy.id, findings, impression })
        });
        if (!createRes.ok) throw new Error("Failed to create report");
        const newReport = await createRes.json();
        reportId = newReport.id;
      } else {
        const updateRes = await fetch(`${API_BASE_URL}/api/reports/${reportId}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ findings, impression })
        });
        if (!updateRes.ok) throw new Error("Failed to update report");
      }

      // 2. Finalize if "Send to Admin"
      if (status === "FINAL") {
        const finalizeRes = await fetch(`${API_BASE_URL}/api/reports/${reportId}/finalize`, {
          method: 'POST',
          headers
        });
        if (!finalizeRes.ok) {
          const errData = await finalizeRes.json();
          throw new Error(errData.detail || "Failed to send to admin");
        }
        alert("Report sent to Admin successfully!");
      } else {
        alert("Report saved as Draft!");
      }

      setReportStudy(null);
      load();
    } catch (err: any) {
      alert(err.message || "Failed to save report.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="page" style={{ padding: 20 }}>Loading worklist...</div>;

  return (
    <div className="page" style={{ padding: 20 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h2 className="page-title">My Worklist</h2>
          <p className="page-subtitle">Studies assigned to you by the Admin</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginTop: 20 }}>
        <div className="card-header">Assigned Studies</div>
        <div className="card-body" style={{ padding: 0 }}>
          {studies.length === 0 ? (
            <div style={{ padding: 16 }} className="text-muted">
              No studies assigned to you yet.
            </div>
          ) : (
            <table className="table" style={{ width: '100%', whiteSpace: 'nowrap', fontSize: '13px' }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Date</th>
                  <th>Patient Name</th>
                  <th>Body Part</th>
                  <th>Priority</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {studies.map((st) => {
                  const p = patientObj(st.patient_id);
                  const report = reports.find((r) => r.study_id === st.id);
                  
                  return (
                    <tr key={st.id}>
                      <td>{st.id}</td>
                      <td>{formatDate(st.created_at)}</td>
                      <td>{patientName(st.patient_id)}</td>
                      <td>{st.body_part || "-"}</td>
                      <td>
                        <span className={
                          st.priority === "STAT" ? "badge badge-danger" : 
                          st.priority === "URGENT" ? "badge badge-warning" : 
                          "badge badge-neutral"
                        }>
                          {st.priority}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
                        
                        <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 13 }} onClick={() => setHistoryPatient({ id: st.patient_id, name: patientName(st.patient_id), history: p?.history || "No clinical notes added." })}>
                          <Eye size={14} style={{ marginRight: 4 }} /> History
                        </button>

                        <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 13, color: '#2563eb' }} onClick={() => {
                          if (!p?.file_url && !st.study_instance_uid) return alert("No file uploaded.");
                          if (p?.file_type === "image" && p?.file_url) setImagePreview({ url: p.file_url, name: p.name });
                          else window.open(`http://localhost:3000/viewer?StudyInstanceUIDs=${st.study_instance_uid}`, '_blank');
                        }}>
                          <UploadCloud size={14} style={{ marginRight: 4 }} /> View File
                        </button>

                        <button 
                          className="btn btn-ghost" 
                          style={{ padding: '4px 8px', fontSize: 13, color: report ? '#16a34a' : '#d97706', fontWeight: report ? 'bold' : 'normal' }} 
                          onClick={() => setReportStudy({ id: st.id, patientId: st.patient_id, name: patientName(st.patient_id) })}
                        >
                          <FileText size={14} style={{ marginRight: 4 }} /> {report ? "Edit Report" : "Write Report"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* History Modal */}
      {historyPatient && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
          <div style={{ backgroundColor: 'white', borderRadius: '8px', width: '500px', maxWidth: '90%', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 'bold' }}>Patient History: {historyPatient.name}</h3>
              <button onClick={() => setHistoryPatient(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <p style={{ whiteSpace: 'pre-wrap', color: '#4b5563' }}>{historyPatient.history}</p>
          </div>
        </div>
      )}

      {/* Write/Edit Report Modal */}
      {reportStudy && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
          <div style={{ backgroundColor: 'white', borderRadius: '8px', width: '600px', maxWidth: '90%', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>Write Report: {reportStudy.name}</h2>
              <button onClick={() => setReportStudy(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={24} /></button>
            </div>
            
            <DoctorReportModal 
              ref={formRef}
              patientName={reportStudy.name}
              studyId={reportStudy.id}
            />
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 16, borderTop: '1px solid #eee', paddingTop: 16 }}>
              <button onClick={() => setReportStudy(null)} className="btn btn-ghost">Cancel</button>
              
              <button onClick={() => setViewReportPatientId(reportStudy.patientId)} className="btn btn-ghost">View Report</button>
              
              <button onClick={() => handleSaveAndSend("DRAFT")} className="btn btn-ghost" disabled={saving}>Save Draft</button>
              <button onClick={() => handleSaveAndSend("FINAL")} className="btn btn-primary" disabled={saving} style={{ background: '#16a34a', borderColor: '#16a34a' }}>
                Send to Admin
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Report Modal (A4 Print) */}
      {viewReportPatientId && (
        <PrintReport 
          patientId={viewReportPatientId} 
          onClose={() => setViewReportPatientId(null)} 
        />
      )}

      {/* Image Preview */}
      {imagePreview && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
          <div style={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }}>
            <button onClick={() => setImagePreview(null)} style={{ position: 'absolute', top: -40, right: 0, background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}><X size={32} /></button>
            <img src={imagePreview.url} alt={imagePreview.name} style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: '8px' }} />
          </div>
        </div>
      )}

    </div>
  );
}