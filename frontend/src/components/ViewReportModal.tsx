import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface ViewReportModalProps {
  patientId: number | null;
  patientName: string;
  onClose: () => void;
}

export default function ViewReportModal({ patientId, patientName, onClose }: ViewReportModalProps) {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!patientId) return;
    
    setLoading(true);
    const token = localStorage.getItem('radiology_token');
    
    fetch(`http://127.0.0.1:8000/api/patients/${patientId}/report`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    })
      .then(res => {
        if (res.ok) return res.json();
        throw new Error("No report found");
      })
      .then(data => setReport(data))
      .catch(() => setReport(null))
      .finally(() => setLoading(false));
  }, [patientId]);

  if (!patientId) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex',
      alignItems: 'center', justifyContent: 'center', zIndex: 2000
    }}>
      <div style={{
        backgroundColor: 'white', borderRadius: '8px', width: '600px',
        maxWidth: '90%', padding: '24px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>Report: {patientName}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>

        {loading ? (
          <p>Loading report...</p>
        ) : !report ? (
          <p style={{ color: '#ef4444' }}>No report has been sent to this patient yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ backgroundColor: '#f3f4f6', padding: 12, borderRadius: 6 }}>
              <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Radiologist:</p>
              <p style={{ fontWeight: 'bold' }}>{report.radiologist_name}</p>
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 'bold', color: '#374151', marginBottom: 4 }}>Findings</p>
              <p style={{ whiteSpace: 'pre-wrap', color: '#4b5563' }}>{report.findings}</p>
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 'bold', color: '#374151', marginBottom: 4 }}>Impression</p>
              <p style={{ whiteSpace: 'pre-wrap', color: '#4b5563' }}>{report.impression}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}