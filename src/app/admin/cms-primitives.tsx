"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { getAdminTablePage, sortAdminTableRows } from "@/app/admin/admin-table-model";

export function AdminPageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="admin-page-heading">
      <div>
        <p className="admin-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export function AdminStatus({
  message,
  error = false,
  retry,
}: {
  message: string;
  error?: boolean;
  retry?: { label?: string; onClick: () => void; disabled?: boolean };
}) {
  const className = `admin-state${error ? " admin-state--error" : ""}${retry ? " admin-state--action" : ""}`;
  if (retry) {
    return (
      <div className={className} role={error ? "alert" : "status"}>
        <span>{message}</span>
        <button className="admin-button" type="button" disabled={retry.disabled} onClick={retry.onClick}>
          {retry.label ?? "Retry"}
        </button>
      </div>
    );
  }
  return (
    <p className={className} role={error ? "alert" : "status"}>
      {message}
    </p>
  );
}

export function AdminField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="admin-field">
      <span>{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function AdminDialog({
  open,
  title,
  description,
  dirty = false,
  onClose,
  children,
  size = "medium",
  cancelLabel = "Cancel",
}: {
  open: boolean;
  title: string;
  description: string;
  dirty?: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: "medium" | "large";
  cancelLabel?: string | null;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const discardRef = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (!open) return;
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current
      ?.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)',
      )
      ?.focus();
    return () => previousFocus.current?.focus();
  }, [open]);

  useEffect(() => {
    if (confirmDiscard) {
      discardRef.current
        ?.querySelector<HTMLElement>("button:not(:disabled)")
        ?.focus();
    }
  }, [confirmDiscard]);

  if (!open) return null;

  function requestClose() {
    if (dirty) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (confirmDiscard) setConfirmDiscard(false);
      else requestClose();
      return;
    }
    if (event.key !== "Tab") return;
    const activeContainer = confirmDiscard ? discardRef.current : dialogRef.current;
    const focusable = activeContainer?.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable?.length) {
      event.preventDefault();
      activeContainer?.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className="admin-dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !confirmDiscard) requestClose();
      }}
    >
      <section
        className={`admin-dialog admin-dialog--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <header className="admin-dialog__header">
          <div>
            <h2 id={titleId}>{title}</h2>
            <p id={descriptionId}>{description}</p>
          </div>
          <div className="admin-dialog__header-actions">
            {cancelLabel ? (
              <button className="admin-button" type="button" onClick={requestClose}>{cancelLabel}</button>
            ) : null}
            <button className="admin-icon-button" type="button" aria-label="Close dialog" onClick={requestClose}>
              <X size={17} aria-hidden="true" />
            </button>
          </div>
        </header>
        <div className="admin-dialog__body">{children}</div>
      </section>
      {confirmDiscard ? (
        <div className="admin-dialog-confirm-backdrop">
          <section
            className="admin-dialog-confirm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`${titleId}-discard-title`}
            aria-describedby={`${titleId}-discard-description`}
            tabIndex={-1}
            ref={discardRef}
            onKeyDown={handleKeyDown}
          >
            <h3 id={`${titleId}-discard-title`}>Discard unsaved changes?</h3>
            <p id={`${titleId}-discard-description`}>Your edits will be lost if you close this dialog.</p>
            <div className="admin-dialog__actions">
              <button className="admin-button" type="button" onClick={() => setConfirmDiscard(false)}>
                Keep editing
              </button>
              <button className="admin-button admin-button--danger" type="button" onClick={onClose}>
                Discard changes
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export function AdminConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <AdminDialog
      open={open}
      title={title}
      description={description}
      onClose={onCancel}
      size="medium"
      cancelLabel={null}
    >
      <div className="admin-dialog__actions">
        <button className="admin-button" type="button" onClick={onCancel}>Cancel</button>
        <button className="admin-button admin-button--danger" type="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </AdminDialog>
  );
}

export function AdminConfirmAction({
  label,
  title,
  description,
  confirmLabel = "Delete",
  className = "admin-icon-button admin-icon-button--danger",
  onConfirm,
  children,
}: {
  label: string;
  title: string;
  description: string;
  confirmLabel?: string;
  className?: string;
  onConfirm: () => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={className} type="button" aria-label={label} onClick={() => setOpen(true)}>
        {children}
      </button>
      <AdminConfirmDialog
        open={open}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        onCancel={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          onConfirm();
        }}
      />
    </>
  );
}

export type AdminTableColumn<Row> = {
  key: string;
  label: string;
  render: (row: Row) => ReactNode;
  sortValue?: (row: Row) => string | number;
};

export type AdminTableSearch = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
};

export type AdminTableServerPagination = {
  page: number;
  pageCount: number;
  pageSize: number;
  totalRows: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  sortKey?: string;
  descending?: boolean;
  onSortChange?: (key: string) => void;
};

export function AdminActionMenu({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <details className="admin-table__menu">
      <summary aria-label={label} title={label}>
        <MoreHorizontal size={17} aria-hidden="true" />
      </summary>
      <div className="admin-table__menu-items" role="group" aria-label={`${label} actions`}>
        {children}
      </div>
    </details>
  );
}

export function AdminDataTable<Row extends { id: string }>({
  ariaLabel,
  columns,
  rows,
  loading = false,
  emptyTitle,
  emptyDescription,
  resetKey = "",
  search,
  filters,
  primaryAction,
  totalRows,
  summary,
  serverPagination,
  initialSort,
  pageSizeOptions = [10, 25, 50],
}: {
  ariaLabel: string;
  columns: AdminTableColumn<Row>[];
  rows: Row[];
  loading?: boolean;
  emptyTitle: string;
  emptyDescription: string;
  resetKey?: string;
  search?: AdminTableSearch;
  filters?: ReactNode;
  primaryAction?: ReactNode;
  totalRows?: number;
  summary?: ReactNode;
  serverPagination?: AdminTableServerPagination;
  initialSort?: { key: string; descending?: boolean };
  pageSizeOptions?: number[];
}) {
  const [pagination, setPagination] = useState({ page: 1, resetKey });
  const [localPageSize, setLocalPageSize] = useState(10);
  const [sortKey, setSortKey] = useState<string | null>(initialSort?.key ?? null);
  const [descending, setDescending] = useState(initialSort?.descending ?? false);
  const page = pagination.resetKey === resetKey ? pagination.page : 1;
  const pageSize = serverPagination?.pageSize ?? localPageSize;
  const setPage = (nextPage: number | ((currentPage: number) => number)) => {
    if (serverPagination) {
      const currentPage = Math.min(serverPagination.page, Math.max(1, serverPagination.pageCount));
      serverPagination.onPageChange(
        typeof nextPage === "function" ? nextPage(currentPage) : nextPage,
      );
      return;
    }
    setPagination((current) => ({
      resetKey,
      page: typeof nextPage === "function"
        ? nextPage(current.resetKey === resetKey ? current.page : 1)
        : nextPage,
    }));
  };

  const sortedRows = sortAdminTableRows(rows, columns, sortKey, descending);
  const clientPage = getAdminTablePage(sortedRows, page, pageSize);
  const currentPage = serverPagination
    ? Math.min(serverPagination.page, Math.max(1, serverPagination.pageCount))
    : clientPage.currentPage;
  const pageCount = serverPagination?.pageCount ?? clientPage.pageCount;
  const pageRows = serverPagination ? rows : clientPage.rows;
  const activeSortKey = serverPagination?.sortKey ?? sortKey;
  const activeDescending = serverPagination?.descending ?? descending;
  const count = totalRows ?? rows.length;
  const firstRecord = count === 0 || !pageRows.length ? 0 : (currentPage - 1) * pageSize + 1;
  const lastRecord = Math.min(firstRecord + pageRows.length - 1, count);

  function changeSort(key: string) {
    if (serverPagination?.onSortChange) {
      serverPagination.onSortChange(key);
      return;
    }
    if (sortKey === key) setDescending((value) => !value);
    else {
      setSortKey(key);
      setDescending(false);
    }
    setPage(1);
  }

  if (loading) {
    return <AdminStatus message="Loading records…" />;
  }

  return (
    <div className="admin-table-region" role="region" aria-label={ariaLabel}>
      <div className="admin-table-toolbar">
        <div className="admin-table-toolbar__leading">
          {filters ? (
            <details className="admin-table-filter">
              <summary aria-label={`Filter ${ariaLabel}`} title={`Filter ${ariaLabel}`}>
                <SlidersHorizontal size={17} aria-hidden="true" />
              </summary>
              <div className="admin-table-filter__panel" role="group" aria-label={`${ariaLabel} filters`}>
                {filters}
              </div>
            </details>
          ) : null}
          {search ? (
            <label className="admin-table-search">
              <span className="visually-hidden">{search.label}</span>
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={search.value}
                maxLength={search.maxLength}
                placeholder={search.placeholder}
                aria-label={search.label}
                onChange={(event) => search.onChange(event.target.value)}
              />
            </label>
          ) : null}
        </div>
        <div className="admin-table-toolbar__trailing">
          <label className="admin-table-page-size">
            <span>Rows per page</span>
            <span className="admin-table-page-size__select">
              <select
                value={pageSize}
                onChange={(event) => {
                  const nextSize = Number(event.target.value);
                  if (serverPagination) {
                    serverPagination.onPageSizeChange(nextSize);
                  } else {
                    setLocalPageSize(nextSize);
                    setPage(1);
                  }
                }}
              >
                {pageSizeOptions.map((size) => <option value={size} key={size}>{size}</option>)}
              </select>
              <ChevronDown size={14} aria-hidden="true" />
            </span>
          </label>
          {primaryAction ? <div className="admin-table-toolbar__action">{primaryAction}</div> : null}
        </div>
      </div>
      {!rows.length ? (
        <div className="admin-empty admin-table-empty">
          <h3>{emptyTitle}</h3>
          <p>{emptyDescription}</p>
        </div>
      ) : (
        <div className="admin-table-scroll" tabIndex={0} aria-label={`${ariaLabel} table`}>
          <table className="admin-table">
            <caption className="visually-hidden">{ariaLabel}</caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th
                    scope="col"
                    key={column.key}
                    className={column.key === "actions" ? "admin-table__actions-heading" : undefined}
                    aria-sort={
                    activeSortKey === column.key
                      ? activeDescending ? "descending" : "ascending"
                      : column.sortValue ? "none" : undefined
                  }>
                    {column.sortValue ? (
                      <button type="button" onClick={() => changeSort(column.key)}>
                        {column.label}
                        {activeSortKey === column.key
                          ? activeDescending
                            ? <ChevronDown size={13} aria-hidden="true" />
                            : <ChevronUp size={13} aria-hidden="true" />
                          : <ChevronsUpDown size={13} aria-hidden="true" />}
                      </button>
                    ) : column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row) => (
                <tr key={row.id}>
                  {columns.map((column) => (
                    <td key={column.key} className={column.key === "actions" ? "admin-table__actions-cell" : undefined}>
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <nav className="admin-table-pagination" aria-label={`${ariaLabel} pagination`}>
        <span>{summary ?? (pageRows.length
          ? `Showing ${firstRecord}–${lastRecord} of ${count} records`
          : count ? `No records on this page · ${count} total` : "No records")}</span>
        <div>
          <button type="button" className="admin-icon-button" aria-label="Previous page" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button type="button" className="admin-icon-button" aria-label="Next page" disabled={currentPage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </nav>
    </div>
  );
}
