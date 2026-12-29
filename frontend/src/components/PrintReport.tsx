import { useEffect, useState } from 'react';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
import { getToken, API_BASE_URL } from '../api/client';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
import { Printer, X } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
interface PrintReportProps {
  patientId: number;
  onClose: () => void;
}

export default function PrintReport({ patientId, onClose }: PrintReportProps) {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!patientId) return;
    const token = getToken();

    fetch(`${API_BASE_URL}/api/reports?t=${new Date().getTime()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then(res => res.json())
      .then(data => {
        const found = data.find((r: any) => Number(r.patient_id) === Number(patientId));
        setReport(found);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [patientId]);

  if (!patientId) return null;
  if (loading) return <div style={{ padding: 50 }}>Generating Report...</div>;
  if (!report) return <div style={{ padding: 50 }}>No report found for this patient.</div>;

  const imgUrl = (url?: string | null) => {
    if (!url) return "";
    const cleaned = url.replace(/^https?:\/\/(127\.0\.0\.1|localhost):\d+/, "");
    return `${API_BASE_URL}${cleaned.startsWith("/") ? "" : "/"}${cleaned}`;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "-";
    const d = new Date(dateString);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: '#f3f4f6', zIndex: 3000, overflowY: 'auto', padding: '20px'
    }}>
      {/* Action Buttons */}
      <div style={{ maxWidth: '800px', margin: '0 auto 20px auto', display: 'flex', justifyContent: 'space-between' }}>
        <button onClick={onClose} className="btn btn-ghost" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <X size={18} /> Close
        </button>
        <button onClick={() => window.print()} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Printer size={18} /> Print Report
        </button>
      </div>

      {/* A4 PAPER START */}
      <div style={{
        maxWidth: '800px', margin: '0 auto', backgroundColor: 'white',
        padding: '40px 50px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
        fontFamily: 'Arial, sans-serif', color: '#000', minHeight: '1050px'
      }}>

        {/* LARGE BLANK HEADER SPACE */}
        <div style={{ height: '150px' }}></div>

        {/* PATIENT DETAILS TABLE â€” bordered */}
        <table style={{
          width: '100%', fontSize: '13px', marginBottom: '20px',
          borderCollapse: 'collapse', border: '1px solid #000'
        }}>
          <tbody>
            <tr>
              <td style={{ padding: '6px 8px', width: '18%', border: '1px solid #000' }}><strong>Patient Name :</strong></td>
              <td style={{ padding: '6px 8px', width: '32%', border: '1px solid #000' }}>{report.patient_name || "-"}</td>
              <td style={{ padding: '6px 8px', width: '18%', border: '1px solid #000' }}><strong>Patient ID :</strong></td>
              <td style={{ padding: '6px 8px', width: '32%', border: '1px solid #000' }}>{report.patient_mrn || "-"}</td>
            </tr>
            <tr>
              <td style={{ padding: '6px 8px', border: '1px solid #000' }}><strong>Age / Gender :</strong></td>
              <td style={{ padding: '6px 8px', border: '1px solid #000' }}>{report.patient_age ?? "-"} / {report.patient_gender || "-"}</td>
              <td style={{ padding: '6px 8px', border: '1px solid #000' }}><strong>Date :</strong></td>
              <td style={{ padding: '6px 8px', border: '1px solid #000' }}>{formatDate(report.finalized_at || report.created_at)}</td>
            </tr>
            <tr>
              <td style={{ padding: '6px 8px', border: '1px solid #000' }}><strong>Refd By :</strong></td>
              <td colSpan={3} style={{ padding: '6px 8px', border: '1px solid #000' }}>{report.patient_referring_doctor || "-"}</td>
            </tr>
            <tr>
              <td style={{ padding: '6px 8px', border: '1px solid #000' }}><strong>Study :</strong></td>
              <td colSpan={3} style={{ padding: '6px 8px', border: '1px solid #000' }}>{report.body_part || "-"}</td>
            </tr>
          </tbody>
        </table>

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 'bold', textDecoration: 'underline', marginBottom: '10px' }}>Findings:</h3>
          <p style={{ fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap', textAlign: 'justify' }}>
            {report.findings}
          </p>
        </div>

        <div style={{ marginBottom: '40px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 'bold', textDecoration: 'underline', marginBottom: '10px' }}>Impression:</h3>
          <p style={{ fontSize: '13px', lineHeight: '1.6', whiteSpace: 'pre-wrap', textAlign: 'justify' }}>
            {report.impression}
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '50px' }}>
          <div style={{ textAlign: 'center' }}>
            {report.radiologist_signature && (
              <img
                src={imgUrl(report.radiologist_signature)}
                alt="Signature"
                style={{ height: '60px', objectFit: 'contain', marginBottom: '5px' }}
              />
            )}
            <hr style={{ borderTop: '1px solid #000', margin: '5px 0' }} />
            <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>DR. {report.radiologist_name}</p>
            <p style={{ margin: 0, fontSize: '11px' }}>MBBS MD RADIODIAGNOSIS</p>
            <p style={{ margin: 0, fontSize: '11px' }}>Consultant Radiologist</p>
            <p style={{ margin: 0, fontSize: '11px', marginTop: '2px' }}>REG NO. {report.radiologist_registration || "G-00000"}</p>
          </div>
        </div>

        {/* FOOTER NOTE */}
        <div style={{ marginTop: '60px', borderTop: '1px solid #ccc', paddingTop: '10px' }}>
          <p style={{ fontSize: '9px', color: '#333', textAlign: 'justify', lineHeight: '1.4' }}>
            <strong>NOTE:</strong> This is an online interpretation of medical imaging based on clinical data, wherever available. Not for Medicolegal purpose. In case of any discrepancy please reinvestigate the patient.
          </p>
        </div>

      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          .page, .page * { visibility: visible; }
          .page { position: absolute; left: 0; top: 0; padding: 0 !important; background: white !important; }
          .btn { display: none !important; }
        }
      `}</style>
    </div>
  );
}
