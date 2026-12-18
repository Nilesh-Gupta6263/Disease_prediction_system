import { Activity, Info, LayoutDashboard, LogIn, LogOut, Menu, MessageCircle, Stethoscope, UserRound, UserRoundPlus, X } from "lucide-react";
import { useState } from "react";

const links = [
  { key: "home", label: "Overview", icon: LayoutDashboard },
  { key: "checker", label: "Symptom checker", icon: Stethoscope },
  { key: "ai", label: "AI Assistant", icon: MessageCircle },
  { key: "history", label: "My History", icon: Activity },
  { key: "about", label: "About", icon: Info },
];

export default function Navbar({ page, setPage, user, authLoading, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const activePage = page === "result" ? "checker" : page;

  function choosePage(nextPage) {
    setPage(nextPage);
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <div className="header-inner page-container">
        <button className="brand" type="button" onClick={() => choosePage("home")} aria-label="DiseaseAI home">
          <span className="brand-mark"><Activity size={20} aria-hidden="true" /></span><span className="brand-copy"><strong>DiseaseAI</strong><small>Symptom analysis</small></span>
        </button>
        <button className="menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="primary-navigation" aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        <nav className={`primary-navigation${menuOpen ? " is-open" : ""}`} id="primary-navigation" aria-label="Main navigation">
          {links.map(({ key, label, icon: Icon }) => <button type="button" className={`nav-link${activePage === key ? " is-active" : ""}`} key={key} onClick={() => choosePage(key)} aria-current={activePage === key ? "page" : undefined}><Icon size={16} aria-hidden="true" /><span>{label}</span></button>)}
          <span className="nav-auth-actions">
            {authLoading ? <span className="nav-session-status">Checking session…</span> : user ? <>
              <button type="button" className={`nav-link${page === "account" ? " is-active" : ""}`} onClick={() => choosePage("account")}><UserRound size={16} aria-hidden="true" /><span>Account</span></button>
              <button type="button" className="nav-link" onClick={() => { onLogout(); setMenuOpen(false); }}><LogOut size={16} aria-hidden="true" /><span>Sign out</span></button>
            </> : <>
              <button type="button" className={`nav-link${page === "login" ? " is-active" : ""}`} onClick={() => choosePage("login")}><LogIn size={16} aria-hidden="true" /><span>Sign in</span></button>
              <button type="button" className="nav-link nav-register-link" onClick={() => choosePage("register")}><UserRoundPlus size={16} aria-hidden="true" /><span>Create account</span></button>
            </>}
          </span>
        </nav>
      </div>
    </header>
  );
}

