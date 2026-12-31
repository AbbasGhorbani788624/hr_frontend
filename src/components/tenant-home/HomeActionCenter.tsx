import { Link } from "react-router";
import { Bell, ChevronLeft, History, Target, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { TenantHomeOverview } from "../../tenant-home/types";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type ActionCardProps = {
  title: string;
  value: number;
  explanation: string;
  actionLabel: string;
  to: string;
  icon: LucideIcon;
  emphasis: "none" | "attention" | "urgent";
};

function ActionCard({
  title,
  value,
  explanation,
  actionLabel,
  to,
  icon: Icon,
  emphasis,
}: ActionCardProps) {
  const emphasisStyles = {
    none: "ring-border/80 bg-surface",
    attention: "ring-warning/35 bg-warning-subtle/25",
    urgent: "ring-danger/30 bg-danger-subtle/20",
  }[emphasis];

  const valueTone =
    emphasis === "urgent"
      ? "text-danger"
      : emphasis === "attention"
        ? "text-warning"
        : "text-text-primary";

  return (
    <Link
      to={to}
      className={`flex h-full min-h-[7.5rem] flex-col rounded-xl p-3 ring-1 transition hover:ring-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${emphasisStyles}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-text-secondary">{title}</p>
        <span
          className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
            emphasis === "none" ? "bg-primary-light text-primary" : "bg-surface text-current"
          }`}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className={`mt-2 text-2xl font-bold tabular-nums leading-none ${valueTone}`}>
        {toFarsiNumber(String(value))}
      </p>
      <p className="mt-1.5 line-clamp-2 flex-1 text-[11px] leading-relaxed text-text-muted">
        {explanation}
      </p>
      <span className="mt-2 inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary">
        {actionLabel}
        <ChevronLeft className="size-3" aria-hidden />
      </span>
    </Link>
  );
}

type HomeActionCenterProps = {
  actions: TenantHomeOverview["actions"];
  allWorkflowZeros: boolean;
};

export function HomeActionCenter({ actions, allWorkflowZeros }: HomeActionCenterProps) {
  const cards: ActionCardProps[] = [
    {
      title: "انتساب ناقص",
      value: actions.incompleteOrgPlacements,
      explanation:
        actions.activeEmployees > 0
          ? `از ${toFarsiNumber(String(actions.activeEmployees))} کارمند فعال`
          : "بدون کارمند فعال",
      actionLabel: "کارکنان",
      to: "/people",
      icon: Users,
      emphasis: actions.incompleteOrgPlacements > 0 ? "attention" : "none",
    },
    {
      title: "تأیید اهداف",
      value: actions.pendingGoalApprovals,
      explanation: "منتظر تأیید مدیر شرکت",
      actionLabel: "کارتابل اهداف",
      to: "/evaluation/participation?view=admin&adminGoals=1",
      icon: Target,
      emphasis: actions.pendingGoalApprovals > 0 ? "urgent" : "none",
    },
    {
      title: "نسخه ساختار",
      value: actions.structureVersionsInWorkflow,
      explanation:
        actions.structureVersionsProposed > 0
          ? `${toFarsiNumber(String(actions.structureVersionsProposed))} پیشنهادی`
          : "در گردش تأیید",
      actionLabel: "نسخه‌ها",
      to: "/org-structure/versions",
      icon: History,
      emphasis: actions.structureVersionsInWorkflow > 0 ? "attention" : "none",
    },
    {
      title: "اعلان اقدام",
      value: actions.notificationsActionRequired,
      explanation:
        actions.notificationsUnread > 0
          ? `${toFarsiNumber(String(actions.notificationsUnread))} خوانده‌نشده`
          : "نیازمند رسیدگی",
      actionLabel: "اعلان‌ها",
      to: "/notifications?filter=action_required",
      icon: Bell,
      emphasis: actions.notificationsActionRequired > 0 ? "attention" : "none",
    },
  ];

  return (
    <section aria-labelledby="home-actions-title" className="space-y-3">
     
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <ActionCard key={card.title} {...card} />
        ))}
      </div>
    </section>
  );
}