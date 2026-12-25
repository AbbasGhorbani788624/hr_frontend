import { ClipboardList, LoaderCircle } from "lucide-react";
import { useNavigate } from "react-router";
import type { EvaluationSelfAssessment } from "../../evaluation/api";
import {
  selfAssessmentStatusLabel,
} from "../../evaluation/evaluationAiChatFormat";
import { TRI_PARTY_GOALS_GATE_MESSAGE } from "../../evaluation/evaluationGoalAgreementDisplay";

const SELF_ASSESSMENT_CHAT_HASH = "self-assessment-chat";

type Props = {
  companyId: string;
  assignmentId: string;
  isEvaluatee: boolean;
  isEvaluator: boolean;
  areGoalsLocked: boolean;
  isInitialActive: boolean;
  assessment: EvaluationSelfAssessment | null | undefined;
  isAssessmentLoading: boolean;
  isGoalsAgreementLoading?: boolean;
};

export function SelfAssessmentHubCard({
  assignmentId,
  isEvaluatee,
  isEvaluator,
  areGoalsLocked,
  isInitialActive,
  assessment,
  isAssessmentLoading,
  isGoalsAgreementLoading = false,
}: Props) {
  const navigate = useNavigate();

  const displayStatus = assessment?.displayStatus ?? "NOT_STARTED";
  const hasFormQuestions =
    (assessment?.formSchema?.questions?.length ?? 0) > 0;
  const needsForm =
    displayStatus === "NOT_STARTED" || displayStatus === "DRAFT";
  const statusLabel =
    displayStatus === "DRAFT" && !hasFormQuestions
      ? "شروع نشده"
      : selfAssessmentStatusLabel(displayStatus);

  const openSelfAssessmentChat = () => {
    const params = new URLSearchParams();
    params.set("tab", "INITIAL");
    if (displayStatus === "NOT_STARTED" || (displayStatus === "DRAFT" && !hasFormQuestions)) {
      params.set("intent", "start-self-assessment");
    } else {
      params.set("intent", "open-self-assessment-chat");
    }
    navigate(
      `/evaluation/assignments/${encodeURIComponent(assignmentId)}?${params.toString()}#${SELF_ASSESSMENT_CHAT_HASH}`,
    );
  };

  if (!isEvaluatee && !isEvaluator) {
    return null;
  }

  if (!isInitialActive) {
    return null;
  }

  if (isAssessmentLoading || isGoalsAgreementLoading) {
    return (
      <section className="mt-6 flex items-center gap-2 rounded-2xl border border-border bg-surface p-6 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        در حال بارگذاری وضعیت خودارزیابی…
      </section>
    );
  }

  if (isInitialActive && !areGoalsLocked) {
    return (
      <section className="mt-6 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm leading-6 text-text-secondary">
        {TRI_PARTY_GOALS_GATE_MESSAGE}
      </section>
    );
  }

  return (
    <section className="mt-6 rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/5 via-surface to-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-primary">الزام مرحله آغاز دوره</p>
          <h2 className="mt-1 text-base font-bold text-text-primary">
            خودارزیابی
          </h2>
          <p className="mt-2 text-xs leading-6 text-text-secondary">
            پس از قفل شدن اهداف عملکردی، ارزیابی‌شونده باید در چت با دستیار فرم
            خودارزیابی را تکمیل و ارسال کند. هر سؤال همان اهداف با معیار موفقیت و
            مقیاس توافق‌شده است؛ فیلد توضیحات تکمیلی اختیاری در پایان همان فرم
            داخل چت است. اگر تا پایان مهلت این مرحله انجام نشود، تخصیص بسته
            می‌شود و مدیر شرکت مطلع می‌شود.
          </p>
          <dl className="mt-3">
            <div className="inline-block rounded-xl border border-border bg-background/60 px-3 py-2 text-xs">
              <dt className="text-text-secondary">وضعیت</dt>
              <dd className="mt-0.5 font-semibold text-text-primary">
                {statusLabel}
              </dd>
            </div>
          </dl>
        </div>
        {isEvaluatee && needsForm ? (
          <button
            type="button"
            onClick={openSelfAssessmentChat}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90"
          >
            <ClipboardList className="size-4" aria-hidden="true" />
            خودارزیابی
          </button>
        ) : isEvaluatee && !needsForm ? (
          <button
            type="button"
            onClick={() => {
              const params = new URLSearchParams();
              params.set("tab", "INITIAL");
              params.set("intent", "open-self-assessment-chat");
              navigate(
                `/evaluation/assignments/${encodeURIComponent(assignmentId)}?${params.toString()}#${SELF_ASSESSMENT_CHAT_HASH}`,
              );
            }}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-primary/35 bg-surface px-5 text-sm font-semibold text-primary"
          >
            مشاهده در چت
          </button>
        ) : null}
      </div>
      {isEvaluator ? (
        <p className="mt-3 text-xs leading-5 text-text-secondary">
          پس از شروع خودارزیابی توسط ارزیابی‌شونده، می‌توانید همان گفتگو را
          مشاهده کنید.
        </p>
      ) : null}
    </section>
  );
}

export { SELF_ASSESSMENT_CHAT_HASH };