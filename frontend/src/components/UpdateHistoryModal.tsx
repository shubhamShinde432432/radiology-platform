import { useState } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../api/client';

interface UpdateHistoryModalProps {
  patientId: number;
  patientName: string;
  currentHistory: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function UpdateHistoryModal({ patientId, patientName, currentHistory, onClose, onSuccess }: UpdateHistoryModalProps) {
  const [history, setHistory] = useState(currentHistory || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      // Note: Ensure your backend has a PATCH endpoint for updating patient history.
      // If not, we can update it via a PUT request to /api/patients/{id}
      await apiRequest(`/api/patients/${patientId}`, {
        method: 'PATCH',
        body: { history }
      });
      onSuccess();
    } catch (err: any) {
      setError("Failed to update history. Ensure the backend allows updating patients.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000 }}>
      <div style={{ backgroundColor: 'white', borderRadius: '8px', width: '500px', maxWidth: '90%', padding: '24px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold' }}>Update History: {patientName}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
        </div>

        {error && <div style={{ color: 'red', marginBottom: 12, fontSize: 13 }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="label">Clinical Notes / History</label>
            <textarea
              className="input"
              rows={5}
              value={history}
              onChange={(e) => setHistory(e.target.value)}
              placeholder="Enter updated history here..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Updating..." : "Update History"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}