"use client";

import type { ReactNode } from "react";
import { ComponentRegistryProvider } from "../registry/component-registry-context";
import type { GuiComponentRegistry } from "../registry/types";
import { FormContextProvider } from "../forms/form-context";
import type { FormHostContext } from "../forms/types";
import { cn } from "../utils/cn";
import { themeToCssVars } from "./css-variables";
import { resolveTheme } from "./resolve-theme";
import type { GenerativeUIThemeConfig, ThemeMode } from "./types";
import { useResolvedMode } from "./use-resolved-mode";
import "./generative-ui.css";

type Props = {
  theme?: GenerativeUIThemeConfig;
  mode?: ThemeMode;
  registry?: GuiComponentRegistry;
  formContext?: FormHostContext;
  className?: string;
  children: ReactNode;
};

export function GenerativeUIProvider({
  theme,
  mode = "inherit",
  registry,
  formContext,
  className,
  children,
}: Props) {
  const resolvedMode = useResolvedMode(mode);
  const cssVars = themeToCssVars(resolveTheme(theme, resolvedMode));

  return (
    <div
      className={cn("gui-root", className)}
      data-gui-mode={resolvedMode}
      style={cssVars}
    >
      <ComponentRegistryProvider registry={registry}>
        <FormContextProvider value={formContext}>
          {children}
        </FormContextProvider>
      </ComponentRegistryProvider>
    </div>
  );
}
