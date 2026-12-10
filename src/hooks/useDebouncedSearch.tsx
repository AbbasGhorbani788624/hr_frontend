import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "../components/ui/Input";

/** پیش‌فرض هم‌تراز با بخش واحدهای سازمانی */
export const DEFAULT_SEARCH_DEBOUNCE_MS = 300;

export type UseDebouncedSearchOptions = {
  debounceMs?: number;
  initialDraft?: string;
  /** پس از اعمال debounce و trim فراخوانی می‌شود. */
  onQueryChange?: (query: string, previousQuery: string) => void;
};

/**
 * جست‌وجوی با debounce: مقدار تایپ‌شده (`draft`) و مقدار ارسالی به API (`query`).
 */
export function useDebouncedSearch({
  debounceMs = DEFAULT_SEARCH_DEBOUNCE_MS,
  initialDraft = "",
  onQueryChange,
}: UseDebouncedSearchOptions = {}) {
  const [draft, setDraft] = useState(initialDraft);
  const [query, setQuery] = useState(() => initialDraft.trim());
  const onQueryChangeRef = useRef(onQueryChange);
  onQueryChangeRef.current = onQueryChange;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery((previous) => {
        const next = draft.trim();
        if (next !== previous) {
          onQueryChangeRef.current?.(next, previous);
        }
        return next;
      });
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [draft, debounceMs]);

  const clear = () => {
    setDraft("");
    setQuery("");
  };

  return { draft, setDraft, query, clear };
}

export type DebouncedSearchFieldProps = {
  id?: string;
  label?: string;
  placeholder?: string;
  "aria-label"?: string;
  value: string;
  onChange: (value: string) => void;
  wrapperClassName?: string;
  inputClassName?: string;
  maxLength?: number;
};

const defaultInputClass =
  "h-10 w-full rounded-xl border border-border bg-background py-2 pr-10 pl-3 text-sm text-text-primary placeholder:text-text-secondary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

/** فیلد جست‌وجو با آیکن — بدون دکمه ارسال جدا. */
export function DebouncedSearchField({
  id,
  label,
  placeholder,
  "aria-label": ariaLabel,
  value,
  onChange,
  wrapperClassName,
  inputClassName = defaultInputClass,
  maxLength,
}: DebouncedSearchFieldProps) {
  const control = (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-text-secondary"
        aria-hidden="true"
      />
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? label}
        maxLength={maxLength}
        className={inputClassName}
      />
    </div>
  );

  if (label) {
    return (
      <div
        className={
          wrapperClassName ?? "relative min-w-56 flex-1 sm:max-w-md"
        }
      >
        <label
          htmlFor={id}
          className="mb-2 block text-sm font-medium text-text-primary"
        >
          {label}
        </label>
        {control}
      </div>
    );
  }

  return (
    <div
      className={
        wrapperClassName ?? "relative min-w-0 w-full max-w-md flex-1"
      }
    >
      {control}
    </div>
  );
}