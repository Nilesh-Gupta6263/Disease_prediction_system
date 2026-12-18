import { useMemo } from "react";
import { ArrowRight, Check, RotateCcw, ShieldCheck } from "lucide-react";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Loading from "../components/Loading.jsx";
import SymptomSelector from "../components/SymptomSelector.jsx";

function symptomKey(item) {
  return typeof item === "string" ? item : item?.key ?? item?.name ?? item?.label ?? "";
}

function symptomLabel(item) {
  return typeof item === "string" ? item : item?.label ?? item?.name ?? item?.key ?? "";
}

export default function SymptomChecker({ features, symptomsLoading, symptomsError, retrySymptoms, chosen, query, setQuery, toggleSymptom, clearSelection, predict, busy, authLoading, predictionError }) {
  const labels = useMemo(() => new Map(features.map((item) => [symptomKey(item), symptomLabel(item)])), [features]);

  return (
    <main className="page-container page-content symptom-checker-page">
      <div className="page-title-row"><div><span className="eyebrow">AI-ASSISTED SYMPTOM ANALYSIS</span><h1>Symptom Checker</h1><p className="page-intro">Select symptoms from the available list to receive a model estimate This is not a medical diagnosis.</p></div><span className="page-icon"><ShieldCheck size={23} aria-hidden="true" /></span></div>
      <ErrorMessage message={predictionError} />
      <div className="checker-layout">
        <section className="surface-card symptom-panel" aria-labelledby="symptom-list-title">
          <div className="panel-heading"><div><h2 id="symptom-list-title">Choose symptoms</h2><p>Search and select the symptoms that apply.</p></div><span className="count-badge">{chosen.length} selected</span></div>
          {symptomsLoading ? <Loading label="Loading available symptoms…" /> : symptomsError ? <ErrorMessage message={symptomsError} actionLabel="Retry" onAction={retrySymptoms} /> : (
            <SymptomSelector features={features} chosen={chosen} query={query} setQuery={setQuery} toggleSymptom={toggleSymptom} />
          )}
          <div className="panel-footnote"><ShieldCheck size={15} aria-hidden="true" /><span>Only symptoms returned by the backend are selectable.</span></div>
        </section>

        <aside className="surface-card selection-panel" aria-labelledby="selection-title">
          <div className="selection-heading"><div><h2 id="selection-title">Your selection</h2><p>Review before continuing</p></div><span className="selection-count">{chosen.length}</span></div>
          {chosen.length ? <div className="selected-chips" aria-live="polite">{chosen.map((symptom) => <span className="selected-chip" key={symptom}><Check size={13} aria-hidden="true" />{labels.get(symptom) || symptom}</span>)}</div> : <div className="selection-empty"><span className="selection-empty-icon"><Check size={18} aria-hidden="true" /></span><p>Your selected symptoms will appear here.</p></div>}
          <button className="button button-quiet clear-button" type="button" onClick={clearSelection} disabled={!chosen.length}><RotateCcw size={15} aria-hidden="true" /> Clear selection</button>
          <div className="selection-divider" />
          <p className="selection-guidance">The prediction endpoint requires at least two symptoms.</p>
          <button className="button button-primary predict-button" type="button" onClick={predict} disabled={busy || authLoading || symptomsLoading || chosen.length < 2} aria-busy={busy || authLoading}>
            {busy ? <><span className="button-spinner" aria-hidden="true" /> Analyzing symptoms…</> : authLoading ? <>Checking your session…</> : <>Get model estimate <ArrowRight size={16} aria-hidden="true" /></>}
          </button>
        </aside>
      </div>
    </main>
  );
}
