import { useEffect, useState } from "react";

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type UseCountUpOptions = {
  durationMs?: number;
  decimals?: number;
};

/**
 * Animates from 0 toward `target` when `active` becomes true (once per mount/target).
 */
export function useCountUp(
  target: number,
  active: boolean,
  { durationMs = 1650, decimals = 0 }: UseCountUpOptions = {},
) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }

    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }

    let frame = 0;
    let start: number | null = null;
    const from = 0;

    const tick = (ts: number) => {
      if (start === null) start = ts;
      const elapsed = ts - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - (1 - progress) ** 4;
      const next = from + (target - from) * eased;
      const factor = 10 ** decimals;
      setValue(Math.round(next * factor) / factor);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setValue(target);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, target, durationMs, decimals]);

  return value;
}