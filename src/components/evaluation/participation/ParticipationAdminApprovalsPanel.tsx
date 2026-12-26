import { AlertCircle } from "lucide-react";
import { Link } from "react-router";
import { useAdminGoalApprovalsQueue } from "../../../evaluation/hooks/useAdminGoalApprovalsQueue";
import { getEvaluationErrorMessage } from "../../../evaluation/evaluationErrorCopy";
import { formatPersianDateTime } from "../../../evaluation/evaluationParticipationDisplay";
import {
  participationAssignmentWorkspaceHref,
  participationWorkspaceLinkFromState,
} from "./participationAssignmentWorkspace";
import { resolveParticipationAction } from "../../../evaluation/participationActionPolicy";
import type { AdminGoalApprovalQueueItem } from "../../../evaluation/hooks/useAdminGoalApprovalsQueue";

export function ParticipationAdminApprovalsPanel({
  companyId,
}: {
  companyId: string;
}) {
  const queueQuery = useAdminGoalApprovalsQueue(companyId, true);

  if (queueQuery.isLoading) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        در حال بارگذاری صف تأیید اهداف…
      </p>
    );
  }

  if (queueQuery.error) {
    return (
      <p
        className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
        role="alert"
      >
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
        {getEvaluationErrorMessage(
          queueQuery.error,
          "دریافت صف تأیید اهداف انجام نشد.",
        )}
      </p>
    );
  }

  const pending = queueQuery.data ?? [];

  return (
    <div className="space-y-5">
      <section aria-labelledby="admin-approvals-actions">
        <h2
          id="admin-approvals-actions"
          className="text-sm font-bold text-text-primary"
        >
          اقدامات و پیگیری
        </h2>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          تأیید اهداف ارسال‌شده برای توافق سه‌طرفه در دوره‌های فعال شرکت. این
          نما جایگزین صفحهٔ مدیریت ارزیابی نیست.
        </p>
        {pending.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary" role="status">
            مورد در انتظار تأیید مدیر شرکت یافت نشد.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {pending.map((item) => (
              <AdminPendingRow key={item.id} item={item} />
            ))}
          </ul>
        )}
      </section>

      
    </div>
  );
}

function AdminPendingRow({ item }: { item: AdminGoalApprovalQueueItem }) {
  const evaluateeName = item.evaluatee?.name ?? "ارزیابی‌شونده";
  const cycleName = item.cycle?.name ?? "دوره فعال";
  const policyAssignment = {
    ...item,
    participationRole: null,
    phaseOverdue: item.phaseOverdue ?? false,
    phaseTimeline: item.phaseTimeline,
    currentPhaseRemainingMs: null,
  };
  const actionState = resolveParticipationAction(policyAssignment, "admin");
  const { tab, cta } = participationWorkspaceLinkFromState(
    policyAssignment,
    actionState,
  );

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-border bg-background/40 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-semibold text-text-primary">{evaluateeName}</p>
        <p className="mt-0.5 text-xs text-text-secondary">{cycleName}</p>
        <p className="mt-1 text-xs text-primary">
          {actionState.hintFa}
          {item.goalsSubmittedForAgreementAt
            ? ` · ${formatPersianDateTime(item.goalsSubmittedForAgreementAt)}`
            : ""}
        </p>
      </div>
      <Link
        to={participationAssignmentWorkspaceHref(item.id, tab, {
          cartableView: "admin",
        })}
        className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-primary px-3 text-xs font-semibold text-white hover:bg-primary/90"
      >
        {cta}
        <span aria-hidden> ←</span>
      </Link>
    </li>
  );
}