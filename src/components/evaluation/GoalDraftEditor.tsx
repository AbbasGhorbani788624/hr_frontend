import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Circle,
  LoaderCircle,
} from "lucide-react";
import type { EvaluationGoal, EvaluationGoalInput } from "../../evaluation/api";
import {
  computeGoalReviewProgress,
  moveGoal,
  sortedRatingLevels,
  toGoalDraft,
  toGoalInputs,
  updateGoal,
  validateGoalInputs,
  validateSingleGoalInput,
  type GoalDraft,
} from "../../evaluation/goalDraftEditorModel";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const goalScaleDescriptionClassName =
  "mt-1 max-h-40 min-h-[4.5rem] w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const goalSuccessCriteriaClassName =
  "mt-1 max-h-48 min-h-[4.5rem] w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

type Props = {
  goals: EvaluationGoal[];
  isBusy: boolean;
  onDirtyChange: (dirty: boolean) => void;
  onSendForAgreement: (goals: EvaluationGoalInput[]) => void;
  isSendingForAgreement: boolean;
  sendForAgreementLabel?: string;
  sendForAgreementPendingLabel?: string;
};

export function GoalDraftEditor({
  goals,
  isBusy,
  onDirtyChange,
  onSendForAgreement,
  isSendingForAgreement,
  sendForAgreementLabel,
  sendForAgreementPendingLabel,
}: Props) {
  const [drafts, setDrafts] = useState<GoalDraft[]>(() =>
    goals.map(toGoalDraft),
  );
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [activeLevelByGoal, setActiveLevelByGoal] = useState<
    Record<string, number>
  >({});
  const [showAllLevelsByGoal, setShowAllLevelsByGoal] = useState<
    Record<string, boolean>
  >({});

  const inputs = useMemo(() => toGoalInputs(drafts), [drafts]);
  const validationMessage = useMemo(() => validateGoalInputs(inputs), [inputs]);
  const progress = useMemo(
    () => computeGoalReviewProgress(inputs),
    [inputs],
  );

  const changeDrafts = (update: (current: GoalDraft[]) => GoalDraft[]) => {
    setDrafts(update);
    onDirtyChange(true);
  };

  const sendLabel = sendForAgreementLabel ?? "ارسال برای توافق";
  const sendPendingLabel =
    sendForAgreementPendingLabel ?? "در حال ارسال...";

  const toggleExpanded = (clientKey: string) => {
    setExpandedKey((current) => (current === clientKey ? null : clientKey));
  };

  const setActiveLevel = (clientKey: string, score: number) => {
    setActiveLevelByGoal((current) => ({ ...current, [clientKey]: score }));
  };

  const getActiveLevel = (goal: GoalDraft) =>
    activeLevelByGoal[goal.clientKey] ?? 3;

  return (
    <section className="relative rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div>
        <h2 className="font-bold text-text-primary">بازبینی و ویرایش اهداف</h2>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          هر هدف را باز کنید، جزئیات را ویرایش کنید و سپس هدف بعدی را بررسی
          کنید. افزودن یا حذف هدف دستی امکان‌پذیر نیست.
        </p>
      </div>

      {drafts.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-secondary">
          ابتدا با پیشنهاد هوش مصنوعی اهداف را ایجاد کنید.
        </p>
      ) : (
        <>
          <GoalDraftReviewSummary progress={progress} />

          <ol className="mt-4 space-y-2 pb-28">
            {drafts.map((goal, index) => {
              const input = inputs[index];
              const goalError = input
                ? validateSingleGoalInput(input, index)
                : null;
              const isComplete = !goalError;
              const isExpanded = expandedKey === goal.clientKey;
              const levels = sortedRatingLevels(goal);
              const activeScore = getActiveLevel(goal);
              const showAllLevels = showAllLevelsByGoal[goal.clientKey] ?? false;

              return (
                <li
                  key={goal.clientKey}
                  className={`overflow-hidden rounded-xl border transition-colors duration-200 ${
                    isExpanded
                      ? "border-primary/40 bg-background/40 shadow-sm"
                      : "border-border bg-background/20 hover:border-primary/25"
                  }`}
                >
                  <div className="flex items-start gap-2 p-3 sm:p-4">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => toggleExpanded(goal.clientKey)}
                      className="min-w-0 flex-1 text-right"
                      aria-expanded={isExpanded}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
                          {toFarsiNumber(String(index + 1))}
                        </span>
                        <h3 className="min-w-0 flex-1 truncate text-sm font-bold text-text-primary sm:text-base">
                          {goal.title.trim() || "بدون عنوان"}
                        </h3>
                        {isComplete ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                            <Check className="size-3" aria-hidden />
                            آماده
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-semibold text-warning">
                            <Circle className="size-3" aria-hidden />
                            نیاز به بازبینی
                          </span>
                        )}
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-text-secondary">
                        {goal.successCriteria.trim() ||
                          "معیار موفقیت وارد نشده است."}
                      </p>
                      <GoalScaleMiniRail levels={levels} className="mt-3" />
                    </button>

                    <div className="flex shrink-0 flex-col items-center gap-1">
                      <Button
                        type="button"
                        aria-label="انتقال هدف به بالا"
                        disabled={index === 0 || isBusy}
                        onClick={() =>
                          changeDrafts((current) =>
                            moveGoal(current, index, -1),
                          )
                        }
                        className="size-8 rounded-lg border border-border text-text-secondary disabled:opacity-40"
                      >
                        <ArrowUp className="size-4" aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        aria-label="انتقال هدف به پایین"
                        disabled={index === drafts.length - 1 || isBusy}
                        onClick={() =>
                          changeDrafts((current) =>
                            moveGoal(current, index, 1),
                          )
                        }
                        className="size-8 rounded-lg border border-border text-text-secondary disabled:opacity-40"
                      >
                        <ArrowDown className="size-4" aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        onClick={() => toggleExpanded(goal.clientKey)}
                        disabled={isBusy}
                        className="mt-1 h-8 rounded-lg border border-primary/30 px-2 text-[11px] font-semibold text-primary"
                      >
                        {isExpanded ? "بستن" : "ویرایش"}
                      </Button>
                      <ChevronDown
                        className={`size-4 text-text-secondary transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                        aria-hidden
                      />
                    </div>
                  </div>

                  <div
                    className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                      isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      {isExpanded ? (
                        <div className="border-t border-border px-3 pb-4 pt-3 sm:px-4">
                          <label className="block text-xs font-semibold text-text-secondary">
                            عنوان هدف
                            <Input
                              value={goal.title}
                              maxLength={300}
                              disabled={isBusy}
                              onChange={(event) => {
                                const title = event.currentTarget.value;
                                changeDrafts((current) =>
                                  updateGoal(
                                    current,
                                    goal.clientKey,
                                    (item) => ({ ...item, title }),
                                  ),
                                );
                              }}
                              className={fieldClassName}
                            />
                          </label>
                          <label className="mt-3 block text-xs font-semibold text-text-secondary">
                            معیار موفقیت
                            <Textarea
                              value={goal.successCriteria}
                              maxLength={5000}
                              disabled={isBusy}
                              onChange={(event) => {
                                const successCriteria =
                                  event.currentTarget.value;
                                changeDrafts((current) =>
                                  updateGoal(
                                    current,
                                    goal.clientKey,
                                    (item) => ({
                                      ...item,
                                      successCriteria,
                                    }),
                                  ),
                                );
                              }}
                              className={goalSuccessCriteriaClassName}
                            />
                          </label>

                          <fieldset className="mt-4 rounded-xl border border-border/80 bg-surface/80 p-3">
                            <legend className="px-1 text-xs font-semibold text-text-secondary">
                              مقیاس پنج‌سطحی
                            </legend>

                            <GoalLevelSegmentedControl
                              levels={levels}
                              activeScore={activeScore}
                              disabled={isBusy}
                              onSelect={(score) =>
                                setActiveLevel(goal.clientKey, score)
                              }
                            />

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[11px] text-text-secondary">
                                سطح فعال:{" "}
                                <span className="font-semibold text-text-primary">
                                  {toFarsiNumber(String(activeScore))}
                                </span>
                              </p>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setShowAllLevelsByGoal((current) => ({
                                    ...current,
                                    [goal.clientKey]:
                                      !current[goal.clientKey],
                                  }))
                                }
                                className="text-[11px] font-semibold text-primary hover:underline disabled:opacity-50"
                              >
                                {showAllLevels
                                  ? "بستن نمایش همه سطوح"
                                  : "مشاهده همه سطوح"}
                              </button>
                            </div>

                            {showAllLevels ? (
                              <GoalAllLevelsCompactGrid levels={levels} />
                            ) : (
                              <GoalSingleLevelEditor
                                goal={goal}
                                activeScore={activeScore}
                                isBusy={isBusy}
                                onChange={(patch) =>
                                  changeDrafts((current) =>
                                    updateGoal(
                                      current,
                                      goal.clientKey,
                                      (item) => patch(item),
                                    ),
                                  )
                                }
                              />
                            )}
                          </fieldset>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      <div className="sticky bottom-0 -mx-4 mt-2 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-sm sm:-mx-5 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-xs leading-5 text-text-secondary">
            <p>
              <span className="font-semibold text-text-primary">
                {toFarsiNumber(String(progress.total))}
              </span>{" "}
              هدف ·{" "}
              <span className="text-success">
                {toFarsiNumber(String(progress.reviewed))} بازبینی‌شده
              </span>
              {progress.needsReview > 0 ? (
                <>
                  {" "}
                  ·{" "}
                  <span className="text-warning">
                    {toFarsiNumber(String(progress.needsReview))} نیاز به بازبینی
                  </span>
                </>
              ) : null}
            </p>
            {validationMessage ? (
              <p className="mt-1 text-danger" role="status">
                {validationMessage}
              </p>
            ) : (
              <p className="mt-1 text-success">همه اهداف برای ارسال آماده‌اند.</p>
            )}
          </div>
          <Button
            type="button"
            onClick={() => onSendForAgreement(inputs)}
            disabled={
              isBusy || isSendingForAgreement || Boolean(validationMessage)
            }
            className="h-11 shrink-0 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSendingForAgreement ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Check className="size-4" aria-hidden />
            )}
            {isSendingForAgreement ? sendPendingLabel : sendLabel}
          </Button>
        </div>
      </div>
    </section>
  );
}

function GoalDraftReviewSummary({
  progress,
}: {
  progress: ReturnType<typeof computeGoalReviewProgress>;
}) {
  return (
    <div className="mt-4 rounded-xl border border-border/80 bg-background/50 px-3 py-3 sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-bold text-text-primary">پیشرفت بازبینی</p>
        <p className="text-xs text-text-secondary">
          {toFarsiNumber(String(progress.percent))}٪
        </p>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-border"
        role="progressbar"
        aria-valuenow={progress.percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progress.percent}%` }}
        />
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
        <div className="rounded-lg bg-surface px-2 py-1.5">
          <dt className="text-text-secondary">کل اهداف</dt>
          <dd className="font-bold text-text-primary">
            {toFarsiNumber(String(progress.total))}
          </dd>
        </div>
        <div className="rounded-lg bg-surface px-2 py-1.5">
          <dt className="text-text-secondary">بازبینی‌شده</dt>
          <dd className="font-bold text-success">
            {toFarsiNumber(String(progress.reviewed))}
          </dd>
        </div>
        <div className="rounded-lg bg-surface px-2 py-1.5">
          <dt className="text-text-secondary">نیاز به بازبینی</dt>
          <dd className="font-bold text-warning">
            {toFarsiNumber(String(progress.needsReview))}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function GoalScaleMiniRail({
  levels,
  className = "",
}: {
  levels: GoalDraft["ratingScale"]["levels"];
  className?: string;
}) {
  const sorted = [...levels].sort((a, b) => a.score - b.score);
  return (
    <ul
      className={`flex flex-wrap gap-1 ${className}`}
      aria-label="خلاصه مقیاس پنج‌سطحی"
    >
      {sorted.map((level) => (
        <li
          key={level.score}
          className="max-w-[7rem] truncate rounded-md border border-border/80 bg-surface px-1.5 py-0.5 text-[10px] text-text-secondary"
          title={level.label}
        >
          <span className="font-bold text-primary">
            {toFarsiNumber(String(level.score))}
          </span>{" "}
          {level.label}
        </li>
      ))}
    </ul>
  );
}

function GoalLevelSegmentedControl({
  levels,
  activeScore,
  disabled,
  onSelect,
}: {
  levels: GoalDraft["ratingScale"]["levels"];
  activeScore: number;
  disabled: boolean;
  onSelect: (score: number) => void;
}) {
  const sorted = [...levels].sort((a, b) => a.score - b.score);
  return (
    <div
      className="grid grid-cols-5 gap-1 rounded-xl border border-border bg-background p-1 sm:gap-1.5"
      role="tablist"
      aria-label="انتخاب سطح مقیاس"
    >
      {sorted.map((level) => {
        const active = level.score === activeScore;
        return (
          <button
            key={level.score}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={disabled}
            onClick={() => onSelect(level.score)}
            className={`rounded-lg px-1 py-2 text-center transition duration-150 ${
              active
                ? "bg-primary text-white shadow-sm ring-1 ring-primary/40"
                : "text-text-secondary hover:bg-primary/10 hover:text-text-primary"
            } disabled:opacity-50`}
          >
            <span className="block text-xs font-bold sm:text-sm">
              {toFarsiNumber(String(level.score))}
            </span>
            <span
              className={`mt-0.5 line-clamp-2 text-[9px] leading-3 sm:text-[10px] sm:leading-4 ${
                active ? "text-white/90" : ""
              }`}
            >
              {level.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function GoalSingleLevelEditor({
  goal,
  activeScore,
  isBusy,
  onChange,
}: {
  goal: GoalDraft;
  activeScore: number;
  isBusy: boolean;
  onChange: (update: (item: GoalDraft) => GoalDraft) => void;
}) {
  const level = goal.ratingScale.levels.find(
    (row) => row.score === activeScore,
  );
  if (!level) {
    return null;
  }

  return (
    <div className="mt-3 rounded-lg border border-border bg-background p-3">
      <label className="block text-xs font-semibold text-text-secondary">
        برچسب سطح {toFarsiNumber(String(level.score))}
        <Input
          value={level.label}
          maxLength={120}
          disabled={isBusy}
          aria-label={`برچسب سطح ${level.score}`}
          onChange={(event) => {
            const label = event.currentTarget.value;
            onChange((item) => ({
              ...item,
              ratingScale: {
                ...item.ratingScale,
                levels: item.ratingScale.levels.map((row) =>
                  row.score === level.score ? { ...row, label } : row,
                ),
              },
            }));
          }}
          className={fieldClassName}
        />
      </label>
      <label className="mt-3 block text-xs font-semibold text-text-secondary">
        توضیح سطح
        <Textarea
          value={level.description}
          maxLength={2000}
          disabled={isBusy}
          aria-label={`توضیح سطح ${level.score}`}
          onChange={(event) => {
            const description = event.currentTarget.value;
            onChange((item) => ({
              ...item,
              ratingScale: {
                ...item.ratingScale,
                levels: item.ratingScale.levels.map((row) =>
                  row.score === level.score ? { ...row, description } : row,
                ),
              },
            }));
          }}
          className={goalScaleDescriptionClassName}
        />
      </label>
    </div>
  );
}

function GoalAllLevelsCompactGrid({
  levels,
}: {
  levels: GoalDraft["ratingScale"]["levels"];
}) {
  const sorted = [...levels].sort((a, b) => a.score - b.score);
  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {sorted.map((level) => (
        <li
          key={level.score}
          className="rounded-lg border border-border bg-background p-2.5 text-xs"
        >
          <p className="font-bold text-primary">
            {toFarsiNumber(String(level.score))}. {level.label}
          </p>
          <p className="mt-1 line-clamp-4 leading-5 text-text-secondary">
            {level.description}
          </p>
        </li>
      ))}
    </ul>
  );
}