import type { KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "react-router";
import {
  developmentPlanHref,
  type DevelopmentPlanPageFrom,
} from "./developmentPlanRoutes";
import type { DevelopmentPlan, DevelopmentPlanAction } from "../../../evaluation/developmentPlanApi";
import { actionStatusLabel } from "../../../evaluation/developmentPlanDisplay";
import { formatPersianDate } from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import type { DevelopmentPlanActionIssue } from "./developmentPlanActionValidation";
import {
  actionStepNumber,
  type DateDraftMap,
  type PrerequisiteDraftMap,
  prerequisiteStepRef,
  resolveActionDates,
  timelineStatusForDraft,
} from "./developmentPlanActionUtils";
import { DevelopmentPlanTimelineBadge } from "./DevelopmentPlanTimelineBadge";

export function DevelopmentPlanActionsListView({
  plan,
  dateDraft,
  prerequisiteDraft,
  isDraftPhase,
  readOnly,
  expandedActionId,
  openOnPlanPage,
  planPageFrom,
  onToggleExpand,
  onOpenDetail,
  onGoToPrerequisite,
  issuesForAction,
}: {
  plan: DevelopmentPlan;
  dateDraft: DateDraftMap;
  prerequisiteDraft: PrerequisiteDraftMap;
  isDraftPhase: boolean;
  readOnly: boolean;
  expandedActionId: string | null;
  openOnPlanPage?: boolean;
  planPageFrom?: DevelopmentPlanPageFrom;
  onToggleExpand: (actionId: string) => void;
  onOpenDetail: (actionId: string) => void;
  onGoToPrerequisite: (actionId: string) => void;
  issuesForAction: (actionId: string) => DevelopmentPlanActionIssue[];
}) {
  const actions = [...plan.actions].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-2">
      <div
        className="hidden items-center gap-2 border-b border-border pb-2 text-xs font-semibold text-text-secondary md:grid"
        style={{
          gridTemplateColumns: isDraftPhase
            ? "2.5rem minmax(0,1fr) 5rem 6.5rem 6.5rem 7rem 2rem"
            : "2.5rem minmax(0,1fr) 5rem 6.5rem 6.5rem 6rem 5rem 2rem",
        }}
        aria-hidden
      >
        <span>#</span>
        <span>عنوان</span>
        <span>پیش‌نیاز</span>
        <span>شروع</span>
        <span>پایان</span>
        {isDraftPhase ? <span>زمان‌بندی</span> : <span>وضعیت / پیشرفت</span>}
        {!isDraftPhase ? <span>زمان‌بندی</span> : null}
        <span />
      </div>

      <ul className="space-y-1" role="list">
        {actions.map((action) => (
          <li key={action.id} id={`dev-plan-action-${action.id}`}>
            <ActionRow
              action={action}
              plan={plan}
              dateDraft={dateDraft}
              prerequisiteDraft={prerequisiteDraft}
              isDraftPhase={isDraftPhase}
              readOnly={readOnly}
              expanded={!openOnPlanPage && expandedActionId === action.id}
              openOnPlanPage={openOnPlanPage}
              planPageFrom={planPageFrom}
              onToggleExpand={() => onToggleExpand(action.id)}
              onOpenDetail={() => onOpenDetail(action.id)}
              onGoToPrerequisite={onGoToPrerequisite}
              issues={issuesForAction(action.id)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActionRow({
  action,
  plan,
  dateDraft,
  prerequisiteDraft,
  isDraftPhase,
  readOnly,
  expanded,
  openOnPlanPage,
  planPageFrom = "participation",
  onToggleExpand,
  onOpenDetail,
  onGoToPrerequisite,
  issues,
}: {
  action: DevelopmentPlanAction;
  plan: DevelopmentPlan;
  dateDraft: DateDraftMap;
  prerequisiteDraft: PrerequisiteDraftMap;
  isDraftPhase: boolean;
  readOnly: boolean;
  expanded: boolean;
  openOnPlanPage?: boolean;
  planPageFrom?: DevelopmentPlanPageFrom;
  onToggleExpand: () => void;
  onOpenDetail: () => void;
  onGoToPrerequisite: (actionId: string) => void;
  issues: DevelopmentPlanActionIssue[];
}) {
  const planActionTo = developmentPlanHref(
    plan.assignmentId,
    planPageFrom,
    action.id,
  );
  const step = actionStepNumber(action, plan.actions);
  const prereq = prerequisiteStepRef(action, plan.actions, prerequisiteDraft);
  const dates = resolveActionDates(action, dateDraft);
  const timeline = timelineStatusForDraft(action, dateDraft);
  const statusLabel = actionStatusLabel(actionWithDates(action, dates));
  const articleClassName = `rounded-xl border bg-surface/80 transition-colors ${
    issues.length > 0 ? "border-danger/40" : "border-border/80"
  } ${openOnPlanPage ? "hover:border-primary/35 hover:bg-primary/5" : ""}`;

  const inner = (
    <>
      {/* Mobile card */}
      <div className="space-y-2 p-3 md:hidden">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <span className="text-xs font-bold text-primary">
              {toFarsiNumber(String(step))}
            </span>
            <h3 className="mt-0.5 line-clamp-2 text-sm font-bold text-text-primary">
              {action.title}
            </h3>
          </div>
          <DevelopmentPlanTimelineBadge status={timeline} />
        </div>
        <dl className="grid grid-cols-2 gap-2 text-xs text-text-secondary">
          <div>
            <dt>شروع</dt>
            <dd className="font-semibold text-text-primary">
              {formatPersianDate(dates.startDate)}
            </dd>
          </div>
          <div>
            <dt>پایان</dt>
            <dd className="font-semibold text-text-primary">
              {formatPersianDate(dates.endDate)}
            </dd>
          </div>
          <div className="col-span-2">
            <dt>پیش‌نیاز</dt>
            <dd>{prereqNode(prereq, onGoToPrerequisite)}</dd>
          </div>
          {!isDraftPhase ? (
            <div className="col-span-2">
              <dt>پیشرفت</dt>
              <dd>{toFarsiNumber(String(action.progressPercent))}٪</dd>
            </div>
          ) : null}
        </dl>
        <RowActions
          expanded={expanded}
          openOnPlanPage={openOnPlanPage}
          canEditScheduling={isDraftPhase && !readOnly}
          onToggleExpand={onToggleExpand}
          onOpenDetail={onOpenDetail}
        />
      </div>

      {/* Desktop row */}
      <ButtonRow
        className="hidden md:grid md:items-center md:gap-2 md:p-2.5"
        style={{
          gridTemplateColumns: isDraftPhase
            ? "2.5rem minmax(0,1fr) 5rem 6.5rem 6.5rem 7rem 2rem"
            : "2.5rem minmax(0,1fr) 5rem 6.5rem 6.5rem 6rem 5rem 2rem",
        }}
        {...(openOnPlanPage
          ? {}
          : {
              onClick: () => onToggleExpand(),
              onKeyDown: (event: KeyboardEvent) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onToggleExpand();
                }
              },
              tabIndex: 0,
              role: "button" as const,
              "aria-expanded": expanded,
            })}
      >
        <span className="text-center text-xs font-bold text-primary">
          {toFarsiNumber(String(step))}
        </span>
        <span className="min-w-0">
          <span className="line-clamp-1 text-sm font-bold text-text-primary" title={action.title}>
            {action.title}
          </span>
        </span>
        <span className="text-xs text-text-secondary">
          {prereqNode(prereq, onGoToPrerequisite, true)}
        </span>
        <span className="text-xs font-medium text-text-primary">
          {formatPersianDate(dates.startDate)}
        </span>
        <span className="text-xs font-medium text-text-primary">
          {formatPersianDate(dates.endDate)}
        </span>
        {isDraftPhase ? (
          <DevelopmentPlanTimelineBadge status={timeline} />
        ) : (
          <span className="text-xs text-text-secondary">
            <span className="block font-semibold text-text-primary">{statusLabel}</span>
            <span>{toFarsiNumber(String(action.progressPercent))}٪</span>
          </span>
        )}
        {!isDraftPhase ? <DevelopmentPlanTimelineBadge status={timeline} /> : null}
        {openOnPlanPage ? (
          <span className="text-[10px] font-bold text-primary">صفحه برنامه</span>
        ) : (
          <ChevronDown
            className={`size-4 shrink-0 text-text-secondary transition-transform ${expanded ? "rotate-180" : ""}`}
            aria-hidden
          />
        )}
      </ButtonRow>

      {issues.length > 0 ? (
        <ul className="border-t border-danger/20 px-3 py-2 text-xs text-danger md:px-2.5">
          {issues.map((issue) => (
            <li key={issue.code}>{issue.messageFa}</li>
          ))}
        </ul>
      ) : null}

      {!openOnPlanPage && expanded ? (
        <div className="border-t border-border/60 px-3 py-3 text-sm md:px-2.5">
          <p className="line-clamp-4 whitespace-pre-wrap leading-7 text-text-secondary">
            {action.description}
          </p>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onOpenDetail();
            }}
            className="mt-3 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-bold text-primary"
          >
            {isDraftPhase && !readOnly
              ? "ویرایش تاریخ، پیش‌نیاز و جزئیات"
              : "مشاهده جزئیات"}
          </button>
        </div>
      ) : null}
    </>
  );

  if (openOnPlanPage) {
    return (
      <Link
        to={planActionTo}
        className={`block ${articleClassName}`}
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest("[data-prereq-link]")
          ) {
            event.preventDefault();
          }
        }}
      >
        {inner}
      </Link>
    );
  }

  return <article className={articleClassName}>{inner}</article>;
}

