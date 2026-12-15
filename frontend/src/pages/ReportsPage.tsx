import { useEffect, useMemo, useState } from "react";
import { listReports, type Report } from "../api/reports";
import { listWorklist, type WorklistItem } from "../api/worklist";
import { getStoredUser } from "../api/client";
import type { AuthUser } from "../api/auth";
import ReportModal from "../components/ReportModal";

const STATUS_OPTIONS = ["", "DRAFT", "FINAL", "RELEASED"];

function statusBadgeClass(s: string | null) {
  switch ((s || "").toUpperCase()) {
    case "DRAFT": return "badge badge-warning";
    case "FINAL": return "badge badge-info";
    case "RELEASED": return "badge badge-success";
    default: return "badge badge-neutral";
  }
}

function fmt(iso: string | null | undefined) {
  if (!iso) return "-";
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
}

export default function ReportsPage() {
  const me = getStoredUser() as AuthUser | null;
  const role = (me?.role || "").toUpperCase();
  const isRadiologist = role === "RADIOLOGIST";
  const isCentre = role === "DIAGNOSTIC_CENTRE";

  const [reports, setReports] = useState<Report[]>([]);
  const [worklist, setWorklist] = useState<WorklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [openStudy, setOpenStudy] = useState<WorklistItem | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [r, w] = await Promise.all([listReports(), listWorklist()]);
      setReports(r);
      setWorklist(w);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load reports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const worklistByStudy = useMemo(() => {
    const m = new Map<number, WorklistItem>();
    for (const w of worklist) m.set(w.study_id, w);
    return m;
  }, [worklist]);

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    const sf = statusFilter.trim().toUpperCase();
    return reports.filter((r) => {
      if (sf && (r.status || "").toUpperCase() !== sf) return false;
      if (!s) return true;
      const w = worklistByStudy.get(r.study_id);
      const hay = [String(r.id), String(r.study_id), r.radiologist_name || "", w?.accession_number || "", w?.patient_name || "", w?.patient_mrn || ""].join(" ").toLowerCase();
      return hay.includes(s);
    });
  }, [reports, search, statusFilter, worklistByStudy]);

  function handleOpen(report: Report) {
    const w = worklistByStudy.get(report.study_id);
    if (!w) { setError("Study is not visible in your worklist."); return; }
    setOpenStudy(w);
  }

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h2 className="page-title">Reports</h2>
          <p className="page-subtitle">{isRadiologist ? "Reports for your assigned studies." : isCentre ? "Released reports for your centre." : "All reports across the platform."}</p>
        </div>
        <button className="btn" onClick={load}>Refresh</button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body">
          <div className="row" style={{ gap: 12, flexWrap: "wrap" }}>
            <div className="field" style={{ flex: 2, minWidth: 240 }}>
              <label className="label">Search</label>
              <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Report id, accession, patient, radiologist..." />
            </div>
            <div className="field" style={{ flex: 1, minWidth: 160 }}>
              <label className="label">Status</label>
              <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                {STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s || "All"}</option>))}
              </select>
            </div>
            <div className="field" style={{ alignSelf: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => { setSearch(""); setStatusFilter(""); }}>Reset</button>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Reports</div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (<div style={{ padding: 16 }} className="text-muted">Loading...</div>) : rows.length === 0 ? (<div style={{ padding: 16 }} className="text-muted">No reports.</div>) : (
            <div style={{ overflowX: "auto" }}>
              <table className="table">
                <thead><tr>
                  <th style={{ width: 60 }}>ID</th>
                  <th style={{ width: 70 }}>Study</th>
                  <th style={{ width: 120 }}>Accession</th>
                  <th>Patient</th>
                  <th>Radiologist</th>
                  <th style={{ width: 110 }}>Status</th>
                  <th style={{ width: 170 }}>Finalized</th>
                  <th style={{ width: 170 }}>Released</th>
                  <th style={{ width: 110 }}>Actions</th>
                </tr></thead>
                <tbody>
                  {rows.map((r) => {
                    const w = worklistByStudy.get(r.study_id);
                    return (
                      <tr key={r.id}>
                        <td>{r.id}</td>
                        <td>{r.study_id}</td>
                        <td className="mono">{w?.accession_number || "-"}</td>
                        <td>{w?.patient_name || "-"}</td>
                        <td>{r.radiologist_name || "-"}</td>
                        <td><span className={statusBadgeClass(r.status)}>{r.status}</span></td>
                        <td>{fmt(r.finalized_at)}</td>
                        <td>{fmt(r.released_at)}</td>
                        <td><button className="btn btn-primary" onClick={() => handleOpen(r)} disabled={!w}>Open</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
     {openStudy && (
  <ReportModal 
    patientId={openStudy.patient_id} 
    patientName={openStudy.patient_name} 
    onClose={() => setOpenStudy(null)} 
    onSuccess={load} 
  />
)}
    </div>
  );
}
