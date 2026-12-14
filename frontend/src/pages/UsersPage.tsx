import { useEffect, useState, type FormEvent } from "react";
import {
  listUsers,
  createUser,
  setUserActive,
  type AppUser,
  type UserRole,
} from "../api/users";
import {
  listCentres,
  type DiagnosticCentre,
} from "../api/centres";
import {
  listRadiologists,
  type Radiologist,
} from "../api/radiologists";
import { ApiError } from "../api/client";

export default function UsersPage() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [centres, setCentres] = useState<DiagnosticCentre[]>([]);
  const [radiologists, setRadiologists] = useState<Radiologist[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("DIAGNOSTIC_CENTRE");
  const [fullName, setFullName] = useState("");
  const [centreId, setCentreId] = useState<number | "">("");
  const [radiologistId, setRadiologistId] = useState<number | "">("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [u, c, r] = await Promise.all([
        listUsers(),
        listCentres(),
        listRadiologists(),
      ]);
      setUsers(u);
      setCentres(c);
      setRadiologists(r);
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
    setUsername("");
    setPassword("");
    setFullName("");
    setCentreId("");
    setRadiologistId("");
    setRole("DIAGNOSTIC_CENTRE");
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await createUser({
        username,
        password,
        role,
        full_name: fullName || null,
        diagnostic_centre_id:
          role === "DIAGNOSTIC_CENTRE" && centreId !== ""
            ? Number(centreId)
            : null,
        radiologist_id:
          role === "RADIOLOGIST" && radiologistId !== ""
            ? Number(radiologistId)
            : null,
      });
      resetForm();
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(u: AppUser) {
    try {
      await setUserActive(u.id, !u.active);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Failed to update.");
    }
  }

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h2 className="page-title">Users</h2>
          <p className="page-subtitle">Manage login accounts.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm((v) => !v)}
        >
          {showForm ? "Cancel" : "New User"}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {showForm && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">Create User</div>
          <form className="card-body" onSubmit={handleCreate}>
            <div className="row" style={{ gap: 12 }}>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Username *</label>
                <input
                  className="input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Password *</label>
                <input
                  className="input"
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="row" style={{ gap: 12 }}>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Role *</label>
                <select
                  className="select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                >
                  <option value="DIAGNOSTIC_CENTRE">DIAGNOSTIC_CENTRE</option>
                  <option value="RADIOLOGIST">RADIOLOGIST</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label className="label">Full Name</label>
                <input
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            </div>

            {role === "DIAGNOSTIC_CENTRE" && (
              <div className="field">
                <label className="label">Diagnostic Centre *</label>
                <select
                  className="select"
                  value={centreId}
                  onChange={(e) =>
                    setCentreId(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  required
                >
                  <option value="">-- select centre --</option>
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {role === "RADIOLOGIST" && (
              <div className="field">
                <label className="label">Radiologist *</label>
                <select
                  className="select"
                  value={radiologistId}
                  onChange={(e) =>
                    setRadiologistId(
                      e.target.value === "" ? "" : Number(e.target.value)
                    )
                  }
                  required
                >
                  <option value="">-- select radiologist --</option>
                  {radiologists.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="row" style={{ justifyContent: "flex-end" }}>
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
                disabled={saving || !username.trim() || password.length < 5}
              >
                {saving ? "Saving..." : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-header">All Users</div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <div style={{ padding: 16 }} className="text-muted">
              Loading...
            </div>
          ) : users.length === 0 ? (
            <div style={{ padding: 16 }} className="text-muted">
              No users yet.
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>ID</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Full Name</th>
                  <th>Centre</th>
                  <th>Radiologist</th>
                  <th style={{ width: 90 }}>Active</th>
                  <th style={{ width: 120 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>{u.username}</td>
                    <td>
                      <span className="badge badge-info">{u.role}</span>
                    </td>
                    <td>{u.full_name || "-"}</td>
                    <td>{u.diagnostic_centre_id ?? "-"}</td>
                    <td>{u.radiologist_id ?? "-"}</td>
                    <td>
                      <span
                        className={
                          "badge " +
                          (u.active ? "badge-success" : "badge-neutral")
                        }
                      >
                        {u.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost"
                        onClick={() => toggleActive(u)}
                      >
                        {u.active ? "Deactivate" : "Activate"}
                      </button>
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
