import { useEffect, useState, type FormEvent } from "react";
import { listRadiologists, type Radiologist } from "../api/radiologists";
import { getToken, API_BASE_URL, ApiError } from "../api/client";

export default function RadiologistsPage() {
  const [items, setItems] = useState<Radiologist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [registration, setRegistration] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setItems(await listRadiologists());
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setName("");
    setEmail("");
    setPhone("");
    setRegistration("");
    setUsername("");
    setPassword("");
    setSignatureFile(null);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setInfo(null);

    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      if (email) formData.append("email", email);
      if (phone) formData.append("phone", phone);
      if (registration) formData.append("registration_number", registration);
      formData.append("username", username.trim());
      formData.append("password", password);
      
      if (signatureFile) {
        formData.append("signature_file", signatureFile);
      }

      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/api/radiologists/with-user`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Failed to create radiologist.");
      }

      const res = await response.json();
      setInfo("Created radiologist '" + res.radiologist.name + "' with login '" + res.username + "'.");
      resetForm();
      setShowForm(false);
      await load();
    } catch (err: any) {
      setError(err.message || "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h2 className="page-title">Radiologists</h2>
          <p className="page-subtitle">Manage radiologist records and their logins.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? "Cancel" : "New Radiologist"}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {info && <div className="alert alert-success">{info}</div>}

      {showForm && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">Create Radiologist</div>
          <form className="card-body" onSubmit={handleCreate}>
            <div className="field">
              <label className="label">Name *</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="row" style={{ gap: 12 }}>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Email</label>
                <input
                  className="input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Phone</label>
                <input
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label className="label">Registration Number</label>
              <input
                className="input"
                value={registration}
                onChange={(e) => setRegistration(e.target.value)}
              />
            </div>

            {/* SIGNATURE UPLOAD */}
            <div className="field" style={{ marginTop: 12 }}>
              <label className="label">Doctor Signature (PNG/JPG)</label>
              <input 
                type="file" 
                className="input" 
                accept="image/png, image/jpeg"
                onChange={(e) => setSignatureFile(e.target.files ? e.target.files[0] : null)} 
                style={{ padding: '8px' }}
              />
              {signatureFile && <p style={{ fontSize: 12, color: '#16a34a', marginTop: 4 }}>Selected: {signatureFile.name}</p>}
            </div>

            <div
              style={{
                marginTop: 16,
                marginBottom: 12,
                borderTop: "1px solid var(--color-border)",
                paddingTop: 12,
                fontWeight: 600,
                color: "var(--color-text)",
              }}
            >
              Login credentials
            </div>

            <div className="row" style={{ gap: 12 }}>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Username *</label>
                <input
                  className="input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  minLength={3}
                  maxLength={100}
                />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Password *</label>
                <input
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={5}
                  maxLength={128}
                />
                <div className="text-small text-muted" style={{ marginTop: 4 }}>
                  Minimum 5 characters.
                </div>
              </div>
            </div>

            <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={
                  saving ||
                  !name.trim() ||
                  !username.trim() ||
                  password.length < 5
                }
              >
                {saving ? "Saving..." : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-header">All Radiologists</div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <div style={{ padding: 16 }} className="text-muted">
              Loading...
            </div>
          ) : items.length === 0 ? (
            <div style={{ padding: 16 }} className="text-muted">
              No radiologists yet.
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Reg. No.</th>
                  <th>Signature</th>
                  <th style={{ width: 90 }}>Active</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td>{r.name}</td>
                    <td>{r.email || "-"}</td>
                    <td>{r.phone || "-"}</td>
                    <td>{r.registration_number || "-"}</td>
                    <td>
                      {r.signature_url ? (
                        <img 
                          src={r.signature_url} 
                          alt="Sign" 
                          style={{ height: 30, objectFit: 'contain' }} 
                        />
                      ) : (
                        <span style={{ color: '#ef4444', fontSize: 12 }}>Not Uploaded</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={
                          "badge " +
                          (r.active ? "badge-success" : "badge-neutral")
                        }
                      >
                        {r.active ? "Active" : "Inactive"}
                      </span>
                    </td>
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