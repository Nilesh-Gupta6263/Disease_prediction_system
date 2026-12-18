import { Activity, ShieldCheck } from "lucide-react";

export default function Footer({ onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="page-container footer-inner"><button className="footer-brand" type="button" onClick={() => onNavigate?.("home")}><span className="footer-mark"><Activity size={17} aria-hidden="true" /></span><span>DiseaseAI</span></button><p className="footer-note"><ShieldCheck size={15} aria-hidden="true" /> Estimates do not replace professional medical advice.</p></div>
    </footer>
  );
}