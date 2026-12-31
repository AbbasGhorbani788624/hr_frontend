/** کلاس‌های یکسان برای جدول‌های داده و دکمه‌های ویرایش / غیرفعال / حذف */

export const dataTableClassName = "w-full border-collapse text-center text-sm";

export const dataTableHeadCellClassName =
  "px-3 py-2 text-center align-middle font-medium";

export const dataTableBodyCellClassName = "px-3 py-2 text-center align-middle";

export const tableActionsClassName =
  "table-actions inline-flex items-center justify-center gap-2 whitespace-nowrap";

export const rowActionButtonClassName =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-text-secondary hover:bg-surface-hover disabled:opacity-50";

export const rowActionButtonDangerClassName =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-danger/40 px-2.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-50";

export const rowActionButtonPrimaryClassName =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-primary/40 px-2.5 text-xs font-medium text-primary hover:bg-primary-light disabled:opacity-50";

export const rowActionIconButtonClassName =
  "inline-flex size-9 items-center justify-center rounded-lg border border-border bg-input text-text-secondary hover:border-border-strong hover:bg-surface-hover hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-40";

export const rowActionIconButtonPrimaryClassName =
  "inline-flex size-9 items-center justify-center rounded-lg border border-primary/40 bg-primary/5 text-primary hover:border-primary hover:bg-primary/10 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40";

export const rowActionIconButtonDangerClassName =
  "inline-flex size-9 items-center justify-center rounded-lg border border-danger/40 text-danger hover:bg-danger/10 disabled:opacity-40";

export const rowActionIconButtonSuccessClassName =
  "inline-flex size-9 items-center justify-center rounded-lg border border-success/40 text-success hover:bg-success/10 disabled:opacity-40";
