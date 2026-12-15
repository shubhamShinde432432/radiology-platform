import { useState, forwardRef, useImperativeHandle, useEffect } from 'react';
import { getToken, API_BASE_URL } from '../api/client';

export interface DoctorReportModalRef {
  getData: () => { findings: string; impression: string };
}

interface Props {
  patientName: string;
  studyId: number;
}

const DoctorReportModal = forwardRef<DoctorReportModalRef, Props>(({ patientName: _patientName, studyId }, ref) => {
  const [findings, setFindings] = useState('');
  const [impression, setImpression] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch existing report on load
  useEffect(() => {
    const token = getToken();
    fetch(`${API_BASE_URL}/api/reports?t=${new Date().getTime()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(res => res.json())
      .then(data => {
        const existing = data.find((r: any) => r.study_id === studyId);
        if (existing) {
          setFindings(existing.findings || '');
          setImpression(existing.impression || '');
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [studyId]);

  useImperativeHandle(ref, () => ({
    getData: () => ({ findings, impression })
  }));

  if (loading) return <div style={{ padding: 20 }}>Loading existing report...</div>;

  return (
    <div style={{ padding: '10px 0' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label className="label">Findings</label>
          <textarea className="input" required rows={4} value={findings} onChange={(e) => setFindings(e.target.value)} placeholder="Enter clinical findings..." />
        </div>
        <div>
          <label className="label">Impression</label>
          <textarea className="input" required rows={3} value={impression} onChange={(e) => setImpression(e.target.value)} placeholder="Enter impression..." />
        </div>
      </div>
    </div>
  );
});

export default DoctorReportModal;