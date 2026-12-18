import { Activity, ArrowDown, Brain, Database, MessageCircle, Server, ShieldCheck } from "lucide-react";

const architecture = [
  { icon: Activity, title: "React + Vite", detail: "Symptom selection and result screens" },
  { icon: Server, title: "Django REST API", detail: "Validates input and coordinates requests" },
  { icon: Brain, title: "Scikit-learn", detail: "Returns a ranked model estimate" },
  { icon: Database, title: "MySQL", detail: "Stores prediction history when configured" },
];

export default function About() {
  return (
    <main className="page-container page-content about-page">
      <div className="page-title-row"><div><span className="eyebrow">ABOUT THE SERVICE</span><h1>A clear workflow for symptom analysis</h1><p className="page-intro">The service connects symptom selection with a Django API, a machine-learning model, and prediction history.</p></div><span className="page-icon"><Activity size={23} aria-hidden="true" /></span></div>
      <section className="surface-card about-intro"><span className="icon-tile icon-tile-teal"><ShieldCheck size={21} aria-hidden="true" /></span><div><h2>How the service works</h2><p>Selected symptoms are validated by the service and processed by a trained model, which returns a ranked estimate. This system has not been clinically validated and must not be used to make healthcare decisions.</p></div></section>
      <section className="about-section"><div className="section-heading section-heading-left"><span className="eyebrow">SYSTEM ARCHITECTURE</span><h2>How the parts connect</h2><p>Each component has a distinct role in processing and presenting a result.</p></div>
        <div className="architecture-flow">{architecture.map(({ icon: Icon, title, detail }, index) => <div className="architecture-step-wrap" key={title}><article className="architecture-card"><span className="architecture-icon"><Icon size={20} aria-hidden="true" /></span><span className="architecture-index">0{index + 1}</span><h3>{title}</h3><p>{detail}</p></article>{index < architecture.length - 1 && <ArrowDown className="architecture-arrow" size={18} aria-hidden="true" />}</div>)}</div>
      </section>
      <section className="about-section"><div className="section-heading section-heading-left"><span className="eyebrow">REQUEST WORKFLOW</span><h2>From symptoms to history</h2></div><ol className="workflow-list"><li><span>1</span><div><strong>Load available symptoms</strong><p>The interface reads the current symptom list from the backend.</p></div></li><li><span>2</span><div><strong>Submit a symptom selection</strong><p>Django validates the request and asks the trained model for a ranked result.</p></div></li><li><span>3</span><div><strong>Review and revisit</strong><p>The result is displayed and the backend stores a history record.</p></div></li></ol></section>
      <section className="about-section ai-about-section"><div className="section-heading section-heading-left"><span className="eyebrow">OPTIONAL GENERATIVE AI</span><h2>Education beside the model estimate</h2><p>React sends health-awareness questions to Django, which securely calls FreeLLMAPI. Prediction explanations are separate and never alter or validate the classifier output.</p></div><article className="surface-card ai-about-card"><span className="icon-tile icon-tile-teal"><MessageCircle size={19} aria-hidden="true" /></span><div><h3>Privacy and limits</h3><p>Chat messages are held in the browser tab and sent to FreeLLMAPI through the backend for each response. This app does not store them in MySQL. Avoid identifying information. AI output may be wrong; seek care from a qualified professional.</p></div></article></section>
      <div className="medical-disclaimer"><ShieldCheck size={18} aria-hidden="true" /><p><strong>Important:</strong> Results are estimates, not medical diagnoses. They should never replace care or advice from a qualified healthcare professional.</p></div>
    </main>
  );
}

