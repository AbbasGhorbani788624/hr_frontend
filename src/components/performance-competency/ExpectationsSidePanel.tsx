import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button } from "../ui/Button";

type ExpectationsSidePanelProps = {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  closeDisabled?: boolean;
  /** عرض پنل در دسکتاپ */
  widthClass?: string;
};

const focusableSelector = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export function ExpectationsSidePanel({
  isOpen,
  title,
  onClose,
  children,
  footer,
  closeDisabled = false,
  widthClass = "sm:max-w-md lg:max-w-lg",
}: ExpectationsSidePanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const previousActive =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const focusFrame = window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      const first = panel?.querySelector<HTMLElement>(focusableSelector);
      (first ?? panel)?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !closeDisabled) {
        event.preventDefault();
        onCloseRef.current();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", onKeyDown);
      previousActive?.focus();
    };
  }, [isOpen, closeDisabled]);

  if (!isOpen) return null;

  return createPortal(
  <div
    className="fixed inset-0 z-[100] flex justify-start"
    dir="rtl"
    role="presentation"
  >
    <button
      type="button"
      aria-label="بستن پنل"
      disabled={closeDisabled}
      className="absolute inset-0 bg-text-primary/35 transition-opacity"
      onClick={() => {
        if (!closeDisabled) onClose();
      }}
    />
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={`relative flex h-full w-full flex-col border-e border-border bg-surface shadow-2xl transition-transform duration-200 ease-out ${widthClass}`}
    >
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 id={titleId} className="text-sm font-bold text-text-primary">
          {title}
        </h2>
        <Button
          type="button"
          onClick={onClose}
          disabled={closeDisabled}
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border text-text-secondary hover:bg-background/60"
          aria-label="بستن"
        >
          <X className="size-4" />
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</div>
      {footer ? (
        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border px-4 py-3">
          {footer}
        </footer>
      ) : null}
    </div>
  </div>,
    document.body,
  );
}