function prereqNode(
  prereq: ReturnType<typeof prerequisiteStepRef>,
  onGo: (id: string) => void,
  compact = false,
) {
  if (!prereq) {
    return <span>—</span>;
  }
  return (
    <button
      type="button"
      title={prereq.title}
      onClick={(event) => {
        event.stopPropagation();
        onGo(prereq.id);
      }}
      className="font-semibold text-primary hover:underline"
      data-prereq-link
    >
      {compact
        ? toFarsiNumber(String(prereq.step))
        : `مرحله ${toFarsiNumber(String(prereq.step))}`}
    </button>
  );
}

function RowActions({
  expanded,
  openOnPlanPage,
  canEditScheduling,
  onToggleExpand,
  onOpenDetail,
}: {
  expanded: boolean;
  openOnPlanPage?: boolean;
  canEditScheduling: boolean;
  onToggleExpand: () => void;
  onOpenDetail: () => void;
}) {
  if (openOnPlanPage) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onToggleExpand();
        }}
        className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold"
        aria-expanded={expanded}
      >
        {expanded ? "بستن خلاصه" : "خلاصه"}
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onOpenDetail();
        }}
        className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary"
      >
        {canEditScheduling ? "جزئیات و ویرایش" : "مشاهده جزئیات"}
      </button>
    </div>
  );
}

function actionWithDates(
  action: DevelopmentPlanAction,
  dates: { startDate: string; endDate: string },
) {
  return { ...action, ...dates };
}

function ButtonRow(props: React.ComponentProps<"div">) {
  return <div {...props} />;
}