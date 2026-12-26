import { ChevronDown, Search } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Input } from "./Input";

export type SearchableListOption = { id: string; label: string };

type PanelGeometry = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

const PANEL_Z_INDEX = 9999;

function computePanelGeometry(
  trigger: HTMLElement,
  panelHeight: number,
): PanelGeometry {
  const rect = trigger.getBoundingClientRect();
  const margin = 8;
  const width = Math.max(rect.width, 280);
  const left = Math.max(
    margin,
    Math.min(rect.left, window.innerWidth - width - margin),
  );
  const maxHeight = Math.min(320, window.innerHeight - margin * 2);
  const effectiveHeight = Math.min(Math.max(panelHeight, 100), maxHeight);
  let top = rect.bottom + 6;
  if (top + effectiveHeight > window.innerHeight - margin) {
    top = rect.top - effectiveHeight - 6;
  }
  top = Math.max(margin, top);
  return { top, left, width, maxHeight };
}

function normalizeForSearch(text: string) {
  return text.trim().toLowerCase();
}

type Props = {
  options: SearchableListOption[];
  value: string;
  onChange: (id: string, label?: string) => void;
  excludeIds?: Set<string>;
  selectedLabel?: string;
  disabled?: boolean;
  className?: string;
  emptyLabel?: string;
  searchPlaceholder?: string;
  /** When false, no blank option is shown (required pick). */
  showEmptyOption?: boolean;
};

export function SearchableListSelect({
  options,
  value,
  onChange,
  excludeIds,
  selectedLabel,
  disabled,
  className,
  emptyLabel = "انتخاب کنید…",
  searchPlaceholder = "جستجو…",
  showEmptyOption = true,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [geometry, setGeometry] = useState<PanelGeometry | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const filteredOptions = useMemo(() => {
    const q = normalizeForSearch(search);
    let list = options.filter((item) => !excludeIds?.has(item.id));
    if (q) {
      list = list.filter((item) =>
        normalizeForSearch(item.label).includes(q),
      );
    }
    if (value && selectedLabel && !list.some((item) => item.id === value)) {
      return [{ id: value, label: selectedLabel }, ...list];
    }
    return list;
  }, [options, excludeIds, search, value, selectedLabel]);

  const reposition = () => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }
    setGeometry(
      computePanelGeometry(trigger, panelRef.current?.offsetHeight ?? 220),
    );
  };

  useLayoutEffect(() => {
    if (open) {
      reposition();
    }
  }, [open, filteredOptions.length]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onReflow = () => reposition();
    window.addEventListener("resize", onReflow);
    window.addEventListener("scroll", onReflow, true);
    return () => {
      window.removeEventListener("resize", onReflow);
      window.removeEventListener("scroll", onReflow, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onDoc = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const triggerLabel = value
    ? selectedLabel ||
      options.find((item) => item.id === value)?.label ||
      "انتخاب‌شده"
    : emptyLabel;

  const triggerClassName =
    "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 text-right text-sm text-text-primary disabled:opacity-50";

  const panel = open
    ? createPortal(
        <div
          ref={panelRef}
          className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface p-3 shadow-md"
          style={{
            position: "fixed",
            top: geometry?.top ?? 0,
            left: geometry?.left ?? 0,
            width: geometry?.width ?? 280,
            maxHeight: geometry?.maxHeight ?? 320,
            zIndex: PANEL_Z_INDEX,
            visibility: geometry ? "visible" : "hidden",
          }}
          role="listbox"
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-10 w-full rounded-xl border border-border bg-background py-1 pe-10 ps-3 text-sm"
              autoFocus
            />
          </div>
          <ul className="mt-2 max-h-52 space-y-0.5 overflow-y-auto">
            {showEmptyOption ? (
              <li>
                <button
                  type="button"
                  className={`w-full rounded-lg px-2.5 py-2 text-right text-sm ${
                    !value
                      ? "bg-primary-light/30 font-semibold text-primary"
                      : "hover:bg-background"
                  }`}
                  onClick={() => {
                    onChange("", undefined);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  {emptyLabel}
                </button>
              </li>
            ) : null}
            {filteredOptions.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`w-full rounded-lg px-2.5 py-2 text-right text-sm ${
                    value === item.id
                      ? "bg-primary-light/30 font-semibold text-primary"
                      : "hover:bg-background"
                  }`}
                  onClick={() => {
                    onChange(item.id, item.label);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  {item.label}
                </button>
              </li>
            ))}
            {filteredOptions.length === 0 && !showEmptyOption ? (
              <li className="px-2 py-2 text-xs text-text-secondary">
                نتیجه‌ای یافت نشد.
              </li>
            ) : null}
          </ul>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) {
            return;
          }
          setOpen((current) => !current);
        }}
        className={
          className ? `${triggerClassName} ${className}` : triggerClassName
        }
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="min-w-0 flex-1 truncate text-right">{triggerLabel}</span>
        <ChevronDown
          className="size-4 shrink-0 text-text-secondary"
          aria-hidden
        />
      </button>
      {panel}
    </>
  );
}