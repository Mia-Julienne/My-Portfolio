export type AdminTableSortColumn<Row> = {
  key: string;
  sortValue?: (row: Row) => string | number;
};

export function sortAdminTableRows<Row>(
  rows: readonly Row[],
  columns: readonly AdminTableSortColumn<Row>[],
  sortKey: string | null,
  descending: boolean,
) {
  const column = columns.find((item) => item.key === sortKey && item.sortValue);
  if (!column?.sortValue) return [...rows];

  return [...rows].sort((left, right) => {
    const leftValue = column.sortValue?.(left) ?? "";
    const rightValue = column.sortValue?.(right) ?? "";
    const comparison = typeof leftValue === "number" && typeof rightValue === "number"
      ? leftValue - rightValue
      : String(leftValue).localeCompare(String(rightValue), undefined, {
          numeric: true,
          sensitivity: "base",
        });
    return descending ? -comparison : comparison;
  });
}

export function getAdminTablePage<Row>(
  rows: readonly Row[],
  page: number,
  pageSize: number,
) {
  const safePageSize = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 10;
  const pageCount = Math.max(1, Math.ceil(rows.length / safePageSize));
  const currentPage = Math.max(1, Math.min(Number.isInteger(page) ? page : 1, pageCount));
  const start = (currentPage - 1) * safePageSize;
  return {
    pageCount,
    currentPage,
    start,
    rows: rows.slice(start, start + safePageSize),
  };
}
