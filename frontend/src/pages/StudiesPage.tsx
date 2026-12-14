import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  listStudies,
  createStudy,
  assignRadiologist,
  type Study,
} from "../api/studies";
import { listPatients, type Patient } from "../api/patients";
import { listRadiologists, type Radiologist } from "../api/radiologists";
import { getStoredUser, ApiError } from "../api/client";
import type { AuthUser } from "../api/auth";
import UpdateHistoryModal from "../components/UpdateHistoryModal";

const BODY_PARTS = [
  "Chest", "Brain", "Head", "Neck", "Abdomen", "Pelvis", "Spine", 
  "Knee", "Shoulder", "Hip", "Hand", "Foot", "Other"
];

export default function StudiesPage() {
  const me = getStoredUser() as AuthUser | null;
  const isAdmin = me?.role?.toUpperCase() === "ADMIN";
  const isCentre = me?.role?.toUpperCase() === "DIAGNOSTIC_CENTRE";

  const [studies, setStudies] = useState<Study[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [radiologists, setRadiologists] = useState<Radiologist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [patientId, setPatientId] = useState<number | "">("");
  const [accession, setAccession] = useState("");
  const [bodyPart, setBodyPart] = useState("");
  const [modality, setModality] = useState("CT");
  const [priority, setPriority] = useState("ROUTINE");
  const [saving, setSaving] = useState(false);

  const [historyStudy, setHistoryStudy] = useState<{ patientId: number; patientName: string; history: string } | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const s = await listStudies();
      setStudies(s);

      if (isAdmin || isCentre) {
        try { setPatients(await listPatients()); } catch { }
      }
      if (isAdmin) {
        try { setRadiologists(await listRadiologists()); } catch { }
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Failed to load studies.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setPatientId("");
    setAccession("");
    setBodyPart("");
    setModality("CT");
    setPriority("ROUTINE");
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createStudy({
        patient_id: Number(patientId),
        accession_number: accession.trim(),
        modality,
        body_part: bodyPart || null,
        priority: priority as "ROUTINE" | "URGENT" | "STAT",
      });
      resetForm();
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to create study.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAssign(studyId: number, radiologistId: number) {
    if (!radiologistId) return;
    
    try {
      await assignRadiologist(studyId, radiologistId);
      setStudies((prev) => 
        prev.map((s) => s.id === studyId ? { ...s, radiologist_id: radiologistId, status: "ASSIGNED" } : s)
      );
      await load();
    } catch (e) {
      console.error("Assignment failed:", e);
      setError(e instanceof ApiError ? e.detail : "Failed to assign radiologist.");
    }
  }

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return studies;
    return studies.filter((st) =>
      [st.modality, st.body_part, String(st.patient_id)]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(s))
    );
  }, [studies, search]);

  const patientObj = (id: number) => patients.find((p) => p.id === id);
  const patientName = (id: number) => patientObj(id)?.name || `#${id}`;

  const radiologistName = (id: number | null) =>
    id ? radiologists.find((r) => r.id === id)?.name || `#${id}` : "-";

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h2 className="page-title">Studies</h2>
          <p className="page-subtitle">Manage DICOM studies.</p>
        </div>
        {(isAdmin || isCentre) && (
          <div className="row" style={{ gap: 8 }}>
            <button className="btn" onClick={() => setShowForm((v) => !v)}>
              {showForm ? "Cancel" : "New Study"}
            </button>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {showForm && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">Create Study</div>
          <form className="card-body" onSubmit={handleCreate}>
            <div className="field">
              <label className="label">Patient *</label>
              <select className="select" value={patientId} onChange={(e) => setPatientId(e.target.value === "" ? "" : Number(e.target.value))} required>
                <option value="">-- select patient --</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.mrn} · {p.name}</option>
                ))}
              </select>
            </div>

            <div className="row" style={{ gap: 12 }}>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Accession Number *</label>
                <input className="input" value={accession} onChange={(e) => setAccession(e.target.value)} required />
              </div>
            </div>

            <div className="field">
              <label className="label">Body Part</label>
              <select className="select" value={bodyPart} onChange={(e) => setBodyPart(e.target.value)}>
                <option value="">--</option>
                {BODY_PARTS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>

            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn btn-ghost" onClick={() => { setShowForm(false); resetForm(); }}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving || !patientId || !accession.trim()}>
                {saving ? "Saving..." : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body">
          <input className="input" placeholder="Search body part, patient..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="card-header">Studies</div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <div style={{ padding: 16 }} className="text-muted">Loading...</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 16 }} className="text-muted">No studies yet.</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 50 }}>ID</th>
                  <th>Patient</th>
                  <th>Body Part</th>
                  <th>Radiologist</th>
                  <th style={{ width: 220 }}>Update Patient History</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((st) => {
                  const p = patientObj(st.patient_id);
                  return (
                    <tr key={st.id}>
                      <td>{st.id}</td>
                      <td>{patientName(st.patient_id)}</td>
                      <td>{st.body_part || "-"}</td>
                      <td>
                        {isAdmin ? (
                          <select
                            className="select"
                            value={st.radiologist_id ?? ""}
                            onChange={(e) => handleAssign(st.id, Number(e.target.value))}
                          >
                            <option value="">-- unassigned --</option>
                            {radiologists.map((r) => <option key={r.id} value={r.id}>{r.name} (ID: {r.id})</option>)}
                          </select>
                        ) : (
                          radiologistName(st.radiologist_id)
                        )}
                      </td>
                      <td>
                        {isAdmin && (
                          <button 
                            className="btn btn-ghost" 
                            style={{ padding: '4px 6px', fontSize: 13 }} 
                            onClick={() => setHistoryStudy({ 
                              patientId: st.patient_id, 
                              patientName: patientName(st.patient_id), 
                              history: p?.history || "" 
                            })}
                          >
                            Update History
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {historyStudy && (
        <UpdateHistoryModal 
          patientId={historyStudy.patientId}
          patientName={historyStudy.patientName}
          currentHistory={historyStudy.history}
          onClose={() => setHistoryStudy(null)}
          onSuccess={() => {
            setHistoryStudy(null);
            load();
          }}
        />
      )}
    </div>
  );
}