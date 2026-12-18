import { Search, X } from "lucide-react";

export default function SearchBar({ value, onChange, placeholder = "Search…", label = "Search" }) {
  return (
    <label className="search-control">
      <span className="sr-only">{label}</span><Search size={17} aria-hidden="true" />
      <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
      {value && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => onChange("")}><X size={15} aria-hidden="true" /></button>}
    </label>
  );
}