import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type PaginationControlsProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
  summary?: ReactNode;
};

export function PaginationControls({
  page,
  totalPages,
  onPageChange,
  disabled = false,
  className = "",
  summary,
}: PaginationControlsProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="صفحه‌بندی"
      className={`flex flex-wrap items-center justify-between gap-3 text-xs text-text-secondary ${className}`}
    >
      <Button
        type="button"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={disabled || page <= 1}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 font-medium text-text-secondary transition-colors hover:border-primary/40 hover:bg-primary-light/20 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronRight className="size-4" aria-hidden="true" />
        قبلی
      </Button>
      <span className="tabular-nums" aria-live="polite">
        صفحه {toFarsiNumber(page)} از {toFarsiNumber(totalPages)}
        {summary ? <span className="ms-2">{summary}</span> : null}
      </span>
      <Button
        type="button"
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={disabled || page >= totalPages}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 font-medium text-text-secondary transition-colors hover:border-primary/40 hover:bg-primary-light/20 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40"
      >
        بعدی
        <ChevronLeft className="size-4" aria-hidden="true" />
      </Button>
    </nav>
  );
}
