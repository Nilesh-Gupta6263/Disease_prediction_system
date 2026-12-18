import { SearchX } from "lucide-react";
import SearchBar from "./SearchBar.jsx";

function getKey(item) {
  return typeof item === "string" ? item : item?.key ?? item?.name ?? item?.label ?? "";
}

function getLabel(item) {
  return typeof item === "string" ? item : item?.label ?? item?.name ?? item?.key ?? "";
}

export default function SymptomSelector({ features, chosen, toggleSymptom, query, setQuery }) {
  const filtered = features.filter((item) => `${getKey(item)} ${getLabel(item)}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="symptom-selector">
      <SearchBar value={query} onChange={setQuery} placeholder="Search available symptoms" label="Search available symptoms" />
      {features.length === 0 ? <div className="empty-inline"><SearchX size={19} aria-hidden="true" /><p>No symptoms are currently available from the service.</p></div> : filtered.length === 0 ? <div className="empty-inline"><SearchX size={19} aria-hidden="true" /><p>No symptoms match “{query}”. Try a different search.</p></div> : (
        <fieldset className="symptom-fieldset"><legend className="sr-only">Select symptoms</legend><div className="symptom-grid">
          {filtered.map((item) => {
            const key = getKey(item);
            const label = getLabel(item);
            const selected = chosen.includes(key);
            return <label className={`symptom-option${selected ? " is-selected" : ""}`} key={key}><input type="checkbox" value={key} checked={selected} onChange={() => toggleSymptom(key)} /><span className="custom-check" aria-hidden="true">{selected ? "✓" : ""}</span><span>{label}</span></label>;
          })}
        </div></fieldset>
      )}
    </div>
  );
}