import { AlertCircle } from "lucide-react";
import { Link } from "react-router";
import { useState } from "react";
import { useAdminGoalApprovalsQueue } from "../../../evaluation/hooks/useAdminGoalApprovalsQueue";
import { getEvaluationErrorMessage } from "../../../evaluation/evaluationErrorCopy";
import { formatPersianDateTime } from "../../../evaluation/evaluationParticipationDisplay";
import {
  participationAssignmentWorkspaceHref,
  participationWorkspaceLinkFromState,
} from "./participationAssignmentWorkspace";
import { resolveParticipationAction } from "../../../evaluation/participationActionPolicy";
import type { AdminGoalApprovalQueueItem } from "../../../evaluation/hooks/useAdminGoalApprovalsQueue";
import { ParticipationAdminGoalApprovalHistoryPanel } from "./ParticipationAdminGoalApprovalHistoryPanel";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

type AdminCartableTab = "pending" | "history";

export function ParticipationAdminApprovalsPanel({
  companyId,
}: {
  companyId: string;
}) {
  const [tab, setTab] = useState<AdminCartableTab>("pending");
  const queueQuery = useAdminGoalApprovalsQueue(companyId, true);
  const pendingCount = queueQuery.data?.length ?? 0;

  return (
    <div id="admin-goal-approvals" className="space-y-5">
      <div
        className="flex flex-wrap gap-2 border-b border-border pb-2"
        role="tablist"
        aria-label="کارتابل مدیر شرکت"
      >
        <TabButton
          active={tab === "pending"}
          onClick={() => setTab("pending")}
          label="در انتظار تأیید"
          count={pendingCount}
        />
        <TabButton
          active={tab === "history"}
          onClick={() => setTab("history")}
          label="تاریخچه تأییدها"
        />
      </div>

      {tab === "pending" ? (
        <section role="tabpanel" aria-labelledby="admin-tab-pending">
          <PendingApprovalsSection queueQuery={queueQuery} />
        </section>
      ) : (
        <section role="tabpanel" aria-labelledby="admin-tab-history">
          <h2 className="text-sm font-bold text-text-primary">
            تأییدهای انجام‌شده توسط شما
          </h2>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            لیست اهداف عملکردی که به‌عنوان مدیر شرکت تأیید کرده‌اید؛ با جستجو و
            صفحه‌بندی.
          </p>
          <div className="mt-4">
            <ParticipationAdminGoalApprovalHistoryPanel companyId={companyId} />
          </div>
        </section>
      )}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`h-10 rounded-lg px-4 text-sm font-bold transition-colors ${
        active
          ? "bg-primary text-white"
          : "text-text-secondary hover:bg-background hover:text-text-primary"
      }`}
    >
      {label}
      {typeof count === "number" ? (
        <span className="ms-1.5 text-xs font-normal opacity-90">
          ({toFarsiNumber(String(count))})
        </span>
      ) : null}
    </button>
  );
}

function PendingApprovalsSection({
  queueQuery,
}: {
  queueQuery: ReturnType<typeof useAdminGoalApprovalsQueue>;
}) {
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
    <>
      <h2 id="admin-approvals-actions" className="text-sm font-bold text-text-primary">
        اقدامات و پیگیری
      </h2>
      <p className="mt-1 text-xs leading-5 text-text-secondary">
        تأیید اهداف ارسال‌شده برای توافق سه‌طرفه در دوره‌های فعال شرکت.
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
    </>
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