import {
  defaultDarkColors,
  defaultLightColors,
  defaultTheme,
} from "./default-theme";
import type {
  ColorMode,
  GenerativeUITheme,
  GenerativeUIThemeConfig,
  ThemeColors,
} from "./types";

export function resolveTheme(
  config: GenerativeUIThemeConfig | undefined,
  mode: ColorMode
): GenerativeUITheme {
  const baseColors = mode === "dark" ? defaultDarkColors : defaultLightColors;
  const colorOverrides = mode === "dark" ? config?.dark : config?.light;

  return {
    colors: { ...baseColors, ...colorOverrides } satisfies ThemeColors,
    radius: { ...defaultTheme.radius, ...config?.radius },
    shadows: { ...defaultTheme.shadows, ...config?.shadows },
    spacing: { ...defaultTheme.spacing, ...config?.spacing },
    typography: { ...defaultTheme.typography, ...config?.typography },
    borderWidth: config?.borderWidth ?? defaultTheme.borderWidth,
  };
}
