import { useState } from "react";
import { ArrowLeft, ArrowRight, LockKeyhole } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../auth/auth-context";

function AdminLogin() {
  const { configured, loading, session, needsPasswordSetup, signIn } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const destination = location.state?.from?.pathname?.startsWith("/admin")
    ? location.state.from.pathname
    : "/admin";

  if (loading) return <div className="admin-auth-loading" role="status">Checking your session…</div>;
  if (session) return <Navigate to={needsPasswordSetup ? "/admin/set-password" : destination} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
    } catch (signInError) {
      setError(signInError.message || "Sign-in failed. Check your details and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-login-page">
      <Link className="admin-login-back" to="/"><ArrowLeft size={16} /> Back to portfolio</Link>
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <div className="admin-login-brand"><span className="brand-icon">A</span><span>Artfolio</span></div>
        <div className="admin-login-lock"><LockKeyhole size={19} /></div>
        <p className="eyebrow">PRIVATE WORKSPACE</p>
        <h1 id="admin-login-title">Dashboard sign in</h1>
        <p className="admin-login-intro">Sign in with your Artfolio dashboard account.</p>

        {!configured ? (
          <div className="admin-login-setup" role="status">
            <strong>Authentication needs setup</strong>
            <span>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> from your Supabase project to the local environment file, then restart the app.</span>
          </div>
        ) : (
          <form className="admin-login-form" onSubmit={handleSubmit}>
            <label>Email<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
            {error && <p className="admin-login-error" role="alert">{error}</p>}
            <button className="admin-login-submit" type="submit" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign in"}<ArrowRight size={16} />
            </button>
          </form>
        )}
      </section>
      <p className="admin-login-footnote">Only invited dashboard accounts can sign in.</p>
    </main>
  );
}

export default AdminLogin;
