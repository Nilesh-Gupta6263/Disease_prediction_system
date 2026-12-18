import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, LogIn } from "lucide-react";
import ErrorMessage from "../components/ErrorMessage.jsx";

export default function Login({ onLogin, onNavigate }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onLogin(username.trim(), password);
    } catch (requestError) {
      setError(requestError.message || "We couldn’t sign you in. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-container auth-page">
      <section className="surface-card auth-card" aria-labelledby="login-title">
        <span className="auth-icon"><LockKeyhole size={21} aria-hidden="true" /></span>
        <span className="eyebrow">WELCOME BACK</span>
        <h1 id="login-title">Sign in to DiseaseAI</h1>
        <p className="auth-intro">Sign in to estimate symptoms and view your private prediction history.</p>
        <ErrorMessage message={error} />
        <form className="auth-form" onSubmit={submit}>
          <label className="auth-field"><span>Username</span><input autoComplete="username" required maxLength={150} value={username} onChange={(event) => setUsername(event.target.value)} /></label>
          <label className="auth-field"><span>Password</span><span className="auth-password-control"><input autoComplete="current-password" required type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? <><span className="button-spinner" aria-hidden="true" /> Signing in…</> : <>Sign in <LogIn size={16} aria-hidden="true" /></>}</button>
        </form>
        <p className="auth-switch">New here? <button type="button" onClick={() => onNavigate("register")}>Create an account</button></p>
      </section>
    </main>
  );
}
