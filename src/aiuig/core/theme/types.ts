export type ColorMode = "light" | "dark";

export type ThemeMode = ColorMode | "inherit";

export type ThemeColors = {
  background: string;
  foreground: string;
  surface: string;
  surfaceForeground: string;
  muted: string;
  mutedForeground: string;
  border: string;
  input: string;
  ring: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  warning: string;
  warningForeground: string;
  warningSurface: string;
  warningBorder: string;
  success: string;
  successForeground: string;
  successSurface: string;
  error: string;
  errorForeground: string;
  errorSurface: string;
  chart1: string;
  chart2: string;
  chart3: string;
  chart4: string;
  chart5: string;
  chart6: string;
  code: string;
  video: string;
};

export type GenerativeUITheme = {
  colors: ThemeColors;
  radius: {
    card: string;
    control: string;
  };
  shadows: {
    sm: string;
  };
  spacing: {
    sm: string;
    md: string;
    lg: string;
  };
  typography: {
    fontFamily: string;
    fontFamilyMono: string;
    fontSize: string;
    fontSizeXs: string;
    fontSizeSm: string;
    fontSizeLg: string;
  };
  borderWidth: string;
};

export type GenerativeUIThemeConfig = {
  light?: Partial<ThemeColors>;
  dark?: Partial<ThemeColors>;
  radius?: Partial<GenerativeUITheme["radius"]>;
  shadows?: Partial<GenerativeUITheme["shadows"]>;
  spacing?: Partial<GenerativeUITheme["spacing"]>;
  typography?: Partial<GenerativeUITheme["typography"]>;
  borderWidth?: string;
};
