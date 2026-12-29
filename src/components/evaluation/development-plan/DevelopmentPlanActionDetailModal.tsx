import { Modal } from "../../ui/Modal";
import type { DevelopmentPlan } from "../../../evaluation/developmentPlanApi";
import {
  actionStatusLabel,
  actionTimelineStatus,
} from "../../../evaluation/developmentPlanDisplay";
import { formatPersianDate } from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import {
  actionStepNumber,
  findActionById,
  orderedDevelopmentActions,
  type DateDraftMap,
  type PrerequisiteDraftMap,
  prerequisiteStepRef,
  resolveActionDates,
  resolvePrerequisiteId,
  wouldCreatePrerequisiteCycle,
} from "./developmentPlanActionUtils";
import { DevelopmentPlanEditableDateField } from "./DevelopmentPlanEditableDateField";
import { DevelopmentPlanActionProgressControl } from "./DevelopmentPlanActionProgressControl";
import { DevelopmentPlanTimelineBadge } from "./DevelopmentPlanTimelineBadge";
import type { DevelopmentPlanActionIssue } from "./developmentPlanActionValidation";

export function DevelopmentPlanActionDetailModal({
  open,
  plan,
  actionId,
  dateDraft,
  prerequisiteDraft,
  isDraftPhase,
  readOnly,
  issues,
  onClose,
  onDateDraftChange,
  onPrerequisiteChange,
  onProgressCommit,
}: {
  open: boolean;
  plan: DevelopmentPlan;
  actionId: string | null;
  dateDraft: DateDraftMap;
  prerequisiteDraft: PrerequisiteDraftMap;
  isDraftPhase: boolean;
  readOnly: boolean;
  issues: DevelopmentPlanActionIssue[];
  onClose: () => void;
  onDateDraftChange: (
    actionId: string,
    patch: Partial<{ startDate: string; endDate: string }>,
  ) => void;
  onPrerequisiteChange: (actionId: string, prerequisiteActionId: string | null) => void;
  onProgressCommit?: (actionId: string, progressPercent: number) => void;
}) {
  const action = actionId ? findActionById(plan.actions, actionId) : null;
  if (!open || !action) {
    return null;
  }

  const step = actionStepNumber(action, plan.actions);
  const dates = resolveActionDates(action, dateDraft);
  const withDates = { ...action, ...dates };
  const timeline = actionTimelineStatus(withDates);
  const prereq = prerequisiteStepRef(action, plan.actions, prerequisiteDraft);
  const canEditDates = isDraftPhase && !readOnly;
  const canEditPrerequisite = isDraftPhase && !readOnly;
  const canEditProgress =
    plan.status === "LOCKED" && !readOnly && Boolean(onProgressCommit);

  const prereqOptions = orderedDevelopmentActions(plan.actions).filter(
    (candidate) =>
      candidate.id !== action.id &&
      !wouldCreatePrerequisiteCycle(plan.actions, action.id, candidate.id),
  );

  return (
    <Modal
      isOpen={open}
      title={action.title}
      description={`مرحله ${toFarsiNumber(String(step))} · برنامه توسعه فردی`}
      onClose={onClose}
      size="lg"
    >
      <MotionDiv className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <DevelopmentPlanTimelineBadge status={timeline} />
          <span className="text-sm text-text-secondary">
            {actionStatusLabel(withDates)}
          </span>
        </div>

        <div>
          <h3 className="text-sm font-bold text-text-primary">شرح اجرا</h3>
          <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap text-sm leading-7 text-text-secondary">
            {action.description}
          </p>
        </div>

        {canEditPrerequisite ? (
          <label className="block text-xs font-semibold text-text-primary">
            پیش‌نیاز
            <select
              value={resolvePrerequisiteId(action, prerequisiteDraft) ?? ""}
              onChange={(event) => {
                const value = event.currentTarget.value;
                onPrerequisiteChange(action.id, value ? value : null);
              }}
              className="mt-1.5 h-10 w-full max-w-md rounded-xl border border-border bg-background px-3 text-sm"
            >
              <option value="">بدون پیش‌نیاز</option>
              {prereqOptions.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  مرحله {toFarsiNumber(String(actionStepNumber(candidate, plan.actions)))}:{" "}
                  {candidate.title.length > 60
                    ? `${candidate.title.slice(0, 60)}…`
                    : candidate.title}
                </option>
              ))}
            </select>
          </label>
        ) : prereq ? (
          <p className="text-sm text-text-secondary">
            پیش‌نیاز: مرحله {toFarsiNumber(String(prereq.step))} — {prereq.title}
          </p>
        ) : null}

        {canEditDates ? (
          <MotionDiv className="grid gap-3 sm:grid-cols-2">
            <DevelopmentPlanEditableDateField
              label="تاریخ شروع"
              value={dates.startDate}
              invalid={issues.some((i) => i.code.includes("START") || i.code.includes("END"))}
              onChange={(value) => onDateDraftChange(action.id, { startDate: value })}
            />
            <DevelopmentPlanEditableDateField
              label="تاریخ پایان"
              value={dates.endDate}
              invalid={issues.some((i) => i.code === "END_BEFORE_START")}
              onChange={(value) => onDateDraftChange(action.id, { endDate: value })}
            />
          </MotionDiv>
        ) : (
          <p className="text-sm text-text-secondary">
            {formatPersianDate(dates.startDate)} – {formatPersianDate(dates.endDate)}
          </p>
        )}

        {issues.length > 0 ? (
          <ul className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
            {issues.map((issue) => (
              <li key={issue.code}>{issue.messageFa}</li>
            ))}
          </ul>
        ) : null}

        {canEditProgress && onProgressCommit ? (
          <DevelopmentPlanActionProgressControl
            progressPercent={action.progressPercent}
            onCommit={(value) => onProgressCommit(action.id, value)}
          />
        ) : null}
      </MotionDiv>
    </Modal>
  );
}

function MotionDiv({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={className}>{children}</div>;
}