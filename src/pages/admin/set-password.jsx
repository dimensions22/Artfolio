import { useState } from "react";
import { ArrowRight, KeyRound } from "lucide-react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../auth/auth-context";

function AdminPasswordSetup() {
  const { loading, session, needsPasswordSetup, setPassword } = useAuth();
  const [password, setPasswordValue] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (loading) return <div className="admin-auth-loading" role="status">Checking your invitation…</div>;
  if (!session) return <Navigate to="/admin/login" replace />;
  if (!needsPasswordSetup) return <Navigate to="/admin" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await setPassword(password);
    } catch (passwordError) {
      setError(passwordError.message || "Could not save your password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-password-title">
        <div className="admin-login-brand"><span className="brand-icon">A</span><span>Artfolio</span></div>
        <div className="admin-login-lock"><KeyRound size={19} /></div>
        <p className="eyebrow">ONE LAST STEP</p>
        <h1 id="admin-password-title">Create your password</h1>
        <p className="admin-login-intro">Choose a password for your private dashboard account.</p>
        <form className="admin-login-form" onSubmit={handleSubmit}>
          <label>Password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPasswordValue(event.target.value)} /></label>
          <label>Confirm password<input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
          {error && <p className="admin-login-error" role="alert">{error}</p>}
          <button className="admin-login-submit" type="submit" disabled={submitting}>
            {submitting ? "Saving password…" : "Save password"}<ArrowRight size={16} />
          </button>
        </form>
      </section>
    </main>
  );
}

export default AdminPasswordSetup;
