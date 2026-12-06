"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/cn";

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface PaginationBarProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  onLimitChange?: (nextLimit: number) => void;
  className?: string;
}

export function PaginationBar({
  page,
  limit,
  total,
  totalPages,
  onPageChange,
  onLimitChange,
  className,
}: PaginationBarProps) {
  const { bilingual } = useLanguage();
  const safeTotalPages = Math.max(totalPages, 1);

  const pageNumbers = React.useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(safeTotalPages, start + 4);
    const adjustedStart = Math.max(1, end - 4);
    for (let p = adjustedStart; p <= end; p++) {
      pages.push(p);
    }
    return pages;
  }, [page, safeTotalPages]);

  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-amber-200/70 text-xs text-slate-600",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span>
          {bilingual(
            `Hiển thị ${startIndex}–${endIndex} trên tổng ${total} bản ghi`,
            `Showing ${startIndex}–${endIndex} of ${total} records`,
          )}
        </span>
        {onLimitChange && (
          <select
            aria-label={bilingual("Số dòng mỗi trang", "Rows per page")}
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="min-h-[36px] px-2.5 py-1 rounded-lg border border-amber-200 bg-white text-slate-800 font-medium focus:outline-none focus:border-primary-600 cursor-pointer"
          >
            {[10, 20, 50].map((opt) => (
              <option key={opt} value={opt}>
                {opt} / {bilingual("trang", "page")}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label={bilingual("Trang trước", "Previous page")}
          className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center rounded-xl border border-amber-200 bg-white text-slate-700 hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pageNumbers.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={cn(
              "min-h-[40px] min-w-[40px] px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer",
              p === page
                ? "bg-primary-700 text-white border-primary-800 shadow-xs"
                : "bg-white text-slate-700 border-amber-200 hover:bg-amber-50",
            )}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label={bilingual("Trang sau", "Next page")}
          className="min-h-[40px] min-w-[40px] px-2.5 inline-flex items-center justify-center rounded-xl border border-amber-200 bg-white text-slate-700 hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
