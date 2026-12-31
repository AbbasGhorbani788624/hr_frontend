import { useEffect, useRef, useState } from "react";

type UseInViewOnceOptions = {
  /** Fraction of element that must be visible (0–1). Default 1 = fully in view. */
  threshold?: number;
  rootMargin?: string;
};

export function useInViewOnce<T extends Element = HTMLDivElement>(
  options: UseInViewOnceOptions = {},
) {
  const { threshold = 1, rootMargin = "0px" } = options;
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    const thresholds =
      threshold >= 1
        ? [0, 0.25, 0.5, 0.75, 0.9, 1]
        : threshold;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        if (entry.intersectionRatio + 1e-4 < threshold) return;
        setVisible(true);
        observer.disconnect();
      },
      { threshold: thresholds, rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, threshold, rootMargin]);

  return { ref, visible };
}