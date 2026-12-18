import { AlertCircle, RefreshCw, X } from "lucide-react";

export default function ErrorMessage({ message, actionLabel, onAction, onDismiss }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert">
      <AlertCircle size={18} aria-hidden="true" />
      <p>{message}</p>
      {actionLabel && onAction && <button className="alert-action" type="button" onClick={onAction}><RefreshCw size={14} aria-hidden="true" />{actionLabel}</button>}
      {onDismiss && <button className="icon-button alert-dismiss" type="button" aria-label="Dismiss message" onClick={onDismiss}><X size={16} aria-hidden="true" /></button>}
    </div>
  );
}