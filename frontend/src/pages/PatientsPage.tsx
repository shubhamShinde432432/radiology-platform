import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  listPatients,
  createPatient,
  uploadDicom,
  type Patient,
} from "../api/patients";
import {
  listCentres,
  type DiagnosticCentre,
} from "../api/centres";
import { ApiError, API_BASE_URL, getStoredUser } from "../api/client";
import type { AuthUser } from "../api/auth";
import { Eye, UploadCloud, FileText, X, Printer } from "lucide-react";
import PatientHistoryModal from "../components/PatientHistoryModal";
import ReportModal from "../components/ReportModal";
import PrintReport from "../components/PrintReport";

export default function PatientsPage() {
  const me = getStoredUser() as AuthUser | null;
  const isAdmin = me?.role?.toUpperCase() === "ADMIN";
  const isDiagnosticCentre = me?.role?.toUpperCase() === "DIAGNOSTIC_CENTRE";

  const [patients, setPatients] = useState<Patient[]>([]);
  const [centres, setCentres] = useState<DiagnosticCentre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [mrn, setMrn] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState<string>("");
  const [gender, setGender] = useState<string>("");
  const [referring, setReferring] = useState("");
  const [centreId, setCentreId] = useState<number | "">("");
  const [history, setHistory] = useState("");
  const [dicomFile, setDicomFile] = useState<File | null>(null);
  
  const [bodyPart, setBodyPart] = useState("");
  const [priority, setPriority] = useState("ROUTINE");

  const [saving, setSaving] = useState(false);
  const [historyPatient, setHistoryPatient] = useState<{ id: number; name: string; history: string } | null>(null);
  const [imagePreview, setImagePreview] = useState<{ url: string; name: string } | null>(null);
  
  const [reportPatient, setReportPatient] = useState<{ id: number; name: string } | null>(null);
  const [printPatientId, setPrintPatientId] = useState<number | null>(null);

  const imgUrl = (url?: string | null) => {
    if (!url) return "";
    const cleaned = url.replace(/^https?:\/\/(127\.0\.0\.1|localhost):\d+/, "");
    return `${API_BASE_URL}${cleaned.startsWith("/") ? "" : "/"}${cleaned}`;
  };

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await listPatients();
      setPatients(list);
      if (isAdmin) {
        try {
          setCentres(await listCentres());
        } catch { /* ignore */ }
      }
    } catch (e: any) {
      const msg = e instanceof ApiError 
        ? (typeof e.detail === 'string' ? e.detail : JSON.stringify(e.detail)) 
        : "Failed to load patients.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function resetForm() {
    setMrn("");
    setName("");
    setAge("");
    setGender("");
    setReferring("");
    setCentreId("");
    setHistory("");
    setDicomFile(null);
    setBodyPart("");
    setPriority("ROUTINE");
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload: any = {
        name: name.trim(),
        age: age === "" ? null : Number(age),
        gender: gender || null,
        referring_doctor: referring || null, 
        history: history.trim() || null, 
        body_part: bodyPart || null, 
        priority: priority,
      };

      if (isAdmin) {
        payload.mrn = mrn.trim();
        if (centreId !== "") {
          payload.diagnostic_centre_id = Number(centreId);
        }
      }

      const newPatient = await createPatient(payload);
      
      if (dicomFile) {
        try {
          await uploadDicom(newPatient.id, dicomFile);
        } catch (uploadErr) {
          console.error(uploadErr);
          setError("Patient created, but file upload failed. Check backend.");
        }
      }
      
      resetForm();
      setShowForm(false);
      await load();
    } catch (err: any) {
      const errorMsg = err instanceof ApiError 
        ? (typeof err.detail === 'string' ? err.detail : JSON.stringify(err.detail))
        : "Failed to save patient.";
      setError(errorMsg);
    } finally {
      setSaving(false);
    }
  }

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return patients;
    return patients.filter((p) =>
      [p.mrn, p.name, p.referring_doctor]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(s))
    );
  }, [patients, search]);

  const centreName = (id?: number | null) => {
    if (!id) return "-";
    return centres.find((c) => c.id === id)?.name || `#${id}`;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    try {
      return new Date(dateString).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric'
      });
    } catch {
      return "-";
    }
  };

  const renderStatus = (status?: string) => {
    const s = status?.toUpperCase() || "SENT";
    if (s === "COMPLETED" || s === "COMPLETE" || s === "RELEASED") {
      return <span style={{ color: "#16a34a", fontWeight: "bold" }}>Complete</span>;
    }
    if (s === "REPORTED") {
      return <span style={{ color: "#d97706", fontWeight: "bold" }}>Reported</span>;
    }
    if (s === "READ") {
      return <span style={{ color: "#2563eb", fontWeight: "bold" }}>Read</span>;
    }
    return <span style={{ color: "#ea580c", fontWeight: "bold" }}>Sent</span>;
  };

  const renderPriority = (priority?: string) => {
    const p = priority?.toUpperCase() || "ROUTINE";
    if (p === "URGENT") {
      return <span style={{ color: "#dc2626", fontWeight: "bold" }}>Urgent</span>;
    }
    return <span style={{ color: "#4b5563" }}>Routine</span>;
  };

  return (
    <div className="page" style={{ padding: '16px', width: '100%', maxWidth: '100%' }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h2 className="page-title">Patients</h2>
          <p className="page-subtitle">Manage patients for your centre.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "New Patient"}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {showForm && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">Create Patient</div>
          <form className="card-body" onSubmit={handleCreate}>
            
            <div className="row" style={{ gap: 12 }}>
              {isAdmin && (
                <div className="field" style={{ flex: 1 }}>
                  <label className="label">MRN *</label>
                  <input className="input" value={mrn} onChange={(e) => setMrn(e.target.value)} required />
                </div>
              )}
              <div className="field" style={{ flex: 2 }}>
                <label className="label">Name *</label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
            </div>

            <div className="row" style={{ gap: 12 }}>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Age</label>
                <input className="input" type="number" min={0} max={130} value={age} onChange={(e) => setAge(e.target.value)} />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Gender</label>
                <select className="select" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="">--</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Body Part</label>
                <select className="select" value={bodyPart} onChange={(e) => setBodyPart(e.target.value)}>
                  <option value="">-- select body part --</option>
                  <option value="Skull AP/LAT">Skull AP/LAT</option>
                  <option value="Neck AP/LAT">Neck AP/LAT</option>
                  <option value="Mastoid">Mastoid</option>
                  <option value="Chest AP">Chest AP</option>
                  <option value="Chest PA">Chest PA</option>
                  <option value="Chest LAT">Chest LAT</option>
                  <option value="Abdomen Standing/Erect">Abdomen Standing/Erect</option>
                  <option value="Abdomen Supine">Abdomen Supine</option>
                  <option value="PBH">PBH</option>
                  <option value="Cervical Spine AP/LAT">Cervical Spine AP/LAT</option>
                  <option value="Thoracic Spine AP/LAT">Thoracic Spine AP/LAT</option>
                  <option value="Dorso Lumbar Spine AP/LAT">Dorso Lumbar Spine AP/LAT</option>
                  <option value="Lumbar Spine AP/LAT">Lumbar Spine AP/LAT</option>
                  <option value="Coccyx AP/LAT">Coccyx AP/LAT</option>
                  <option value="Nasopharynx">Nasopharynx</option>
                  <option value="Hip AP/LAT">Hip AP/LAT</option>
                  <option value="Clavicle AP">Clavicle AP</option>
                  <option value="Shoulder AP/LAT">Shoulder AP/LAT</option>
                  <option value="Humerus AP/LAT">Humerus AP/LAT</option>
                  <option value="Elbow AP/LAT">Elbow AP/LAT</option>
                  <option value="Forearm AP/LAT">Forearm AP/LAT</option>
                  <option value="Wrist AP/LAT">Wrist AP/LAT</option>
                  <option value="Hand AP/LAT">Hand AP/LAT</option>
                  <option value="Hand AP/Oblique">Hand AP/Oblique</option>
                  <option value="Fingers AP/LAT">Fingers AP/LAT</option>
                  <option value="Femur AP/LAT">Femur AP/LAT</option>
                  <option value="Knee AP/LAT">Knee AP/LAT</option>
                  <option value="Tibia-Fibula AP/LAT">Tibia-Fibula AP/LAT</option>
                  <option value="Ankle AP/LAT">Ankle AP/LAT</option>
                  <option value="Ankle AP/LAT">Both knee AP</option>
                  <option value="Ankle AP/LAT">Both calcanium AP</option>
                  <option value="Ankle AP/LAT">Both knee AP/LAT</option>
                  <option value="Ankle AP/LAT">Calcanium AP/LAT</option>
                  <option value="Ankle AP/LAT">Nose AP/LAT</option>
                  <option value="Foot AP/LAT">Foot AP/LAT</option>
                  <option value="Foot AP/Oblique">Foot AP/Oblique</option>
                  <option value="KUB">KUB</option>
                  <option value="Infantogram">Infantogram</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="field" style={{ flex: 1 }}>
                <label className="label">Priority</label>
                <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option value="ROUTINE">Routine</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label className="label">Referring Doctor</label>
              <input 
                className="input" 
                value={referring} 
                onChange={(e) => setReferring(e.target.value)} 
                placeholder="Enter referring doctor name"
              />
            </div>

            {isAdmin && (
              <div className="field">
                <label className="label">Diagnostic Centre *</label>
                <select className="select" value={centreId} onChange={(e) => setCentreId(e.target.value === "" ? "" : Number(e.target.value))} required>
                  <option value="">-- select centre --</option>
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ borderTop: '1px solid #e5e7eb', margin: '20px 0', paddingTop: '20px' }}>
              <h3 style={{ fontSize: '16px', marginBottom: '12px', fontWeight: 'bold' }}>Additional Details (Optional)</h3>
              
              <div className="field">
                <label className="label">Patient History / Clinical Notes</label>
                <textarea className="input" rows={3} placeholder="Enter past medical history..." value={history} onChange={(e) => setHistory(e.target.value)} style={{ resize: 'vertical' }} />
              </div>

              <div className="field" style={{ marginTop: '16px' }}>
                <label className="label">Upload File (DICOM, JPEG, PNG, PDF)</label>
                <input type="file" className="input" onChange={(e) => setDicomFile(e.target.files ? e.target.files[0] : null)} style={{ padding: '8px' }} />
                {dicomFile && <p style={{ fontSize: '12px', color: '#16a34a', marginTop: '4px' }}>Selected: {dicomFile.name}</p>}
              </div>
            </div>

            <div className="row" style={{ justifyContent: "flex-end", marginTop: '20px' }}>
              <button type="button" className="btn btn-ghost" onClick={() => { setShowForm(false); resetForm(); }}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving || !name.trim() || (isAdmin && !mrn.trim())}>
                {saving ? "Saving..." : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body">
          <input className="input" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">Patients</div>
        <div className="card-body" style={{ padding: 0, overflowX: 'auto' }}>
          {loading ? (
            <div style={{ padding: 16 }} className="text-muted">Loading...</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 16 }} className="text-muted">No patients yet.</div>
          ) : (
            <table className="table" style={{ width: '100%', whiteSpace: 'nowrap', fontSize: '13px' }}>
              <thead>
                <tr>
                  <th style={{ width: 50 }}>ID</th>
                  <th style={{ width: 110 }}>Date</th>
                  {isAdmin && <th style={{ width: 90 }}>MRN</th>}
                  <th>Name</th>
                  <th style={{ width: 60 }}>Age</th>
                  <th style={{ width: 80 }}>Gender</th>
                  <th>Body Part</th>
                  <th>Referring</th>
                  {isAdmin && <th>Centre</th>}
                  <th style={{ width: 100 }}>Status</th>
                  <th style={{ width: 80 }}>Priority</th>
                  {(isAdmin || isDiagnosticCentre) && <th style={{ textAlign: 'right', width: 280 }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td style={{ padding: '10px 8px' }}>{p.id}</td>
                    <td style={{ padding: '10px 8px' }}>{formatDate(p.created_at)}</td>
                    {isAdmin && <td style={{ padding: '10px 8px' }}>{p.mrn || "-"}</td>}
                    <td style={{ padding: '10px 8px' }}>{p.name}</td>
                    <td style={{ padding: '10px 8px' }}>{p.age ?? "-"}</td>
                    <td style={{ padding: '10px 8px' }}>{p.gender ?? "-"}</td>
                    <td style={{ padding: '10px 8px' }}>{(p as any).body_part || "-"}</td>
                    <td style={{ padding: '10px 8px' }}>{p.referring_doctor ?? "-"}</td>
                    {isAdmin && <td style={{ padding: '10px 8px' }}>{centreName(p.diagnostic_centre_id)}</td>}
                    
                    <td style={{ padding: '10px 8px' }}>{renderStatus((p as any).status)}</td>
                    <td style={{ padding: '10px 8px' }}>{renderPriority((p as any).priority)}</td>

                    {(isAdmin || isDiagnosticCentre) && (
                      <td style={{ textAlign: 'right', display: 'flex', gap: 4, justifyContent: 'flex-end', alignItems: 'center', padding: '10px 8px' }}>
                        
                        <button 
                          className="btn btn-ghost" 
                          style={{ padding: '4px 6px', fontSize: 12, whiteSpace: 'nowrap' }} 
                          onClick={() => setHistoryPatient({ id: p.id, name: p.name, history: p.history || "No clinical notes added." })}
                        >
                          <Eye size={12} style={{ marginRight: 2 }} /> History
                        </button>
                        
                        <button 
                          className="btn btn-ghost" 
                          style={{ padding: '4px 6px', fontSize: 12, color: '#2563eb', whiteSpace: 'nowrap' }} 
                          onClick={() => {
                            if (!p.file_url && !p.study_instance_uid) {
                              alert("No file uploaded for this patient yet.");
                              return;
                            }

                            if (p.file_type === "image" && p.file_url) {
                              setImagePreview({ url: imgUrl(p.file_url), name: p.name });
                            } else {
                              window.open(`https://radiology-ohif-jie6hohvx-unknown-268f.vercel.app/viewer?StudyInstanceUIDs=${p.study_instance_uid}`, '_blank');
                            }
                          }}
                        >
                          <UploadCloud size={12} style={{ marginRight: 2 }} /> View
                        </button>

                        {isAdmin ? (
                          <>
                            <button 
                              className="btn btn-ghost" 
                              style={{ padding: '4px 6px', fontSize: 12, color: '#16a34a', whiteSpace: 'nowrap' }} 
                              onClick={() => setReportPatient({ id: p.id, name: p.name })}
                            >
                              <FileText size={12} style={{ marginRight: 2 }} /> Report
                            </button>
                            <button 
                              className="btn btn-ghost" 
                              style={{ padding: '4px 6px', fontSize: 12, color: '#4f46e5', whiteSpace: 'nowrap' }} 
                              onClick={() => setPrintPatientId(p.id)}
                            >
                              <Printer size={12} style={{ marginRight: 2 }} /> Print
                            </button>
                          </>
                        ) : (
                          <button 
                            className="btn btn-ghost" 
                            style={{ padding: '4px 6px', fontSize: 12, color: '#d97706', whiteSpace: 'nowrap' }} 
                            onClick={() => setPrintPatientId(p.id)}
                          >
                            <FileText size={12} style={{ marginRight: 2 }} /> View Report
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {imagePreview && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex',
          alignItems: 'center', justifyContent: 'center', zIndex: 2000
        }}>
          <div style={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }}>
            <button 
              onClick={() => setImagePreview(null)}
              style={{ position: 'absolute', top: -40, right: 0, background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
            >
              <X size={32} />
            </button>
            <img src={imagePreview.url} alt={imagePreview.name} style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: '8px' }} />
          </div>
        </div>
      )}

      <PatientHistoryModal 
        patientId={historyPatient?.id || null} 
        patientName={historyPatient?.name || ""} 
        historyText={historyPatient?.history || ""}
        onClose={() => setHistoryPatient(null)} 
      />

      <ReportModal 
        patientId={reportPatient?.id || null}
        patientName={reportPatient?.name || ""}
        onClose={() => setReportPatient(null)}
        onSuccess={() => {
          alert("Report updated successfully!");
          load(); 
        }}
      />

      {printPatientId && (
        <PrintReport 
          patientId={printPatientId} 
          onClose={() => setPrintPatientId(null)} 
        />
      )}
    </div>
  );
}