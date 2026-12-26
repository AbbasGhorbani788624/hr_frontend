import { ChevronDown } from "lucide-react";
import {
  Children,
  forwardRef,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import {
  computeListboxPanelGeometry,
  LISTBOX_PANEL_Z_INDEX,
} from "./listboxPanelGeometry";

type OptionItem = { value: string; label: string; disabled?: boolean };

function parseOptionChildren(children: ReactNode): OptionItem[] {
  const items: OptionItem[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) {
      return;
    }
    if (child.type === "option") {
      const props = child.props as {
        value?: string;
        disabled?: boolean;
        children?: ReactNode;
      };
      items.push({
        value: props.value ?? "",
        label: stringifyOptionLabel(props.children),
        disabled: props.disabled,
      });
    }
  });
  return items;
}

function stringifyOptionLabel(node: ReactNode): string {
  if (node == null || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(stringifyOptionLabel).join("");
  }
  if (isValidElement(node)) {
    return stringifyOptionLabel(
      (node as ReactElement<{ children?: ReactNode }>).props.children,
    );
  }
  return "";
}

type SelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "size" | "multiple"
> & {
  className?: string;
  children?: ReactNode;
};

export const Select = forwardRef<HTMLInputElement, SelectProps>(function Select(
  {
    className = "",
    children,
    value,
    defaultValue,
    disabled,
    id,
    name,
    onChange,
    onBlur,
    dir,
    "aria-invalid": ariaInvalid,
    "aria-describedby": ariaDescribedBy,
    "aria-label": ariaLabel,
  },
  ref,
) {
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [internalValue, setInternalValue] = useState<string>(() =>
    String(value ?? defaultValue ?? ""),
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [geometry, setGeometry] = useState<ReturnType<
    typeof computeListboxPanelGeometry
  > | null>(null);

  const options = useMemo(() => parseOptionChildren(children), [children]);

  const isControlled = value !== undefined;
  const selectedValue = isControlled ? String(value ?? "") : internalValue;

  useEffect(() => {
    if (isControlled) {
      setInternalValue(String(value ?? ""));
    }
  }, [isControlled, value]);

  const selectedOption = options.find((opt) => opt.value === selectedValue);
  const triggerLabel =
    selectedOption?.label ||
    (selectedValue ? selectedValue : options.find((o) => o.value === "")?.label ?? "انتخاب کنید…");

  const emitChange = (nextValue: string) => {
    if (!isControlled) {
      setInternalValue(nextValue);
    }
    onChange?.({
      target: { value: nextValue, name: name ?? "" },
      currentTarget: { value: nextValue, name: name ?? "" },
    } as ChangeEvent<HTMLSelectElement>);
  };

  const reposition = () => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }
    setGeometry(
      computeListboxPanelGeometry(
        trigger,
        panelRef.current?.offsetHeight ?? 160,
      ),
    );
  };

  useLayoutEffect(() => {
    if (open) {
      reposition();
    }
  }, [open, options.length]);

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
      onBlur?.({
        target: { value: selectedValue, name: name ?? "" },
        currentTarget: { value: selectedValue, name: name ?? "" },
      } as unknown as FocusEvent<HTMLSelectElement>);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onBlur, name, selectedValue]);

  const triggerLayout =
    "flex min-w-0 items-center justify-between gap-2 text-right outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50";
  const defaultTriggerClass = `${triggerLayout} h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary`;

  const panel = open
    ? createPortal(
        <div
          ref={panelRef}
          id={listboxId}
          className="overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-md"
          style={{
            position: "fixed",
            top: geometry?.top ?? 0,
            left: geometry?.left ?? 0,
            width: geometry?.width ?? 240,
            maxHeight: geometry?.maxHeight ?? 320,
            zIndex: LISTBOX_PANEL_Z_INDEX,
            visibility: geometry ? "visible" : "hidden",
          }}
          role="listbox"
          aria-labelledby={id}
        >
          <ul className="max-h-[min(20rem,calc(100vh-2rem))] overflow-y-auto overscroll-contain">
            {options.map((option) => {
              const active = option.value === selectedValue;
              return (
                <li key={option.value || "__empty"} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    disabled={option.disabled}
                    className={`w-full rounded-lg px-3 py-2 text-right text-sm transition-colors disabled:opacity-40 ${
                      active
                        ? "bg-primary-light/30 font-semibold text-primary"
                        : "text-text-primary hover:bg-background"
                    }`}
                    onClick={() => {
                      if (option.disabled) {
                        return;
                      }
                      emitChange(option.value);
                      setOpen(false);
                      onBlur?.({
                        target: { value: option.value, name: name ?? "" },
                        currentTarget: { value: option.value, name: name ?? "" },
                      } as unknown as FocusEvent<HTMLSelectElement>);
                      triggerRef.current?.focus();
                    }}
                  >
                    {option.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <input
        ref={ref}
        type="hidden"
        name={name}
        value={selectedValue}
        readOnly
        tabIndex={-1}
        aria-hidden
      />
      <button
        ref={triggerRef}
        type="button"
        id={id}
        dir={dir}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        aria-label={ariaLabel}
        className={
          className ? `${triggerLayout} ${className}` : defaultTriggerClass
        }
        onClick={() => {
          if (disabled) {
            return;
          }
          setOpen((current) => !current);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!disabled) {
              setOpen(true);
            }
          }
        }}
      >
        <span className="min-w-0 flex-1 truncate text-right">{triggerLabel}</span>
        <ChevronDown
          className={`size-4 shrink-0 text-text-secondary transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      {panel}
    </>
  );
});

Select.displayName = "Select";