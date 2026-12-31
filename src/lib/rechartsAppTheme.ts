/** Recharts presentation aligned with app semantic tokens (light + dark). */

export const APP_CHART_AXIS_TICK = {
  fill: "var(--color-text-muted)",
  fontSize: 11,
} as const;

export const APP_CHART_GRID_STROKE = "var(--color-border)";

export const appChartTooltipProps = {
  contentStyle: {
    backgroundColor: "var(--color-surface-elevated)",
    border: "1px solid var(--color-border)",
    borderRadius: "0.75rem",
    boxShadow:
      "0 4px 14px color-mix(in srgb, var(--app-text-primary) 10%, transparent)",
    fontSize: "12px",
  },
  labelStyle: {
    color: "var(--color-text-primary)",
    fontWeight: 600,
  },
  itemStyle: {
    color: "var(--color-text-secondary)",
  },
  cursor: {
    stroke: "var(--color-border-strong)",
    strokeWidth: 1,
  },
} as const;

/** Restrained palette — primary + status accents (max 4 series in pie). */
export const APP_CHART_SERIES_COLORS = [
  "var(--color-primary)",
  "var(--color-success)",
  "var(--color-info)",
  "var(--color-warning)",
] as const;