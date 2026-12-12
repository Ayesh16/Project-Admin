// Previous / "Page 2 of 5" / Next. The parent decides what changing page means
// (usually updating ?page= in the URL).
export default function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button className="btn btn--outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← Previous
      </button>
      <span aria-current="page">
        Page {page} of {totalPages}
      </span>
      <button className="btn btn--outline" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next →
      </button>
    </nav>
  );
}
