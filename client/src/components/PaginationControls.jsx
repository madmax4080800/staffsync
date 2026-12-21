import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const PaginationControls = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.total === 0) return null;

  const { page, limit, total, totalPages } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div
      className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-3"
      style={{ borderTop: '1px solid var(--ss-border)' }}
    >
      <span style={{ fontSize: '0.82rem', color: 'var(--ss-text-secondary)' }}>
        Showing <strong style={{ color: 'var(--ss-text)' }}>{start}–{end}</strong> of{' '}
        <strong style={{ color: 'var(--ss-text)' }}>{total}</strong> records
      </span>

      <div className="d-flex align-items-center gap-2">
        <button
          type="button"
          className="btn btn-sm btn-ss-ghost d-inline-flex align-items-center gap-1"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={15} /> Prev
        </button>
        <span
          className="px-2"
          style={{ fontSize: '0.82rem', color: 'var(--ss-text-secondary)', fontVariantNumeric: 'tabular-nums' }}
        >
          Page {page} / {totalPages}
        </span>
        <button
          type="button"
          className="btn btn-sm btn-ss-ghost d-inline-flex align-items-center gap-1"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};

export default PaginationControls;
