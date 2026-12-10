"use client";

import { createContext, useContext, type ReactNode } from "react";
import { defaultRegistry } from "./create-registry";
import type { GuiComponentRegistry } from "./types";

const RegistryContext = createContext<GuiComponentRegistry>(defaultRegistry);

export function ComponentRegistryProvider({
  registry = defaultRegistry,
  children,
}: {
  registry?: GuiComponentRegistry;
  children: ReactNode;
}) {
  return (
    <RegistryContext.Provider value={registry}>
      {children}
    </RegistryContext.Provider>
  );
}

export function useComponentRegistry(): GuiComponentRegistry {
  return useContext(RegistryContext);
}
