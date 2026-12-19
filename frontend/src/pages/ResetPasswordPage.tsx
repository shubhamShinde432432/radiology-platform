import { useState } from "react";
import { apiRequest } from "../api/client";

export default function ResetPasswordPage({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const token = new URLSearchParams(window.location.search).get("token") || "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest("/api/auth/reset-password", {
        method: "POST",
        body: { token, new_password: password },
        auth: false,
      });
      alert("Password reset successfully. Please log in.");
      onDone();
    } catch (err: any) {
      // Safely extract error detail — ApiError has .detail, fetch errors have .message
      const msg =
        err?.detail ||
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to reset password.";
      setError(typeof msg === "string" ? msg : JSON.stringify(msg));
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <div className="center" style={{ minHeight: "100vh" }}>
        <div className="card" style={{ padding: 32 }}>
          <p>Invalid or missing reset token.</p>
          <button className="btn btn-primary" onClick={onDone}>Back to Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="center" style={{ minHeight: "100vh" }}>
      <div className="card" style={{ padding: 32, maxWidth: 400, width: "90%" }}>
        <h2 style={{ marginBottom: 16 }}>Reset Password</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label className="label">New Password</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={5}
            />
          </div>
          <div className="field">
            <label className="label">Confirm Password</label>
            <input
              className="input"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={5}
            />
          </div>
          <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Resetting..." : "Reset Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}