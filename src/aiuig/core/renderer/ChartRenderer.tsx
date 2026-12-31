"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ContentBlock } from "../types/content";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import {
  APP_CHART_AXIS_TICK,
  APP_CHART_GRID_STROKE,
  APP_CHART_SERIES_COLORS,
  appChartTooltipProps,
} from "@/lib/rechartsAppTheme";

type Props = {
  block: Extract<ContentBlock, { type: "chart" }>;
};

const PIE_COLORS = [
  "var(--gui-chart-1)",
  "var(--gui-chart-2)",
  "var(--gui-chart-3)",
  "var(--gui-chart-4)",
];
const DEFAULT_SERIES_COLOR = "var(--gui-chart-1)";

export function ChartRenderer({ block }: Props) {
  const { data, chartType, title, description } = block;

  if (!data.length) {
    return (
      <Card>
        {(title || description) && (
          <CardHeader className="gui-header-tight">
            {title ? <CardTitle>{title}</CardTitle> : null}
            {description ? (
              <p className="gui-text-sm gui-muted">{description}</p>
            ) : null}
          </CardHeader>
        )}
        <CardContent className="gui-text-sm gui-muted">
          داده‌ای برای نمایش نمودار وجود ندارد.
        </CardContent>
      </Card>
    );
  }

  const series = resolveSeries(block);
  const xKey = block.xKey ?? inferKey(data[0], ["name", "label", "month", "x"]);
  const nameKey =
    block.nameKey ?? inferKey(data[0], ["name", "label", "category"]);
  const valueKey =
    block.valueKey ?? inferKey(data[0], ["value", "amount", "total"]);

  return (
    <Card>
      {(title || description) && (
        <CardHeader className="gui-header-tight">
          {title ? <CardTitle>{title}</CardTitle> : null}
          {description ? (
            <p className="gui-text-sm gui-muted">{description}</p>
          ) : null}
        </CardHeader>
      )}
      <CardContent className={title || description ? undefined : "gui-content-loose"}>
        <div
          dir="ltr"
          className="gui-chart"
          role="img"
          aria-label={title ?? `${chartType} chart`}
        >
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "pie" ? (
              <PieChart>
                <Tooltip {...appChartTooltipProps} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--gui-muted-foreground)" }} />
                <Pie
                  data={data}
                  dataKey={valueKey}
                  nameKey={nameKey}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label
                >
                  {data.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
              </PieChart>
            ) : chartType === "line" ? (
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke={APP_CHART_GRID_STROKE} />
                <XAxis dataKey={xKey} tick={APP_CHART_AXIS_TICK} />
                <YAxis tick={APP_CHART_AXIS_TICK} />
                <Tooltip {...appChartTooltipProps} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--gui-muted-foreground)" }} />
                {series.map((s, index) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.name ?? s.key}
                    stroke={
                      s.color ??
                      APP_CHART_SERIES_COLORS[index % APP_CHART_SERIES_COLORS.length]
                    }
                    strokeWidth={2}
                    dot={false}
                  />
                ))}
              </LineChart>
            ) : chartType === "area" ? (
              <AreaChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke={APP_CHART_GRID_STROKE} />
                <XAxis dataKey={xKey} tick={APP_CHART_AXIS_TICK} />
                <YAxis tick={APP_CHART_AXIS_TICK} />
                <Tooltip {...appChartTooltipProps} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--gui-muted-foreground)" }} />
                {series.map((s, index) => (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.name ?? s.key}
                    stroke={
                      s.color ??
                      APP_CHART_SERIES_COLORS[index % APP_CHART_SERIES_COLORS.length]
                    }
                    fill={
                      s.color ??
                      APP_CHART_SERIES_COLORS[index % APP_CHART_SERIES_COLORS.length]
                    }
                    fillOpacity={0.2}
                  />
                ))}
              </AreaChart>
            ) : (
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke={APP_CHART_GRID_STROKE} />
                <XAxis dataKey={xKey} tick={APP_CHART_AXIS_TICK} />
                <YAxis tick={APP_CHART_AXIS_TICK} />
                <Tooltip {...appChartTooltipProps} />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--gui-muted-foreground)" }} />
                {series.map((s, index) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.name ?? s.key}
                    fill={
                      s.color ??
                      APP_CHART_SERIES_COLORS[index % APP_CHART_SERIES_COLORS.length]
                    }
                    radius={[4, 4, 0, 0]}
                  />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function resolveSeries(block: Extract<ContentBlock, { type: "chart" }>) {
  if (block.series?.length) {
    return block.series;
  }
  const yKey =
    block.yKey ?? inferKey(block.data[0], ["value", "sales", "y", "amount"]);
  return [{ key: yKey, name: yKey }];
}

function inferKey(row: Record<string, unknown>, candidates: string[]): string {
  for (const key of candidates) {
    if (key in row) return key;
  }
  const numeric = Object.keys(row).find(
    (k) => typeof row[k] === "number" && k !== "id"
  );
  if (numeric) return numeric;
  return Object.keys(row)[0] ?? "value";
}
