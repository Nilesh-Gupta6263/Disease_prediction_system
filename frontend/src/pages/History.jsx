
import { ArrowLeft, ClipboardList } from "lucide-react";

import ErrorMessage from "../components/ErrorMessage.jsx";
import HistoryList from "../components/HistoryList.jsx";

export default function History({
  history,
  loading,
  error,
  retry,
  deleteHistory,
  hasCurrentResult,
  onReturnToResult,
}) {
  return (
    <main className="page-container page-content">

      {/* Page Heading */}
      <div className="history-page-heading">

        <div className="page-title-row">
          <div>
            <span className="eyebrow">
              YOUR PREVIOUS CHECKS
            </span>

            <h1>My History</h1>

            <p className="page-intro">
              Review your saved symptom patterns and model estimates.
            </p>
          </div>

          {/* <span className="page-icon">
            <ClipboardList size={23} aria-hidden="true" />
          </span> */}
        </div>

        {/* Return to Current Result Button */}
        {hasCurrentResult && (
          <button
            className="button button-secondary history-return-button"
            type="button"
            onClick={onReturnToResult}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Current Result
          </button>
        )}

      </div>

      {/* Error Message */}
      {error && (
        <ErrorMessage
          message={error}
          actionLabel="Retry"
          onAction={retry}
        />
      )}

      {/* History List */}
      <HistoryList
        history={history}
        loading={loading}
        deleteHistory={deleteHistory}
      />

    </main>
  );
}
