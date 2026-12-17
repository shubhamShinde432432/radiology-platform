import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

interface DashboardData {
  total_patients: number;
  total_studies: number;
  pending_studies: number;
  assigned_studies: number;
  reporting: number;
  finalized_reports: number;
  delivered_reports: number;
  pending_invoices: number;
  paid_invoices: number;
  active_radiologists: number;
  active_diagnostic_centres: number;
  recent_studies?: any[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<DashboardData>("/api/dashboard");
      setData(res);
    } catch (e: any) {
      setError(e.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return <div className="page" style={{ padding: 20 }}>Loading dashboard...</div>;
  }

  if (error || !data) {
    return (
      <div className="page" style={{ padding: 20 }}>
        <div className="alert alert-error">{error || "Failed to load data"}</div>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }

  const recentStudies = Array.isArray(data.recent_studies) ? data.recent_studies : [];

  return (
    <div className="page" style={{ padding: 20 }}>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h2 className="page-title">Dashboard</h2>
          <p className="page-subtitle">Platform overview</p>
        </div>
        <button className="btn btn-ghost" onClick={loadData}>Refresh</button>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: 16,
        marginBottom: 24
      }}>
        <StatCard title="Total Patients" value={data.total_patients ?? 0} />
        <StatCard title="Total Studies" value={data.total_studies ?? 0} />
        <StatCard title="Pending Studies" value={data.pending_studies ?? 0} />
        <StatCard title="Assigned Studies" value={data.assigned_studies ?? 0} />
        <StatCard title="Reporting" value={data.reporting ?? 0} />
        <StatCard title="Finalized Reports" value={data.finalized_reports ?? 0} />
        <StatCard title="Delivered Reports" value={data.delivered_reports ?? 0} />
        <StatCard title="Pending Invoices" value={data.pending_invoices ?? 0} />
        <StatCard title="Paid Invoices" value={data.paid_invoices ?? 0} />
        <StatCard title="Active Radiologists" value={data.active_radiologists ?? 0} />
        <StatCard title="Active Diagnostic Centres" value={data.active_diagnostic_centres ?? 0} />
      </div>

      <div className="card">
        <div className="card-header">Recent Studies</div>
        <div className="card-body" style={{ padding: 0 }}>
          {recentStudies.length === 0 ? (
            <div style={{ padding: 16 }} className="text-muted">No studies yet.</div>
          ) : (
            <table className="table" style={{ width: '100%', fontSize: '13px' }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Accession</th>
                  <th>Patient</th>
                  <th>Modality</th>
                  <th>Status</th>
                  <th>Radiologist</th>
                </tr>
              </thead>
              <tbody>
                {recentStudies.map((s: any) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>{s.accession_number || "-"}</td>
                    <td>{s.patient_name || "-"}</td>
                    <td>{s.modality || "-"}</td>
                    <td>
                      <span style={{
                        padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 'bold',
                        backgroundColor: s.status === 'PENDING' ? '#fef3c7' : '#d1fae5',
                        color: s.status === 'PENDING' ? '#b45309' : '#065f46'
                      }}>
                        {s.status || "PENDING"}
                      </span>
                    </td>
                    <td>{s.radiologist_name || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ fontSize: 13, color: '#6b7280', fontWeight: 500 }}>{title}</span>
      <span style={{ fontSize: 28, fontWeight: 'bold', color: '#111827' }}>{value}</span>
    </div>
  );
}