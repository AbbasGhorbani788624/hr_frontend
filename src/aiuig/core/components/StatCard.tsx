import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  trend?: string;
};

export function StatCard({ label, value, hint, trend }: StatCardProps) {
  return (
    <Card className="gui-min-card gui-grow">
      <CardHeader className="gui-header-tight">
        <CardTitle className="gui-text-sm gui-font-medium gui-muted">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="gui-text-lg gui-font-semibold gui-tabular">{value}</p>
        {(hint || trend) && (
          <p className="gui-mt-xs gui-text-xs gui-muted">
            {trend ? `${trend} · ` : ""}
            {hint}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
