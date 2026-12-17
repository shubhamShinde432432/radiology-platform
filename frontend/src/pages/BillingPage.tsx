import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

interface CentreStat {
  centre_id: number;
  name: string;
  patient_count: number;
  urgent: number;
  routine: number;
}

interface DoctorStat {
  doctor_id: number;
  name: string;
  study_count: number;
  patient_count: number;
  urgent: number;
  routine: number;
}

interface MonthData {
  month: string;
  centres: CentreStat[];
  doctors: DoctorStat[];
}

interface BillingStats {
  months: MonthData[];
}

export default function BillingPage() {
  const [stats, setStats] = useState<BillingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<BillingStats>("/api/billing-stats")
      .then(data => {
        if (data && Array.isArray(data.months)) setStats(data);
        else setError("Invalid statistics data received.");
      })
      .catch(err => setError(err.message || "Failed to load statistics."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page" style={{ padding: 20 }}>Loading statistics...</div>;
  if (error || !stats) return (
    <div className="page" style={{ padding: 20 }}>
      <div className="alert alert-error">{error || "No data available."}</div>
    </div>
  );

  if (stats.months.length === 0) {
    return (
      <div className="page" style={{ padding: 20 }}>
        <h2 className="page-title">Billing & Monthly Statistics</h2>
        <p className="page-subtitle">No records yet.</p>
      </div>
    );
  }

  return (
    <div className="page" style={{ padding: 20 }}>
      <h2 className="page-title">Billing & Monthly Statistics</h2>
      <p className="page-subtitle">Monthly records by Diagnostic Centre and Doctor — urgent vs routine.</p>

      {stats.months.map((m) => (
        <div key={m.month} style={{ marginBottom: 32 }}>
          <h3 style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>
            {m.month}
          </h3>

          {/* Centres */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">Diagnostic Centres — {m.month}</div>
            <div className="card-body" style={{ padding: 0 }}>
              {m.centres.length === 0 ? (
                <div style={{ padding: 16 }} className="text-muted">No centre records.</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Diagnostic Centre</th>
                      <th>Total Patients</th>
                      <th>Urgent</th>
                      <th>Routine</th>
                    </tr>
                  </thead>
                  <tbody>
                    {m.centres.map((c) => (
                      <tr key={c.centre_id}>
                        <td>{c.name}</td>
                        <td style={{ fontWeight: 'bold' }}>{c.patient_count}</td>
                        <td style={{ color: '#dc2626', fontWeight: 'bold' }}>{c.urgent}</td>
                        <td style={{ color: '#4b5563' }}>{c.routine}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Doctors */}
          <div className="card">
            <div className="card-header">Doctors — {m.month}</div>
            <div className="card-body" style={{ padding: 0 }}>
              {m.doctors.length === 0 ? (
                <div style={{ padding: 16 }} className="text-muted">No doctor records.</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Doctor (Radiologist)</th>
                      <th>Studies</th>
                      <th>Unique Patients</th>
                      <th>Urgent</th>
                      <th>Routine</th>
                    </tr>
                  </thead>
                  <tbody>
                    {m.doctors.map((d) => (
                      <tr key={d.doctor_id}>
                        <td>{d.name}</td>
                        <td>{d.study_count}</td>
                        <td style={{ fontWeight: 'bold' }}>{d.patient_count}</td>
                        <td style={{ color: '#dc2626', fontWeight: 'bold' }}>{d.urgent}</td>
                        <td style={{ color: '#4b5563' }}>{d.routine}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}