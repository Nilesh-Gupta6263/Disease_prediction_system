import { CalendarDays, Clock3, Trash2 } from "lucide-react";

function formatDate(value) {
  if (!value) return "Date not provided";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date not available" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function formatSymptoms(value) {
  if (Array.isArray(value)) return value.map((item) => typeof item === "string" ? item : item?.label ?? item?.key ?? "").filter(Boolean);
  if (value && typeof value === "object") return Object.entries(value).filter(([, enabled]) => Boolean(enabled)).map(([key]) => key);
  return typeof value === "string" && value ? [value] : [];
}

export default function HistoryItem({ item, onDelete, deleting }) {
  const disease = item.prediction ?? item.disease ?? item.predicted_disease ?? "Prediction";
  const symptoms = formatSymptoms(item.symptoms);
  return (
    <article className="history-card">
      <div className="history-card-heading"><span className="history-condition-icon"><Clock3 size={18} aria-hidden="true" /></span><div><p className="eyebrow">PREDICTION</p><h2>{disease}</h2></div><button className="button button-danger-quiet" type="button" onClick={() => onDelete(item)} disabled={deleting} aria-label={`Delete prediction for ${disease}`}><Trash2 size={16} aria-hidden="true" /><span>Delete</span></button></div>
      <div className="history-meta"><span><CalendarDays size={15} aria-hidden="true" />{formatDate(item.created_at)}</span>{item.model_version && <span>Model {item.model_version}</span>}</div>
      <div className="history-symptoms"><strong>Symptoms</strong>{symptoms.length ? <div className="selected-chips">{symptoms.map((symptom) => <span className="selected-chip" key={symptom}>{symptom}</span>)}</div> : <p className="muted-copy">No symptoms were saved for this record.</p>}</div>
    </article>
  );
}