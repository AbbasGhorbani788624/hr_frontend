import {
  useState,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

export type ActionTooltipTone =
  | "neutral"
  | "primary"
  | "danger"
  | "success"
  | "warning";

const tooltipToneClassName: Record<ActionTooltipTone, string> = {
  neutral: "bg-text-primary text-background",
  primary: "bg-primary text-white",
  danger: "bg-danger text-text-primary",
  success: "bg-success text-text-primary",
  warning: "bg-warning text-text-primary",
};

export function ActionTooltip({
  label,
  tone = "neutral",
  children,
}: {
  label: string;
  tone?: ActionTooltipTone;
  children: ReactNode;
}) {
  const [tooltipPosition, setTooltipPosition] = useState<{
    left: number;
    top: number;
    placement: "above" | "below";
  } | null>(null);

  const updatePosition = (
    event: MouseEvent<HTMLSpanElement> | FocusEvent<HTMLSpanElement>,
  ) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const maxWidth = Math.min(320, window.innerWidth - 16);
    const left = Math.max(
      maxWidth / 2 + 8,
      Math.min(
        bounds.left + bounds.width / 2,
        window.innerWidth - maxWidth / 2 - 8,
      ),
    );
    const placement = bounds.top >= 48 ? "above" : "below";
    setTooltipPosition({
      left,
      top: placement === "above" ? bounds.top - 6 : bounds.bottom + 6,
      placement,
    });
  };

  const hideIfInactive = (
    event: FocusEvent<HTMLSpanElement> | MouseEvent<HTMLSpanElement>,
  ) => {
    if (
      !event.currentTarget.matches(":hover") &&
      !event.currentTarget.contains(document.activeElement)
    ) {
      setTooltipPosition(null);
    }
  };

  return (
    <span
      className="inline-flex"
      onMouseEnter={updatePosition}
      onMouseLeave={hideIfInactive}
      onFocusCapture={updatePosition}
      onBlurCapture={hideIfInactive}
    >
      {children}
      {tooltipPosition
        ? createPortal(
            <span
              role="tooltip"
              aria-hidden="true"
              className={`pointer-events-none fixed z-[100] max-w-[calc(100vw-1rem)] -translate-x-1/2 whitespace-normal break-words rounded-lg px-3 py-1.5 text-xs font-medium shadow-lg ${tooltipPosition.placement === "above" ? "-translate-y-full" : ""} ${tooltipToneClassName[tone]}`}
              style={{
                left: tooltipPosition.left,
                top: tooltipPosition.top,
              }}
            >
              {label}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}
