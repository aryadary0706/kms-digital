import type { ButtonHTMLAttributes } from "react";
import { paginationRange } from "../../utils/paginationRange";
import { ALL_ROWS } from "../../hooks/useTablePagination";

function PageButton({
  children,
  className = "",
  active = false,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  const base =
    "relative inline-flex items-center justify-center min-w-[40px] h-[40px] px-[13px] text-body-sm font-medium transition-colors duration-150 disabled:opacity-40 disabled:cursor-not-allowed";
  const styles = active
    ? `${base} bg-deep-slate text-white`
    : `${base} bg-white text-deep-slate hover:bg-faint-fog`;

  return (
    <button type="button" className={`${styles} ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}

interface TablePaginationProps {
  pageIndex: number;
  pageCount: number;
  pageSize: number;
  pageSizeOptions?: number[];
  totalRows?: number;
  onPageIndexChange: (pageIndex: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export default function TablePagination({
  pageIndex,
  pageCount,
  pageSize,
  pageSizeOptions = [25, 50, 75],
  totalRows,
  onPageIndexChange,
  onPageSizeChange,
}: TablePaginationProps) {
  const safePageCount = Math.max(pageCount, 1);
  const canPrev = pageIndex > 0;
  const canNext = pageIndex < safePageCount - 1;

  const showAll = pageSize === ALL_ROWS;

  // Jika totalRows diketahui, sembunyikan hanya saat data muat di ukuran halaman terkecil,
  // supaya pilihan "Tampilkan Semua" (pageCount = 1) tetap bisa diubah kembali.
  const minPageSize = Math.min(
    ...pageSizeOptions.filter((size) => size !== ALL_ROWS),
  );
  const hidden =
    totalRows != null ? totalRows <= minPageSize : safePageCount <= 1;
  if (hidden) return null;

  return (
    <div className="pt-[17px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[13px]">
      <div className="flex gap-[17px] items-center">
        {showAll ? (
          <span className="text-body-sm text-graphite">
            Menampilkan semua{" "}
            <span className="font-semibold text-deep-slate">{totalRows}</span>{" "}
            baris
          </span>
        ) : (
          <span className="text-body-sm text-graphite">
            Halaman{" "}
            <span className="font-semibold text-deep-slate">
              {pageIndex + 1}
            </span>{" "}
            dari{" "}
            <span className="font-semibold text-deep-slate">
              {safePageCount}
            </span>
          </span>
        )}
        <label>
          <span className="sr-only">Item per halaman</span>
          <select
            className="h-[40px] rounded-default border border-light-ash bg-white px-[13px] text-body-sm text-deep-slate focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 transition-colors"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size === ALL_ROWS ? "Tampilkan Semua" : `Tampilkan ${size}`}
              </option>
            ))}
          </select>
        </label>
      </div>

      {safePageCount > 1 && (
        <nav
          className="inline-flex items-center gap-1 rounded-default border border-light-ash overflow-x-auto bg-white max-w-full"
          aria-label="Pagination"
        >
          <PageButton
            onClick={() => onPageIndexChange(0)}
            disabled={!canPrev}
            className="border-r border-light-ash rounded-none"
          >
            <span className="sr-only">First</span>«
          </PageButton>
          <PageButton
            onClick={() => onPageIndexChange(pageIndex - 1)}
            disabled={!canPrev}
            className="border-r border-light-ash rounded-none"
          >
            <span className="sr-only">Previous</span>‹
          </PageButton>
          {paginationRange(pageIndex + 1, safePageCount).map((item, idx) =>
            item === "..." ? (
              <span
                key={`dots-${idx}`}
                className="inline-flex items-center justify-center min-w-[40px] h-[40px] text-body-sm text-graphite select-none"
                aria-hidden
              >
                …
              </span>
            ) : (
              <PageButton
                key={item}
                onClick={() => onPageIndexChange(item - 1)}
                active={pageIndex === item - 1}
                aria-current={pageIndex === item - 1 ? "page" : undefined}
                aria-label={`Halaman ${item}`}
                className="border-r border-light-ash rounded-none last-of-type:border-r-0"
              >
                {item}
              </PageButton>
            ),
          )}
          <PageButton
            onClick={() => onPageIndexChange(pageIndex + 1)}
            disabled={!canNext}
            className="border-r border-light-ash rounded-none"
          >
            <span className="sr-only">Next</span>›
          </PageButton>
          <PageButton
            onClick={() => onPageIndexChange(safePageCount - 1)}
            disabled={!canNext}
            className="rounded-none"
          >
            <span className="sr-only">Last</span>»
          </PageButton>
        </nav>
      )}
    </div>
  );
}
