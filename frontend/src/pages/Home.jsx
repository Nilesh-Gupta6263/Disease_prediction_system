import { Activity, ArrowRight, Brain, ClipboardList, ShieldCheck } from "lucide-react";

const features = [
  { icon: Activity, title: "Symptom analysis", text: "Select relevant symptoms to receive a structured analysis from the available model." },
  { icon: Brain, title: "Machine-learning estimate", text: "Review the model’s ranked estimate based on your selected symptoms." },
  { icon: ClipboardList, title: "Prediction history", text: "Review previous checks and remove individual records when needed." },
];

const steps = [
  { number: "01", title: "Select symptoms", text: "Search the available list and choose at least two symptoms." },
  { number: "02", title: "Request an estimate", text: "Your selection is checked before the model generates an estimate." },
  { number: "03", title: "Review the result", text: "Review the result and return to it later in your history." },
];

export default function Home({ onStart }) {
  return (
    <main className="home-page">
      <section className="hero-section page-container">
        <div className="hero-copy">
          <span className="eyebrow">AI-ASSISTED SYMPTOM ANALYSIS</span>
          <h1>Clearer insight into <span>symptom patterns.</span></h1>
          <p className="hero-description">Review symptom patterns through a streamlined analysis experience powered by a machine-learning model.</p>
          <div className="hero-actions">
            <button className="button button-primary button-large" type="button" onClick={onStart}>Start symptom check <ArrowRight size={17} aria-hidden="true" /></button>
            <a className="text-link" href="#how-it-works">How it works <ArrowRight size={15} aria-hidden="true" /></a>
          </div>
          <p className="hero-note"><ShieldCheck size={15} aria-hidden="true" /> For informational use only. This service does not diagnose or replace professional medical care.</p>
        </div>
        <aside className="hero-visual" aria-label="Symptom analysis workflow">
          <div className="hero-orbit hero-orbit-one" />
          <div className="hero-orbit hero-orbit-two" />
          <div className="hero-panel">
            <div className="hero-panel-top"><span className="icon-tile icon-tile-teal"><Activity size={20} aria-hidden="true" /></span><span className="status-pill"><span /> Model estimate</span></div>
            <p className="hero-panel-label">A clear, three-step process</p>
            <div className="workflow-row"><span className="workflow-icon"><Activity size={17} aria-hidden="true" /></span><div><strong>Selected symptoms</strong><small>Available symptoms</small></div><span className="workflow-check">01</span></div>
            <div className="workflow-connector" />
            <div className="workflow-row"><span className="workflow-icon"><Brain size={17} aria-hidden="true" /></span><div><strong>ML model</strong><small>Scikit-learn prediction service</small></div><span className="workflow-check">02</span></div>
            <div className="workflow-connector" />
            <div className="workflow-row"><span className="workflow-icon"><ClipboardList size={17} aria-hidden="true" /></span><div><strong>Result &amp; history</strong><small>Review the returned information</small></div><span className="workflow-check">03</span></div>
          </div>
          <span className="hero-decoration hero-decoration-top"><Activity size={19} aria-hidden="true" /></span>
          <span className="hero-decoration hero-decoration-bottom"><Brain size={20} aria-hidden="true" /></span>
        </aside>
      </section>

      <section className="section-block feature-section">
        <div className="page-container">
          <div className="section-heading"><span className="eyebrow">WHAT YOU CAN DO</span><h2>Symptom analysis, made straightforward</h2><p>Choose symptoms, review a model estimate, and revisit previous results.</p></div>
          <div className="feature-grid">
            {features.map(({ icon: Icon, title, text }) => <article className="feature-card" key={title}><span className="icon-tile"><Icon size={21} aria-hidden="true" /></span><h3>{title}</h3><p>{text}</p></article>)}
          </div>
        </div>
      </section>

      <section className="section-block process-section" id="how-it-works">
        <div className="page-container">
          <div className="section-heading"><span className="eyebrow">HOW IT WORKS</span><h2>Three steps, from selection to review</h2><p>Follow each step from symptom selection to result review.</p></div>
          <div className="steps-grid">{steps.map((step) => <article className="step-card" key={step.number}><span className="step-number">{step.number}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}</div>
          <div className="section-cta"><div><h3>Ready to explore the symptom checker?</h3><p>Choose from the current symptom list to begin.</p></div><button className="button button-primary" type="button" onClick={onStart}>Start symptom check <ArrowRight size={16} aria-hidden="true" /></button></div>
        </div>
      </section>
    </main>
  );
}