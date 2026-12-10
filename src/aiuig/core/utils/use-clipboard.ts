"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type CopyStatus = "idle" | "success" | "error";

export function useClipboard(scope: string) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const copy = useCallback(
    async (text: string) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      try {
        if (!navigator.clipboard?.writeText) {
          throw new Error("Clipboard API is unavailable.");
        }
        await navigator.clipboard.writeText(text);
        setStatus("success");
      } catch (error) {
        console.error(`[${scope}] Could not copy content.`, error);
        setStatus("error");
      }
      timeoutRef.current = setTimeout(() => setStatus("idle"), 3000);
    },
    [scope]
  );

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    []
  );

  return { status, copy };
}
