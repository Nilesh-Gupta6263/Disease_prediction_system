import { LogOut, Mail, UserRound } from "lucide-react";
import ErrorMessage from "../components/ErrorMessage.jsx";

export default function Account({ user, onLogout, busy, error }) {
  return (
    <main className="page-container page-content">
      <div className="page-title-row"><div><span className="eyebrow">ACCOUNT</span><h1>Your profile</h1><p className="page-intro">Manage your signed-in session.</p></div><span className="page-icon"><UserRound size={23} aria-hidden="true" /></span></div>
      <section className="surface-card account-card">
        <div className="account-avatar"><UserRound size={24} aria-hidden="true" /></div>
        <div className="account-details"><h2>{user?.username}</h2><p><Mail size={15} aria-hidden="true" /> {user?.email || "No email on file"}</p></div>
        <button className="button button-secondary account-logout" type="button" onClick={onLogout} disabled={busy}>{busy ? <><span className="button-spinner" aria-hidden="true" /> Signing out…</> : <><LogOut size={16} aria-hidden="true" /> Sign out</>}</button>
      </section>
      <ErrorMessage message={error} />
    </main>
  );
}
