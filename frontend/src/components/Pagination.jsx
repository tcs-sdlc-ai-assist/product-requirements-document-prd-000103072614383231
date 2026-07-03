import PropTypes from 'prop-types';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page = 1, pageSize = 10, total = 0, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  const getVisiblePages = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      let start = Math.max(2, page - 1);
      let end = Math.min(totalPages - 1, page + 1);

      if (page <= 2) {
        end = 4;
      }
      if (page >= totalPages - 1) {
        start = totalPages - 3;
      }

      if (start > 2) {
        pages.push('start-ellipsis');
      }

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (end < totalPages - 1) {
        pages.push('end-ellipsis');
      }

      pages.push(totalPages);
    }

    return pages;
  };

  return (
    <nav aria-label="Pagination" className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onPageChange?.(page - 1)}
        disabled={!hasPrev}
        aria-label="Previous page"
        className="btn-ghost p-1.5 disabled:opacity-40"
      >
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>

      {getVisiblePages().map((p) => {
        if (typeof p === 'string') {
          return (
            <span
              key={p}
              className="flex h-8 w-8 items-center justify-center text-xs text-foreground-muted"
              aria-hidden="true"
            >
              …
            </span>
          );
        }

        const isActive = p === page;
        return (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange?.(p)}
            aria-current={isActive ? 'page' : undefined}
            className={clsx(
              'flex h-8 w-8 items-center justify-center rounded-md text-xs font-medium transition-colors duration-fast',
              isActive
                ? 'bg-primary-600 text-white dark:bg-primary-500'
                : 'text-foreground hover:bg-surface-raised'
            )}
          >
            {p}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => onPageChange?.(page + 1)}
        disabled={!hasNext}
        aria-label="Next page"
        className="btn-ghost p-1.5 disabled:opacity-40"
      >
        <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>

      <span className="ml-2 text-xs text-foreground-muted">
        Page {page} of {totalPages}
      </span>
    </nav>
  );
}

Pagination.propTypes = {
  page: PropTypes.number,
  pageSize: PropTypes.number,
  total: PropTypes.number,
  onPageChange: PropTypes.func,
};
