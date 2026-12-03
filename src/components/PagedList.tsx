import React, { useEffect, useState } from 'react';

interface PagedListProps<T> {
  items: readonly T[];
  pageSize: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  emptyState?: React.ReactNode;
  previousLabel?: string;
  nextLabel?: string;
  paginationLabel?: string;
  navClassName?: string;
  controlledPage?: number;
  totalCount?: number;
  onPageChange?: (nextPage: number) => void;
  isLoadingPage?: boolean;
}

export function PagedList<T>({
  items,
  pageSize,
  renderItem,
  emptyState,
  previousLabel = 'ก่อนหน้า',
  nextLabel = 'ถัดไป',
  paginationLabel = 'Pagination',
  navClassName = '',
  controlledPage,
  totalCount,
  onPageChange,
  isLoadingPage = false,
}: PagedListProps<T>) {
  const [internalPage, setInternalPage] = useState(0);
  const isServerControlled =
    typeof controlledPage === 'number' &&
    typeof totalCount === 'number' &&
    typeof onPageChange === 'function';

  const safePageSize = Math.max(1, pageSize);
  const effectiveTotal = isServerControlled ? totalCount : items.length;
  const pageCount = Math.max(1, Math.ceil(effectiveTotal / safePageSize));

  useEffect(() => {
    if (!isServerControlled) {
      setInternalPage((currentPage) => Math.min(currentPage, pageCount - 1));
    }
  }, [pageCount, isServerControlled]);

  if (items.length === 0) {
    return <>{emptyState}</>;
  }

  const currentPage = Math.max(
    0,
    Math.min(isServerControlled ? controlledPage : internalPage, pageCount - 1),
  );
  const startIndex = currentPage * safePageSize;
  const pageItems = isServerControlled
    ? items
    : items.slice(startIndex, startIndex + safePageSize);

  const handleSetPage = (nextPage: number) => {
    const clamped = Math.max(0, Math.min(pageCount - 1, nextPage));
    if (isServerControlled && onPageChange) {
      onPageChange(clamped);
    } else {
      setInternalPage(clamped);
    }
  };

  return (
    <div className="space-y-2.5">
      {pageItems.map((item, index) => renderItem(item, startIndex + index))}
      {pageCount > 1 && (
        <nav aria-label={paginationLabel} className={`flex flex-wrap items-center justify-center gap-3 pt-2 ${navClassName}`.trim()}>
          <button
            type="button"
            onClick={() => handleSetPage(currentPage - 1)}
            disabled={currentPage === 0 || isLoadingPage}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] disabled:cursor-not-allowed disabled:opacity-45 transition cursor-pointer whitespace-nowrap"
          >
            {previousLabel}
          </button>
          <span aria-live="polite" className="min-w-[3.5rem] text-center text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums">
            {currentPage + 1} / {pageCount}
            {isServerControlled ? ` (${effectiveTotal})` : ''}
          </span>
          <button
            type="button"
            onClick={() => handleSetPage(currentPage + 1)}
            disabled={currentPage === pageCount - 1 || isLoadingPage}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] disabled:cursor-not-allowed disabled:opacity-45 transition cursor-pointer whitespace-nowrap"
          >
            {nextLabel}
          </button>
        </nav>
      )}
    </div>
  );
}

