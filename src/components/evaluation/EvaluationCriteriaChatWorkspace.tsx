import { MessageSquare } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import type { EvaluationGoal } from "../../evaluation/api";
import { listLockedGoalsForChat } from "../../evaluation/evaluationGoalContextChat";
import { Button } from "../ui/Button";
import { EvaluationGoalAnchoredAiComposer } from "./EvaluationGoalAnchoredAiComposer";
import { EvaluationGoalCriterionSidePanel } from "./EvaluationGoalCriterionSidePanel";

type SendInput = {
  content: string;
  goalChatContext: {
    goalId: string;
    criterionKind: "SUCCESS" | "LEVEL";
    levelScore?: number;
  };
};

type Props = {
  goals: EvaluationGoal[];
  timeline: ReactNode;
  canPost: boolean;
  isSending: boolean;
  onSend: (input: SendInput) => void;
  disabledReason?: string;
  goalChatBlockedReason?: string;
  composerVariant?: "sticky" | "fullscreen";
  chatEmpty?: boolean;
  hideComposer?: boolean;
};

function CriteriaChatGoalContext({ goal }: { goal: EvaluationGoal | null }) {
  if (!goal) {
    return null;
  }
  const detail = goal.successCriteria?.trim();
  return (
    <section
      className="shrink-0 border-b border-border/50 bg-background/30 px-3 py-2.5 sm:px-4"
      aria-label="هدف انتخاب‌شده"
    >
      <h2 className="text-xs font-bold leading-6 text-text-primary sm:text-sm">
        {goal.title}
      </h2>
      {detail ? (
        <p className="mt-1 max-h-24 overflow-y-auto text-[11px] leading-6 text-text-secondary sm:text-xs">
          {detail}
        </p>
      ) : (
        <p className="mt-1 text-[11px] text-text-secondary">
          توضیح معیار برای این هدف ثبت نشده است.
        </p>
      )}
    </section>
  );
}

function CriteriaChatEmptyState() {
  return (
    <div
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 py-8 text-center"
      aria-hidden
    >
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <MessageSquare className="size-6" aria-hidden />
      </span>
      <p className="mt-4 text-sm font-semibold text-text-primary">
        گفتگو را شروع کنید
      </p>
      <p className="mt-2 max-w-sm text-xs leading-6 text-text-secondary">
        هدف فعال در بالا نمایش داده می‌شود. پیام خود را در کادر پایین بنویسید تا
        دستیار پاسخ دهد.
      </p>
    </div>
  );
}

export function EvaluationCriteriaChatWorkspace({
  goals,
  timeline,
  canPost,
  isSending,
  onSend,
  disabledReason,
  goalChatBlockedReason,
  composerVariant = "fullscreen",
  chatEmpty = false,
  hideComposer = false,
}: Props) {
  const lockedGoals = useMemo(() => listLockedGoalsForChat(goals), [goals]);
  const [selectedGoalId, setSelectedGoalId] = useState("");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const effectiveGoalId =
    selectedGoalId && lockedGoals.some((g) => g.id === selectedGoalId)
      ? selectedGoalId
      : (lockedGoals[0]?.id ?? "");

  const activeGoal =
    lockedGoals.find((g) => g.id === effectiveGoalId) ?? null;

  if (!lockedGoals.length) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {timeline}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-row overflow-hidden" dir="rtl">
      <EvaluationGoalCriterionSidePanel
        goals={goals}
        selectedGoalId={effectiveGoalId}
        onSelectGoalId={setSelectedGoalId}
        mobileOpen={mobileSidebarOpen}
        onMobileOpenChange={setMobileSidebarOpen}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/50 px-3 py-2 lg:hidden">
          <span className="text-xs font-bold text-text-primary">هدف</span>
          <Button
            type="button"
            className="h-9 max-w-[75%] truncate rounded-xl border border-border bg-surface px-3 text-xs font-semibold"
            onClick={() => setMobileSidebarOpen(true)}
          >
            {activeGoal?.title ?? "انتخاب هدف"}
          </Button>
        </div>

        <CriteriaChatGoalContext goal={activeGoal} />

        <div className="relative min-h-0 flex-1 overflow-hidden">
          {chatEmpty ? <CriteriaChatEmptyState /> : null}
          <div className="flex h-full min-h-0 flex-col">{timeline}</div>
        </div>

        {!hideComposer ? (
          <EvaluationGoalAnchoredAiComposer
            canPost={canPost}
            isSending={isSending}
            selectedGoalId={effectiveGoalId}
            onSend={onSend}
            disabledReason={disabledReason}
            goalChatBlockedReason={goalChatBlockedReason}
            variant={composerVariant}
          />
        ) : (
          <div className="shrink-0 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            {disabledReason ? (
              <p className="rounded-xl border border-border/60 bg-surface/60 px-3 py-2.5 text-xs leading-6 text-text-secondary">
                {disabledReason}
              </p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}