import { X } from 'lucide-react';

interface PatientHistoryModalProps {
  patientId: number | null;
  patientName: string;
  historyText?: string; // NEW PROP
  onClose: () => void;
}

export default function PatientHistoryModal({ patientId, patientName, historyText, onClose }: PatientHistoryModalProps) {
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
          <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>Patient History: {patientName}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>
        
        <div style={{ padding: '10px 0' }}>
          <h4 style={{ fontSize: '14px', fontWeight: 'bold', color: '#374151', marginBottom: '8px' }}>Clinical Notes:</h4>
          <p style={{ whiteSpace: 'pre-wrap', color: '#4b5563', backgroundColor: '#f9fafb', padding: '16px', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
            {historyText || "No clinical notes added for this patient."}
          </p>
        </div>
      </div>
    </div>
  );
}