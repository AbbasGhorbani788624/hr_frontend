import type { GenerativeUIThemeConfig } from "@/core/theme/types";

const appBlockColors: NonNullable<GenerativeUIThemeConfig["light"]> = {
  background: "var(--app-background)",
  foreground: "var(--app-text-primary)",
  surface: "var(--app-surface)",
  surfaceForeground: "var(--app-text-primary)",
  muted: "var(--app-sidebar)",
  mutedForeground: "var(--app-text-secondary)",
  border: "var(--app-border)",
  input: "var(--app-border)",
  ring: "var(--app-primary)",
  primary: "var(--app-primary)",
  primaryForeground: "var(--app-surface)",
  secondary: "var(--app-sidebar)",
  secondaryForeground: "var(--app-text-primary)",
  accent: "var(--app-sidebar)",
  accentForeground: "var(--app-text-primary)",
  destructive: "var(--app-danger)",
  destructiveForeground: "var(--app-surface)",
  warning: "var(--app-warning)",
  warningForeground: "var(--app-text-primary)",
  warningSurface:
    "color-mix(in srgb, var(--app-warning) 14%, var(--app-surface))",
  warningBorder: "var(--app-warning)",
  success: "var(--app-success)",
  successForeground: "var(--app-text-primary)",
  successSurface:
    "color-mix(in srgb, var(--app-success) 14%, var(--app-surface))",
  error: "var(--app-danger)",
  errorForeground: "var(--app-danger)",
  errorSurface:
    "color-mix(in srgb, var(--app-danger) 14%, var(--app-surface))",
  chart1: "var(--app-primary)",
  chart2: "var(--app-success)",
  chart3: "var(--app-danger)",
  chart4: "var(--app-warning)",
  code: "color-mix(in srgb, var(--app-sidebar) 60%, var(--app-surface))",
};

export const evaluationGenerativeUiTheme: GenerativeUIThemeConfig = {
  light: appBlockColors,
  dark: {
    ...appBlockColors,
    primaryForeground: "var(--app-background)",
    destructiveForeground: "var(--app-background)",
  },
  typography: { fontFamily: "inherit" },
};