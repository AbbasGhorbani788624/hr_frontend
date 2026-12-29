import { Link } from "react-router";
import { evaluationAssignmentStatusLabel } from "../../../evaluation/evaluationParticipationDisplay";

function relationshipLabel(value: string | null | undefined) {
  const labels: Record<string, string> = {
    TOP_DOWN: "ارزیابی توسط مدیر",
    BOTTOM_UP: "ارزیابی توسط کارکنان",
    PEER: "همکار",
    INTERNAL_CUSTOMER: "مشتری داخلی",
    EXTERNAL_CUSTOMER: "مشتری خارجی",
  };
  return value ? (labels[value] ?? value) : "مشخص‌نشده";
}

type Props = {
  cycleName: string;
  relationship: string | null;
  evaluateeDisplayName: string;
  evaluatorDisplayName: string;
  workspaceRoleTitle: string;
  workspaceRoleDetail?: string;
  assignmentStatus: string;
  backTo: string;
  backLabel: string;
  backState?: unknown;
};

export function EvaluationAssignmentWorkspaceHeader({
  cycleName,
  relationship,
  evaluateeDisplayName,
  evaluatorDisplayName,
  workspaceRoleTitle,
  workspaceRoleDetail,
  assignmentStatus,
  backTo,
  backLabel,
  backState,
}: Props) {
  return (
    <header className="rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold text-primary">مدیریت عملکرد</p>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            فضای کار تخصیص
          </h1>
          <p className="text-xs leading-5 text-text-secondary sm:text-sm">
            {cycleName} · {relationshipLabel(relationship)}
          </p>
        </div>
        <Link
          to={backTo}
          state={backState}
          className="shrink-0 text-sm font-semibold text-primary hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          {backLabel}
        </Link>
      </div>
      <div className="mt-3 flex flex-col gap-2 border-t border-border/80 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-text-primary">
            {workspaceRoleTitle}
          </p>
          {workspaceRoleDetail ? (
            <p className="mt-0.5 text-xs leading-5 text-text-secondary">
              {workspaceRoleDetail}
            </p>
          ) : null}
        </div>
        <span className="inline-flex w-fit rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-text-secondary">
          {evaluationAssignmentStatusLabel(assignmentStatus)}
        </span>
      </div>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-lg bg-background/80 px-3 py-2">
          <dt className="text-[11px] text-text-secondary">ارزیابی‌شونده</dt>
          <dd className="mt-0.5 truncate font-semibold text-text-primary">
            {evaluateeDisplayName}
          </dd>
        </div>
        <div className="rounded-lg bg-background/80 px-3 py-2">
          <dt className="text-[11px] text-text-secondary">ارزیاب</dt>
          <dd className="mt-0.5 truncate font-semibold text-text-primary">
            {evaluatorDisplayName}
          </dd>
        </div>
      </dl>
    </header>
  );
}