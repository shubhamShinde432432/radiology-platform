import { useState, forwardRef, useImperativeHandle, useEffect } from 'react';
import { getToken, API_BASE_URL } from '../api/client';
import { getReportTemplate } from './reportTemplates';

export interface DoctorReportModalRef {
  getData: () => { findings: string; impression: string };
}

interface Props {
  patientName: string;
  studyId: number;
  bodyPart?: string | null;
  initialFindings?: string;
  initialImpression?: string;
}

const DoctorReportModal = forwardRef<DoctorReportModalRef, Props>(
  ({ patientName, studyId, bodyPart, initialFindings, initialImpression }, ref) => {
    const [findings, setFindings] = useState('');
    const [impression, setImpression] = useState('');
    const [loading, setLoading] = useState(true);

    // Load existing report — if none and no initial text, apply template
    useEffect(() => {
      const token = getToken();
      fetch(`${API_BASE_URL}/api/reports?t=${new Date().getTime()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
        .then(res => res.json())
        .then(data => {
          const existing = Array.isArray(data)
            ? data.find((r: any) => r.study_id === studyId)
            : null;

          if (existing) {
            // 3) a — keep existing content
            setFindings(existing.findings || '');
            setImpression(existing.impression || '');
          } else if (initialFindings || initialImpression) {
            setFindings(initialFindings || '');
            setImpression(initialImpression || '');
          } else {
            // 2) a — no template => empty fields
            const tpl = getReportTemplate(bodyPart);
            if (tpl) {
              setFindings(tpl.findings);
              setImpression(tpl.impression);
            }
          }
        })
        .catch(() => {
          const tpl = getReportTemplate(bodyPart);
          if (tpl) {
            setFindings(tpl.findings);
            setImpression(tpl.impression);
          }
        })
        .finally(() => setLoading(false));
    }, [studyId, bodyPart, initialFindings, initialImpression]);

    useImperativeHandle(ref, () => ({
      getData: () => ({ findings, impression })
    }));

    if (loading) {
      return <div style={{ padding: 20 }}>Loading report...</div>;
    }

    return (
      <div style={{ padding: '10px 0' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="label">Findings</label>
            <textarea
              className="input"
              required
              rows={8}
              value={findings}
              onChange={(e) => setFindings(e.target.value)}
              placeholder="Enter clinical findings..."
            />
          </div>
          <div>
            <label className="label">Impression</label>
            <textarea
              className="input"
              required
              rows={4}
              value={impression}
              onChange={(e) => setImpression(e.target.value)}
              placeholder="Enter impression..."
            />
          </div>
        </div>
      </div>
    );
  }
);

export default DoctorReportModal;