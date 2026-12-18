import { LoaderCircle } from "lucide-react";

export default function Loading({ label = "Loading…", compact = false }) {
  return <div className={`loading-state${compact ? " loading-compact" : ""}`} role="status"><LoaderCircle className="loading-icon" size={20} aria-hidden="true" /><span>{label}</span></div>;
}