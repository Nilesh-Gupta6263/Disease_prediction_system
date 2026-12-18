import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardList, Trash2 } from "lucide-react";
import HistoryItem from "./HistoryItem.jsx";
import Loading from "./Loading.jsx";

const PAGE_SIZE = 5;

export default function HistoryList({ history, loading, deleteHistory }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const cancelRef = useRef(null);

  useEffect(() => {
    if (pendingDelete) cancelRef.current?.focus();
  }, [pendingDelete]);

  const pageCount = Math.max(1, Math.ceil(history.length / PAGE_SIZE));
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const visibleHistory = history.slice(startIndex, startIndex + PAGE_SIZE);

  useEffect(() => {
    if (currentPage > pageCount) setCurrentPage(pageCount);
  }, [currentPage, pageCount]);

  async function confirmDelete() {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    setDeleteError("");
    const deleted = await deleteHistory(pendingDelete.id);
    setDeleting(false);
    if (deleted) setPendingDelete(null);
    else setDeleteError("The record could not be deleted. It is still in your history.");
  }

  if (loading) return <Loading label="Loading prediction history…" />;
  if (!history.length) return <div className="surface-card empty-state"><span className="empty-icon"><ClipboardList size={24} aria-hidden="true" /></span><h2>No prediction history yet</h2><p>When you complete a symptom check, its result will appear here.</p></div>;

  return (
    <>
      <div className="history-list-heading"><p><strong>{history.length}</strong> saved {history.length === 1 ? "record" : "records"}</p><span>Latest checks appear first</span></div>
      <div className="history-list">{visibleHistory.map((item, index) => <HistoryItem item={item} key={item.id ?? `${item.created_at}-${startIndex + index}`} onDelete={setPendingDelete} deleting={deleting} />)}</div>
      {pageCount > 1 && <nav className="history-pagination" aria-label="Prediction history pages">
        <span className="history-pagination-range">Showing {startIndex + 1}–{Math.min(startIndex + PAGE_SIZE, history.length)} of {history.length}</span>
        <div className="history-pagination-controls">
          <button className="button button-secondary history-page-button" type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={currentPage === 1} aria-label="Previous history page"><ChevronLeft size={16} aria-hidden="true" /><span>Previous</span></button>
          <span className="history-page-indicator">Page {currentPage} of {pageCount}</span>
          <button className="button button-secondary history-page-button" type="button" onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))} disabled={currentPage === pageCount} aria-label="Next history page"><span>Next</span><ChevronRight size={16} aria-hidden="true" /></button>
        </div>
      </nav>}
      {pendingDelete && <div className="dialog-backdrop"><section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title" aria-describedby="delete-dialog-description" onKeyDown={(event) => { if (event.key === "Escape" && !deleting) setPendingDelete(null); }}><span className="dialog-icon"><Trash2 size={20} aria-hidden="true" /></span><h2 id="delete-dialog-title">Delete this history record?</h2><p id="delete-dialog-description">This removes the saved prediction for <strong>{pendingDelete.prediction ?? pendingDelete.disease ?? pendingDelete.predicted_disease ?? "this condition"}</strong>. This action cannot be undone.</p>{deleteError && <p className="dialog-error" role="alert">{deleteError}</p>}<div className="dialog-actions"><button ref={cancelRef} className="button button-secondary" type="button" onClick={() => setPendingDelete(null)} disabled={deleting}>Keep record</button><button className="button button-danger" type="button" onClick={confirmDelete} disabled={deleting}>{deleting ? "Deleting…" : "Delete record"}</button></div></section></div>}
    </>
  );
}
