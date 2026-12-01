import { useState, useMemo } from 'react';

export const DEFAULT_PAGE_SIZE = 25;
// Nilai khusus untuk opsi "Tampilkan Semua" (tanpa pembagian halaman).
export const ALL_ROWS = 0;
export const PAGE_SIZE_OPTIONS = [25, 50, 75, ALL_ROWS];

export function useTablePagination<T>(rows: T[], initialPageSize = DEFAULT_PAGE_SIZE) {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const showAll = pageSize === ALL_ROWS;
  const pageCount = showAll ? 1 : Math.max(1, Math.ceil(rows.length / pageSize));
  const safePageIndex = Math.min(pageIndex, pageCount - 1);
  const pageRows = useMemo(
    () =>
      showAll
        ? rows
        : rows.slice(safePageIndex * pageSize, safePageIndex * pageSize + pageSize),
    [rows, showAll, safePageIndex, pageSize]
  );

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setPageIndex(0);
  };

  return {
    pageIndex: safePageIndex,
    pageSize,
    pageCount,
    pageRows,
    setPageIndex,
    handlePageSizeChange,
    paginationProps: {
      pageIndex: safePageIndex,
      pageCount,
      pageSize,
      pageSizeOptions: PAGE_SIZE_OPTIONS,
      totalRows: rows.length,
      onPageIndexChange: setPageIndex,
      onPageSizeChange: handlePageSizeChange,
    },
  };
}
