import { Link } from "react-router";
import type { TenantHomeOverview } from "../../tenant-home/types";
import { useInViewOnce } from "../../hooks/useInViewOnce";
import { AnimatedStatValue } from "./AnimatedStatValue";

type RiskLevel = "none" | "caution" | "high";

function managerGapLevel(without: number, total: number): RiskLevel {
  if (total === 0 || without === 0) return "none";
  const ratio = without / total;
  if (ratio >= 0.35 || without >= 5) return "high";
  if (without > 0) return "caution";
  return "none";
}

type OrgHealthPanelProps = {
  orgHealth: TenantHomeOverview["orgHealth"];
};

export function OrgHealthPanel({ orgHealth }: OrgHealthPanelProps) {
  const { ref, visible } = useInViewOnce<HTMLDivElement>({ threshold: 1 });
  const h = orgHealth.highlights;
  const managerRisk = managerGapLevel(h.departmentsWithoutManager, h.departmentCount);
  const vacantRisk: RiskLevel =
    h.vacantPositions >= 5 ? "high" : h.vacantPositions > 0 ? "caution" : "none";

  return (
    <div className="space-y-3">
      {managerRisk !== "none" ? (
        <div
          className={`rounded-lg px-3 py-2.5 ${
            managerRisk === "high"
              ? "bg-warning-subtle/35 ring-1 ring-warning/35"
              : "bg-background/50 ring-1 ring-border/80"
          }`}
        >
          <p className="text-sm font-semibold leading-snug text-text-primary">
            <AnimatedStatValue value={h.departmentsWithoutManager} active={visible} /> واحد از{" "}
            <AnimatedStatValue value={h.departmentCount} active={visible} /> واحد، پست مدیریتی
            تعریف‌شده ندارند
          </p>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            واحدهایی که هنوز پست مدیر به آن‌ها اختصاص نیافته — جدا از «صندلی مدیر خالی».
          </p>
          <Link
            to="/structure?step=units"
            className="mt-1.5 inline-block text-xs font-semibold text-primary hover:underline"
          >
            مدیریت واحدها
          </Link>
        </div>
      ) : null}

      <div
        ref={ref}
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
      >
        <MetricCell label="واحد فعال" value={h.departmentCount} animate={visible} />
        <MetricCell label="پست فعال" value={h.positionCount} animate={visible} />
        <MetricCell
          label="پست خالی"
          value={h.vacantPositions}
          highlight={vacantRisk === "high" ? "warning" : undefined}
          animate={visible}
        />
        <MetricCell
          label="صندلی مدیر خالی"
          value={h.departmentsWithVacantManagerSeat}
          highlight={
            h.departmentsWithVacantManagerSeat > 0 ? "caution" : undefined
          }
          animate={visible}
        />
      </div>

      {h.positionsWithoutJobLink > 0 ? (
        <p className="text-xs text-text-secondary">
          پست بدون پیوند شغل:{" "}
          <AnimatedStatValue
            value={h.positionsWithoutJobLink}
            active={visible}
            className="font-bold tabular-nums text-text-primary"
          />
        </p>
      ) : null}
    </div>
  );
}

function MetricCell({
  label,
  value,
  highlight,
  animate,
}: {
  label: string;
  value: number;
  highlight?: "warning" | "caution";
  animate: boolean;
}) {
  const valueClass =
    highlight === "warning"
      ? "text-warning"
      : highlight === "caution"
        ? "text-text-primary"
        : "text-text-primary";

  return (
    <div className="rounded-lg bg-background/40 px-3 py-2 ring-1 ring-border/60">
      <p className="text-xs text-text-secondary">{label}</p>
      <p className={`mt-0.5 text-xl font-bold tabular-nums ${valueClass}`}>
        <AnimatedStatValue value={value} active={animate} />
      </p>
    </div>
  );
}