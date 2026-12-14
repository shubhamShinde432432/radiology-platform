import { useEffect, useState } from "react";
import { apiRequest, getStoredUser } from "../api/client";
import type { AuthUser } from "../api/auth";
import { AlertTriangle, Send } from "lucide-react";

interface EmergencyMessage {
  id: number;
  title: string;
  message: string;
  created_by_role: string;
  created_by_name: string;
  created_at: string;
}

export default function EmergencyPage() {
  const me = getStoredUser() as AuthUser | null;
  const [messages, setMessages] = useState<EmergencyMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const data = await apiRequest<EmergencyMessage[]>("/api/emergency");
      setMessages(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest("/api/emergency", {
        method: "POST",
        body: { title, message }
      });
      setTitle("");
      setMessage("");
      await load();
    } catch (err) {
      alert("Failed to send emergency message.");
    } finally {
      setSending(false);
    }
  }

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="page" style={{ padding: 20 }}>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h2 className="page-title" style={{ color: "#dc2626", display: "flex", alignItems: "center", gap: 8 }}>
            <AlertTriangle size={24} /> Emergency Messages
          </h2>
          <p className="page-subtitle">Broadcast urgent alerts to all users.</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">Send Emergency Message</div>
        <form className="card-body" onSubmit={handleSubmit}>
          <div className="field">
            <label className="label">Alert Title *</label>
            <input 
              className="input" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              placeholder="e.g., System Maintenance, Urgent Case Required"
              required 
            />
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label className="label">Message *</label>
            <textarea 
              className="input" 
              rows={3} 
              value={message} 
              onChange={(e) => setMessage(e.target.value)} 
              placeholder="Enter the emergency details here..."
              required 
            />
          </div>
          <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
            <button type="submit" className="btn btn-primary" disabled={sending} style={{ background: '#dc2626', borderColor: '#dc2626' }}>
              <Send size={16} style={{ marginRight: 6 }} /> {sending ? "Sending..." : "Broadcast Alert"}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">Message Board</div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <div style={{ padding: 16 }}>Loading...</div>
          ) : messages.length === 0 ? (
            <div style={{ padding: 16, color: '#6b7280' }}>No emergency messages broadcasted yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {messages.map((msg) => (
                <div key={msg.id} style={{ padding: 16, borderBottom: '1px solid #e5e7eb', borderLeft: '4px solid #dc2626', backgroundColor: '#fef2f2' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <h4 style={{ fontWeight: 'bold', color: '#991b1b', margin: 0 }}>{msg.title}</h4>
                    <span style={{ fontSize: 12, color: '#6b7280' }}>{formatDate(msg.created_at)}</span>
                  </div>
                  <p style={{ color: '#374151', margin: '8px 0', whiteSpace: 'pre-wrap' }}>{msg.message}</p>
                  <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>
                    Sent by: <strong>{msg.created_by_name}</strong> ({msg.created_by_role})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}