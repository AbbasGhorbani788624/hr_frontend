"use client";

import { useEffect, useState } from "react";
import type { ColorMode, ThemeMode } from "./types";

function readInheritedMode(): ColorMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function useResolvedMode(mode: ThemeMode): ColorMode {
  const [inherited, setInherited] = useState<ColorMode>(readInheritedMode);

  useEffect(() => {
    if (mode !== "inherit") return;
    const update = () => setInherited(readInheritedMode());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [mode]);

  if (mode === "inherit") return inherited;
  return mode;
}
