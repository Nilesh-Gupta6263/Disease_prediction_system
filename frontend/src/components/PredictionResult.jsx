import { useState } from "react";
import { ArrowLeft, BadgeCheck, Brain, Check, ClipboardList, LoaderCircle, ShieldAlert, Sparkles } from "lucide-react";
import { api } from "../api.js";

function asList(value) {
  if (Array.isArray(value)) return value.map((item) => typeof item === "string" ? item : item?.label ?? item?.key ?? "").filter(Boolean);
  if (value && typeof value === "object") return Object.entries(value).filter(([, enabled]) => Boolean(enabled)).map(([key]) => key);
  return typeof value === "string" && value ? [value] : [];
}

function displayScore(score) {
  if (typeof score === "number" && Number.isFinite(score)) return score.toFixed(3);
  return score == null ? null : String(score);
}

export default function PredictionResult({ result, selectedSymptoms = [], onNewPrediction, onViewHistory }) {
  const [aiExplanation, setAiExplanation] = useState("");
  const [aiError, setAiError] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  if (!result) {
    return (
      <main className="page-container page-content result-page">
        <div className="surface-card empty-state">
          <span className="empty-icon"><Brain size={24} aria-hidden="true" /></span>
          <h1>No prediction to show</h1>
          <p>Start a symptom check to view the model result.</p>
          <div className="result-empty-actions">
            <button className="button button-primary result-primary-button" type="button" onClick={onNewPrediction}>Start symptom check</button>
            {onViewHistory && <button className="button button-secondary result-secondary-button" type="button" onClick={onViewHistory}>View history</button>}
          </div>
        </div>
      </main>
    );
  }

  const disease = result.prediction ?? result.disease ?? result.predicted_disease;
  const symptoms = asList(result.symptoms ?? selectedSymptoms);
  const candidates = Array.isArray(result.candidates) ? result.candidates : [];
  const topCandidate = candidates.find((candidate) => (candidate?.disease ?? candidate?.prediction) === disease);
  const topScore = displayScore(topCandidate?.score ?? result.score ?? result.confidence ?? result.model_confidence);
  const otherCandidates = candidates.filter((candidate) => (candidate?.disease ?? candidate?.prediction) !== disease);

  async function requestExplanation() {
    if (!disease || aiBusy) return;
    setAiBusy(true);
    setAiError("");
    try {
      const response = await api.explainPrediction(disease, symptoms);
      setAiExplanation(response.answer);
    } catch (error) {
      setAiError(error.message || "AI explanation is unavailable. Please try again.");
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <main className="page-container page-content result-page">
      <div className="result-toolbar">
        <button className="back-link" type="button" onClick={onNewPrediction}><ArrowLeft size={16} aria-hidden="true" /> Back to symptom checker</button>

        <div className="result-toolbar-actions">
          <button className="button button-secondary result-secondary-button" type="button" onClick={onViewHistory}><ClipboardList size={16} aria-hidden="true" /> View history</button>

          {/* <button className="button button-primary result-primary-button" type="button" onClick={onNewPrediction}>Check again <ArrowLeft className="flip-horizontal" size={16} aria-hidden="true" /></button> */}

        </div>
      </div>

      <section className="result-hero surface-card" aria-labelledby="result-title">
        <div className="result-hero-heading">
          <span className="result-icon"><BadgeCheck size={23} aria-hidden="true" /></span>
          <div>
            <span className="eyebrow">MODEL OUTPUT</span>
            <h1 id="result-title">Prediction result</h1>
          </div>
        </div>
        <div className="result-condition-block">
          <p className="result-label">Predicted condition</p>
          <p className="predicted-condition">{disease || "Result unavailable"}</p>
        </div>



        {topScore != null && (
          <div className="result-score-block" aria-label={`Model ranking score ${topScore}`}>
            <span className="result-score-label">Model ranking score</span>
            <strong className="result-score-value">{topScore}</strong>
            <span className="result-score-caption">Relative model score</span>
          </div>
        )}
        {(result.score_note || topScore != null) && <p className="score-note">{result.score_note || "Model scores are for ranking only; they are not calibrated probabilities or clinical confidence."}</p>}
      </section>



      <section className="surface-card ai-explanation-card" aria-labelledby="explanation-title">
        <div className="ai-explanation-heading">
          <span className="icon-tile icon-tile-teal"><Sparkles size={18} aria-hidden="true" /></span>
          <div><h2 id="explanation-title">Understand this result</h2><p>Ai can explain the label without changing or validating your model result.</p></div>
        </div>
        <button className="button button-secondary result-secondary-button" type="button" onClick={requestExplanation} disabled={aiBusy || !disease} aria-busy={aiBusy}>
          {aiBusy ? <><LoaderCircle className="loading-icon" size={16} /> Preparing explanation…</> : <>Explain with AI <Sparkles size={15} aria-hidden="true" /></>}
        </button>
        {aiError && <p className="ai-inline-error" role="alert">{aiError}</p>}
        {aiExplanation && <div className="ai-prediction-answer"><p>{aiExplanation}</p><small>AI-generated educational context only. It does not verify or change the model output.</small></div>}
      </section>

      <div className="result-detail-grid">
        <section className="surface-card result-detail-card" aria-labelledby="symptoms-considered-title">
          <div className="detail-card-heading">
            <span className="icon-tile"><Check size={18} aria-hidden="true" /></span>
            <div><h2 id="symptoms-considered-title">Symptoms considered</h2><p>Symptoms used for this model estimate</p></div>
          </div>
          {symptoms.length ? <div className="selected-chips">{symptoms.map((symptom) => <span className="selected-chip" key={symptom}>{symptom.replaceAll("_", " ")}</span>)}</div> : <p className="muted-copy">Symptom details were not included in the response.</p>}
        </section>

        {otherCandidates.length > 0 && (
          <section className="surface-card result-detail-card" aria-labelledby="other-rankings-title">
            <div className="detail-card-heading">
              <span className="icon-tile icon-tile-teal"><Brain size={18} aria-hidden="true" /></span>
              <div><h2 id="other-rankings-title">Other ranked conditions</h2><p>Additional labels ranked by the model</p></div>
            </div>
            <ol className="candidate-list">
              {otherCandidates.map((candidate, index) => {
                const label = candidate?.disease ?? candidate?.prediction ?? "Model suggestion";
                const score = displayScore(candidate?.score);
                return <li key={`${label}-${index}`}><span className="candidate-rank">{index + 2}</span><span className="candidate-name">{label}</span>{score != null && <span className="candidate-score" aria-label={`Model score ${score}`}>{score}</span>}</li>;
              })}
            </ol>
          </section>
        )}

        {/* {result.model_version && <section className="surface-card model-detail"><span className="model-detail-icon"><Brain size={17} aria-hidden="true" /></span><span>Model version</span><strong>{result.model_version}</strong></section>} */}
      </div>



      <div className="medical-disclaimer result-disclaimer"><ShieldAlert size={19} aria-hidden="true" /><p><strong>Model estimate only.</strong> This result is not a medical diagnosis and has not been clinically validated. It cannot confirm or rule out a condition. Consult a qualified healthcare professional and seek urgent care for severe or worsening symptoms.</p></div>
    </main>
  );
}
