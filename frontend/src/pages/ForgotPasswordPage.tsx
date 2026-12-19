import { useState } from "react";
import { apiRequest } from "../api/client";

export default function ForgotPasswordPage({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest("/api/auth/forgot-password", {
        method: "POST",
        body: { email: email.trim() },
        auth: false,
      });
      setSent(true);
    } catch (err) {
      alert("Failed to send reset email.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="center" style={{ minHeight: "100vh" }}>
      <div className="card" style={{ padding: 32, maxWidth: 400, width: "90%" }}>
        <h2 style={{ marginBottom: 16 }}>Forgot Password</h2>
        {sent ? (
          <div>
            <p>If an account with that email exists, a reset link has been sent.</p>
            <button className="btn btn-primary" onClick={onBack}>Back to Login</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label className="label">Email or Username</label>
              <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="row" style={{ justifyContent: "space-between", marginTop: 16 }}>
              <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>
              <button type="submit" className="btn btn-primary" disabled={sending}>
                {sending ? "Sending..." : "Send Reset Link"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}