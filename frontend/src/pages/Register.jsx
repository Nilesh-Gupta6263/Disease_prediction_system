import { useState } from "react";
import { Eye, EyeOff, UserRoundPlus } from "lucide-react";
import ErrorMessage from "../components/ErrorMessage.jsx";

export default function Register({ onRegister, onNavigate }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== passwordConfirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onRegister({ username: username.trim(), email: email.trim(), password, password_confirm: passwordConfirm });
    } catch (requestError) {
      setError(requestError.message || "We couldn’t create your account. Please review the form and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-container auth-page">
      <section className="surface-card auth-card" aria-labelledby="register-title">
        <span className="auth-icon"><UserRoundPlus size={21} aria-hidden="true" /></span>
        <span className="eyebrow">CREATE YOUR ACCOUNT</span>
        <h1 id="register-title">Get started with DiseaseAI</h1>
        <p className="auth-intro">Your account keeps prediction history private to you.</p>
        <ErrorMessage message={error} />
        <form className="auth-form" onSubmit={submit}>
          <label className="auth-field"><span>Username</span><input autoComplete="username" required maxLength={150} value={username} onChange={(event) => setUsername(event.target.value)} /></label>
          <label className="auth-field"><span>Email</span><input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="auth-field"><span>Password</span><span className="auth-password-control"><input autoComplete="new-password" required minLength={8} type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" className="auth-password-toggle" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
          <label className="auth-field"><span>Confirm Password</span><input autoComplete="new-password" required type={showPassword ? "text" : "password"} value={passwordConfirm} onChange={(event) => setPasswordConfirm(event.target.value)} /></label>
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>{busy ? <><span className="button-spinner" aria-hidden="true" /> Creating account…</> : <>Create Account <UserRoundPlus size={16} aria-hidden="true" /></>}</button>
        </form>
        <p className="auth-switch">Already Registered? <button type="button" onClick={() => onNavigate("login")}>Sign In</button></p>
      </section>
    </main>
  );
}
