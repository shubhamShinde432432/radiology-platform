import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

interface Stats {
  centres: { name: string; patient_count: number }[];
  doctors: { name: string; study_count: number; patient_count: number }[];
  priority: { urgent: number; routine: number };
}

export default function BillingPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<Stats>("/api/billing-stats")
      .then(data => {
        if (data && data.centres && data.doctors && data.priority) {
          setStats(data);
        } else {
          setError("Invalid statistics data received.");
        }
      })
      .catch(err => {
        console.error(err);
        setError(err.message || "Failed to load statistics.");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page" style={{ padding: 20 }}>Loading statistics...</div>;
  if (error || !stats) return (
    <div className="page" style={{ padding: 20 }}>
      <div className="alert alert-error">{error || "No data available."}</div>
    </div>
  );

  const monthName = new Date().toLocaleString('en-GB', { month: 'long', year: 'numeric' });

  return (
    <div className="page" style={{ padding: 20 }}>
      <h2 className="page-title">Billing & Statistics</h2>
      <p className="page-subtitle">Monthly overview ({monthName}) — resets on the 1st of each month.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 24 }}>
        <div className="card" style={{ padding: 16 }}>
          <span style={{ fontSize: 13, color: '#6b7280' }}>Urgent Cases</span>
          <h3 style={{ fontSize: 28, fontWeight: 'bold', color: '#dc2626', margin: 4 }}>{stats.priority.urgent}</h3>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <span style={{ fontSize: 13, color: '#6b7280' }}>Routine Cases</span>
          <h3 style={{ fontSize: 28, fontWeight: 'bold', color: '#4b5563', margin: 4 }}>{stats.priority.routine}</h3>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">Patients Sent by Diagnostic Centre (This Month)</div>
        <div className="card-body" style={{ padding: 0 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Diagnostic Centre</th>
                <th>Total Patients</th>
              </tr>
            </thead>
            <tbody>
              {stats.centres.map((c, i) => (
                <tr key={i}>
                  <td>{c.name}</td>
                  <td style={{ fontWeight: 'bold' }}>{c.patient_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header">Patients Treated by Doctor (This Month)</div>
        <div className="card-body" style={{ padding: 0 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Doctor (Radiologist)</th>
                <th>Studies Assigned</th>
                <th>Unique Patients Treated</th>
              </tr>
            </thead>
            <tbody>
              {stats.doctors.map((d, i) => (
                <tr key={i}>
                  <td>{d.name}</td>
                  <td>{d.study_count}</td>
                  <td style={{ fontWeight: 'bold' }}>{d.patient_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}