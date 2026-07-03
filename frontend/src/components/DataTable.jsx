import { useState, useMemo, useCallback } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import { ArrowUp, ArrowDown, AlertTriangle, Inbox, SearchX } from 'lucide-react';
import SearchBar from './SearchBar';
import Skeleton from './Skeleton';
import EmptyState from './EmptyState';

export default function DataTable({
  columns = [],
  data = [],
  loading = false,
  error,
  onRetry,
  searchable = false,
  searchPlaceholder = 'Search…',
  pagination = false,
  page = 1,
  pageSize = 10,
  total = 0,
  onPageChange,
  onPageSizeChange,
  onSort,
  sortKey,
  sortOrder,
  rowActions,
  onRowClick,
  emptyMessage = 'No data available',
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = useCallback((value) => {
    setSearchTerm(value);
    if (onPageChange) {
      onPageChange(1);
    }
  }, [onPageChange]);

  const filteredData = useMemo(() => {
    if (!searchable || !searchTerm.trim()) return data;
    const term = searchTerm.toLowerCase();
    return data.filter((row) =>
      columns.some((col) => {
        const val = row[col.key];
        return val != null && String(val).toLowerCase().includes(term);
      })
    );
  }, [data, searchable, searchTerm, columns]);

  const handleSort = useCallback(
    (key) => {
      if (!onSort) return;
      if (sortKey === key) {
        onSort(key, sortOrder === 'ascending' ? 'descending' : 'ascending');
      } else {
        onSort(key, 'ascending');
      }
    },
    [onSort, sortKey, sortOrder]
  );

  const totalItems = pagination ? total : filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const showStart = (page - 1) * pageSize + 1;
  const showEnd = Math.min(page * pageSize, totalItems);

  const hasColumns = columns.length > 0;
  const colCount = hasColumns ? columns.length + (rowActions ? 1 : 0) : 1;

  const getSortAriaSort = (col) => {
    if (!col.sortable) return undefined;
    if (sortKey !== col.key) return 'none';
    return sortOrder || 'none';
  };

  const renderSortIcon = (col) => {
    if (!col.sortable) return null;
    if (sortKey !== col.key) {
      return (
        <ArrowUp
          size={14}
          strokeWidth={1.5}
          className="ml-1 inline-block opacity-0 group-hover:opacity-40 transition-opacity duration-fast"
          aria-hidden="true"
        />
      );
    }
    return sortOrder === 'descending' ? (
      <ArrowDown
        size={14}
        strokeWidth={1.5}
        className="ml-1 inline-block text-foreground"
        aria-hidden="true"
      />
    ) : (
      <ArrowUp
        size={14}
        strokeWidth={1.5}
        className="ml-1 inline-block text-foreground"
        aria-hidden="true"
      />
    );
  };

  const renderSkeletonRows = () => {
    const rows = [];
    for (let i = 0; i < 6; i++) {
      rows.push(
        <tr key={`skeleton-${i}`}>
          {columns.map((col) => (
            <td key={col.key} className="px-4 py-3">
              <Skeleton variant="text" height="0.875rem" width={`${55 + Math.random() * 30}%`} />
            </td>
          ))}
          {rowActions && (
            <td className="px-4 py-3">
              <Skeleton variant="text" height="0.875rem" width="4rem" />
            </td>
          )}
        </tr>
      );
    }
    return rows;
  };

  const renderBody = () => {
    if (loading) {
      return renderSkeletonRows();
    }

    if (error) {
      return (
        <tr>
          <td colSpan={colCount} className="px-4 py-0">
            <EmptyState
              icon={AlertTriangle}
              message={typeof error === 'string' ? error : 'Something went wrong'}
              actionLabel={onRetry ? 'Retry' : undefined}
              onAction={onRetry}
            />
          </td>
        </tr>
      );
    }

    if (filteredData.length === 0 && searchTerm.trim()) {
      return (
        <tr>
          <td colSpan={colCount} className="px-4 py-0">
            <EmptyState
              icon={SearchX}
              message="No results match your search"
            />
          </td>
        </tr>
      );
    }

    if (filteredData.length === 0) {
      return (
        <tr>
          <td colSpan={colCount} className="px-4 py-0">
            <EmptyState
              icon={Inbox}
              message={emptyMessage}
            />
          </td>
        </tr>
      );
    }

    return filteredData.map((row, idx) => (
      <tr
        key={row.id ?? idx}
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        className={clsx(
          'border-b border-border last:border-b-0 transition-colors duration-fast',
          onRowClick && 'cursor-pointer hover:bg-surface-raised'
        )}
      >
        {columns.map((col) => (
          <td
            key={col.key}
            className="px-4 py-3 text-sm"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
          </td>
        ))}
        {rowActions && (
          <td className="px-4 py-3 text-sm text-right">
            {rowActions(row)}
          </td>
        )}
      </tr>
    ));
  };

  return (
    <div className="w-full">
      {searchable && (
        <div className="mb-4">
          <SearchBar
            value={searchTerm}
            onChange={handleSearch}
            placeholder={searchPlaceholder}
            className="max-w-xs"
          />
        </div>
      )}

      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full text-left" style={{ fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr className="border-b border-border bg-surface-raised">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={getSortAriaSort(col)}
                  className={clsx(
                    'px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted',
                    col.sortable && 'cursor-pointer select-none group'
                  )}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                >
                  <span className="inline-flex items-center">
                    {col.label}
                    {renderSortIcon(col)}
                  </span>
                </th>
              ))}
              {rowActions && (
                <th
                  scope="col"
                  className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted text-right"
                >
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="bg-surface">
            {renderBody()}
          </tbody>
        </table>
      </div>

      {pagination && !loading && !error && filteredData.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-foreground-muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
            Showing {showStart}–{showEnd} of {totalItems}
          </p>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-foreground-muted">
              Rows per page
              <select
                value={pageSize}
                onChange={(e) => {
                  onPageSizeChange?.(Number(e.target.value));
                  onPageChange?.(1);
                }}
                className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onPageChange?.(page - 1)}
                disabled={page <= 1}
                aria-label="Previous page"
                className="btn-ghost px-2 py-1 text-xs disabled:opacity-40"
              >
                Prev
              </button>
              <span className="px-2 text-xs text-foreground-muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => onPageChange?.(page + 1)}
                disabled={page >= totalPages}
                aria-label="Next page"
                className="btn-ghost px-2 py-1 text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

DataTable.propTypes = {
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      sortable: PropTypes.bool,
      render: PropTypes.func,
    })
  ),
  data: PropTypes.array,
  loading: PropTypes.bool,
  error: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]),
  onRetry: PropTypes.func,
  searchable: PropTypes.bool,
  searchPlaceholder: PropTypes.string,
  pagination: PropTypes.bool,
  page: PropTypes.number,
  pageSize: PropTypes.number,
  total: PropTypes.number,
  onPageChange: PropTypes.func,
  onPageSizeChange: PropTypes.func,
  onSort: PropTypes.func,
  sortKey: PropTypes.string,
  sortOrder: PropTypes.oneOf(['ascending', 'descending', 'none']),
  rowActions: PropTypes.func,
  onRowClick: PropTypes.func,
  emptyMessage: PropTypes.string,
};
