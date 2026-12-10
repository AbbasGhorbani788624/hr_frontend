import { Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { cn } from "../utils/cn";

type InfoCardProps = {
  title: string;
  body: string;
  variant?: "default" | "warning";
};

export function InfoCard({ title, body, variant = "default" }: InfoCardProps) {
  return (
    <Card className={cn(variant === "warning" && "gui-info-warning")}>
      <CardHeader className="gui-row-start gui-gap-sm gui-header-tight">
        <Info className="gui-icon gui-muted" />
        <CardTitle className="gui-text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="gui-text-sm gui-muted">{body}</p>
      </CardContent>
    </Card>
  );
}
