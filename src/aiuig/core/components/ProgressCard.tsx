import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

type ProgressCardProps = {
  title: string;
  value: number;
  max?: number;
  description?: string;
};

export function ProgressCard({
  title,
  value,
  max = 100,
  description,
}: ProgressCardProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <Card>
      <CardHeader className="gui-header-tight">
        <CardTitle className="gui-text-sm">{title}</CardTitle>
        {description ? (
          <p className="gui-text-xs gui-muted">{description}</p>
        ) : null}
      </CardHeader>
      <CardContent>
        <div
          className="gui-progress"
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
        >
          <div className="gui-progress-bar" style={{ width: `${pct}%` }} />
        </div>
        <p className="gui-mt-sm gui-text-xs gui-muted gui-tabular">
          {value} / {max} ({pct.toFixed(0)}%)
        </p>
      </CardContent>
    </Card>
  );
}
