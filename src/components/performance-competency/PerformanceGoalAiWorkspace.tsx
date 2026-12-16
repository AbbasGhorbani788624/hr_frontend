import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronUp,
  Info,
  LoaderCircle,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Textarea } from "../ui/Textarea";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { PerformanceGoalFormValues } from "./goalFormConstants";
import { buildGoalApiPayload } from "./goalFormValidation";
import {
  publishGoalsProfileIfNeeded,
  resolveProfileForGoalMutation,
} from "./resolveGoalsProfile";
import { PerformanceGoalFormModal } from "./PerformanceGoalFormModal";
import { ExpectationsFlowSteps } from "./ExpectationsFlowSteps";
import { structureLinkHint } from "./expectationsPageCopy";
import { Link } from "react-router";

type ContextItem = {
  label: string;
  value: string | null;
  multiline?: boolean;
  missing?: boolean;
};

type AiContextResponse = {
  scope: "POSITION" | "JOB";
  ownerId: string;
  ownerTitle: string;
  items: ContextItem[];
  defaults: { validFrom: string; validTo: string; defaultGoalCount: number };
  systemRules: string[];
};

type AiGoalSuggestionRow = {
  id: string;
  form: PerformanceGoalFormValues;
  selected: boolean;
  valid: boolean;
  validationMessage: string | null;
};

type PreviewResponse = {
  suggestions: {
    id: string;
    form: PerformanceGoalFormValues;
    valid: boolean;
    validationMessage: string | null;
  }[];
  meta: {
    totalWeight: number;
    weightWithinBudget: boolean;
    model?: string;
  };
};

type PerformanceGoalAiWorkspaceProps = {
  companyId: string;
  companyName: string;
  scope: "POSITION" | "JOB";
  ownerId: string;
  ownerTitle: string;
  onSaved: () => void;
};

export function PerformanceGoalAiWorkspace({
  companyId,
  companyName,
  scope,
  ownerId,
  ownerTitle,
  onSaved,
}: PerformanceGoalAiWorkspaceProps) {
  const [userPrompt, setUserPrompt] = useState("");
  const [contextOpen, setContextOpen] = useState(false);
  const [rows, setRows] = useState<AiGoalSuggestionRow[] | null>(null);
  const [meta, setMeta] = useState<PreviewResponse["meta"] | null>(null);
  const [editRow, setEditRow] = useState<AiGoalSuggestionRow | null>(null);

  const contextQuery = useQuery({
    queryKey: ["company", companyId, "goal-ai-context", scope, ownerId],
    enabled: Boolean(companyId && ownerId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: AiContextResponse }>(
          `/companies/${encodeURIComponent(companyId)}/goal-definitions/ai-context`,
          { params: { scope, ownerId, goalCount: 4 } },
        )
      ).data.data,
  });

  const resetSuggestions = useCallback(() => {
    setRows(null);
    setMeta(null);
    setEditRow(null);
  }, []);

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{ success: true; data: PreviewResponse }>(
        `/companies/${encodeURIComponent(companyId)}/goal-definitions/ai-preview`,
        {
          scope,
          ownerId,
          userPrompt: userPrompt.trim() || undefined,
          goalCount: 4,
        },
      );
      return res.data.data;
    },
    onSuccess: (data) => {
      setRows(
        data.suggestions.map((s) => ({
          ...s,
          selected: s.valid,
        })),
      );
      setMeta(data.meta);
      setContextOpen(false);
      if (!data.meta.weightWithinBudget) {
        toast.warning("مجموع وزن پیشنهادها از ۱۰۰٪ بیشتر است؛ قبل از ذخیره ویرایش کنید.");
      }
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "تولید اهداف انجام نشد."));
    },
  });

  const selectedRows = useMemo(
    () => (rows ?? []).filter((row) => row.selected),
    [rows],
  );

  const saveMutation = useMutation({
    mutationFn: async () => {
      const toSave = selectedRows.filter((row) => row.valid);
      if (toSave.length === 0) throw new Error("no-selection");

      const { profileId, needsApply } = await resolveProfileForGoalMutation(
        companyId,
        scope,
        ownerId,
      );

      for (const row of toSave) {
        const payload = buildGoalApiPayload(row.form);
        await api.post(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(profileId)}/goal-definitions`,
          { ...payload, initialStatus: "DRAFT", source: "MANAGER" },
        );
      }

      await publishGoalsProfileIfNeeded(companyId, profileId, needsApply);
    },
    onSuccess: () => {
      toast.success(
        `${toFarsiNumber(String(selectedRows.length))} هدف به‌عنوان پیش‌نویس ذخیره شد.`,
      );
      setUserPrompt("");
      resetSuggestions();
      onSaved();
    },
    onError: (error) => {
      if (error instanceof Error && error.message === "no-selection") {
        toast.error("حداقل یک پیشنهاد معتبر را انتخاب کنید.");
        return;
      }
      toast.error(getApiErrorMessage(error, "ذخیره اهداف انجام نشد."));
    },
  });

  const updateRowForm = (id: string, form: PerformanceGoalFormValues) => {
    setRows((prev) =>
      (prev ?? []).map((row) =>
        row.id === id
          ? {
              ...row,
              form,
              valid: true,
              validationMessage: null,
              selected: true,
            }
          : row,
      ),
    );
  };

  const scopeLabel = scope === "POSITION" ? "پست" : "شغل";
  const context = contextQuery.data;
  const reviewPhase = Boolean(rows?.length);

  const flowSteps = reviewPhase
    ? [
        { label: "انتخاب مالک", state: "done" as const },
        { label: "تولید پیشنهاد", state: "done" as const },
        { label: "بررسی و ویرایش", state: "current" as const },
        { label: "ذخیره پیش‌نویس", state: "upcoming" as const },
      ]
    : [
        { label: "انتخاب مالک", state: "done" as const },
        { label: "دستور و تولید", state: "current" as const },
        { label: "بررسی پیشنهادها", state: "upcoming" as const },
        { label: "ذخیره پیش‌نویس", state: "upcoming" as const },
      ];

  const toggleAllSuggestions = (selected: boolean) => {
    setRows((prev) =>
      (prev ?? []).map((row) =>
        row.valid ? { ...row, selected } : { ...row, selected: false },
      ),
    );
  };

  return (
    <>
      <section
        className="overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/5 to-surface"
        aria-labelledby="goal-ai-workspace-title"
      >
        <div className="border-b border-primary/15 px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Sparkles className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h3
                id="goal-ai-workspace-title"
                className="text-base font-bold text-text-primary"
              >
                تعریف اهداف عملکردی با هوش مصنوعی
              </h3>
              <p className="mt-1 text-sm text-text-secondary">
                گام‌های بعدی برای {scopeLabel}{" "}
                <span className="font-medium text-text-primary">{ownerTitle}</span>
              </p>
              <ExpectationsFlowSteps
                steps={flowSteps}
                className="mt-3"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 px-4 py-4 sm:px-5">
          <p className="text-xs leading-5 text-text-secondary">
            {structureLinkHint}{" "}
            <Link
              to="/structure"
              className="font-medium text-primary underline-offset-2 hover:underline"
            >
              ساختار سازمانی
            </Link>
          </p>
          <div className="rounded-xl border border-border bg-background/50">
            <button
              type="button"
              onClick={() => setContextOpen((v) => !v)}
              aria-expanded={contextOpen}
              className="flex w-full items-center justify-between gap-2 px-3 py-3 text-right text-sm font-semibold text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <span className="inline-flex items-center gap-2">
                <Info className="size-4 text-primary" />
                داده‌هایی که به‌جز پرامپت شما به AI ارسال می‌شود
              </span>
              {contextOpen ? (
                <ChevronUp className="size-4 shrink-0 text-text-secondary" />
              ) : (
                <ChevronDown className="size-4 shrink-0 text-text-secondary" />
              )}
            </button>
            {contextOpen ? (
              <div className="space-y-3 border-t border-border px-3 pb-3 pt-2">
                {contextQuery.isLoading ? (
                  <div className="flex justify-center py-4">
                    <LoaderCircle className="size-5 animate-spin text-primary" />
                  </div>
                ) : contextQuery.isError ? (
                  <p className="text-xs text-danger">
                    بارگذاری منابع زمینه ناموفق بود.
                  </p>
                ) : context ? (
                  <>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {context.items
                        .filter(
                          (item) =>
                            item.label !== "دستورالعمل مدیر (پرامپت شما)",
                        )
                        .map((item) => (
                          <li
                            key={item.label}
                            className="rounded-lg border border-border/80 bg-surface px-3 py-2"
                          >
                            <dt className="text-[11px] font-medium text-text-secondary">
                              {item.label}
                            </dt>
                            <dd
                              className={`mt-0.5 text-xs text-text-primary ${
                                item.multiline ? "whitespace-pre-wrap" : "truncate"
                              } ${item.missing ? "text-text-secondary italic" : ""}`}
                              title={item.value ?? undefined}
                            >
                              {item.missing ? "ثبت نشده در سیستم" : item.value}
                            </dd>
                          </li>
                        ))}
                    </ul>
                    <SystemRulesBox rules={context.systemRules} />
                  </>
                ) : null}
              </div>
            ) : null}
          </div>

          {!rows?.length ? (
            <label className="block">
              <span className="text-sm font-semibold text-text-primary">
                دستورالعمل شما برای AI
              </span>
              <p className="mt-0.5 text-xs text-text-secondary">
                تنها بخشی که خودتان می‌نویسید؛ بقیه از اطلاعات پست/شغل و شرکت
                خوانده می‌شود.
              </p>
              <Textarea
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                rows={4}
                placeholder="مثلاً: ۴ هدف برای کارشناس حسابداری با تمرکز بر دقت اسناد و بستن به‌موقع ماه؛ وزن‌ها جمع ۱۰۰٪."
                className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
              />
            </label>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-text-primary">
                  پیش‌نویس پیشنهادی — بررسی و تأیید
                </h4>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => toggleAllSuggestions(true)}
                    className="text-xs text-text-secondary underline-offset-2 hover:underline"
                  >
                    انتخاب همه
                  </Button>
                  <Button
                    type="button"
                    onClick={() => toggleAllSuggestions(false)}
                    className="text-xs text-text-secondary underline-offset-2 hover:underline"
                  >
                    لغو انتخاب
                  </Button>
                  <Button
                    type="button"
                    onClick={resetSuggestions}
                    className="text-xs text-primary underline-offset-2 hover:underline"
                  >
                    درخواست جدید
                  </Button>
                </div>
              </div>
              {meta && !meta.weightWithinBudget ? (
                <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                  مجموع وزن: {toFarsiNumber(String(meta.totalWeight))}٪
                </p>
              ) : null}
              <ul className="space-y-2">
                {rows.map((row) => (
                  <li
                    key={row.id}
                    className={`rounded-xl border p-3 ${
                      row.valid
                        ? "border-border bg-background/60"
                        : "border-danger/40 bg-danger/5"
                    }`}
                  >
                    <SuggestionRow
                      row={row}
                      setRows={setRows}
                      onEdit={() => setEditRow(row)}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-2 border-t border-border/80 pt-4 sm:flex-row sm:justify-end">
            {!rows?.length ? (
              <Button
                type="button"
                disabled={generateMutation.isPending || contextQuery.isLoading}
                onClick={() => generateMutation.mutate()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white sm:min-w-[14rem] sm:w-auto"
              >
                {generateMutation.isPending ? (
                  <LoaderCircle className="size-5 animate-spin" />
                ) : (
                  <Sparkles className="size-5" />
                )}
                تولید اهداف با AI
              </Button>
            ) : (
              <Button
                type="button"
                disabled={saveMutation.isPending || selectedRows.length === 0}
                onClick={() => saveMutation.mutate()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white sm:min-w-[14rem] sm:w-auto disabled:opacity-60"
              >
                {saveMutation.isPending ? (
                  <LoaderCircle className="size-5 animate-spin" />
                ) : null}
                ذخیره {toFarsiNumber(String(selectedRows.length))} هدف پیش‌نویس
              </Button>
            )}
          </div>
        </div>
      </section>

      {editRow ? (
        <PerformanceGoalFormModal
          companyId={companyId}
          companyName={companyName}
          isOpen
          initialScope={scope}
          initialOwnerId={ownerId}
          prefillValues={editRow.form}
          persistMode="callback"
          onPersist={(values) => {
            updateRowForm(editRow.id, values);
            setEditRow(null);
          }}
          onClose={() => setEditRow(null)}
          onSuccess={() => {}}
        />
      ) : null}
    </>
  );
}

function SystemRulesBox({ rules }: { rules: string[] }) {
  return (
    <div className="rounded-lg bg-background/60 px-3 py-2">
      <p className="text-[11px] font-medium text-text-secondary">
        قواعد ثابت تولید اهداف (غیرقابل ویرایش)
      </p>
      <ul className="mt-1 list-inside list-disc text-[11px] text-text-secondary">
        {rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>
    </div>
  );
}

function SuggestionRow({
  row,
  setRows,
  onEdit,
}: {
  row: AiGoalSuggestionRow;
  setRows: Dispatch<SetStateAction<AiGoalSuggestionRow[] | null>>;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-start gap-2">
      <input
        type="checkbox"
        checked={row.selected}
        disabled={!row.valid}
        onChange={(e) =>
          setRows((prev) =>
            (prev ?? []).map((r) =>
              r.id === row.id ? { ...r, selected: e.target.checked } : r,
            ),
          )
        }
        className="mt-1"
        aria-label={`انتخاب ${row.form.title}`}
      />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-text-primary">{row.form.title}</p>
        <p className="mt-0.5 text-xs text-text-secondary">
          {row.form.kpi} · وزن {toFarsiNumber(row.form.weight)}٪
        </p>
        {!row.valid && row.validationMessage ? (
          <p className="mt-1 text-xs text-danger">{row.validationMessage}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 gap-1">
        <Button
          type="button"
          onClick={onEdit}
          className={rowActionClass}
          aria-label="ویرایش"
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          type="button"
          onClick={() =>
            setRows((prev) => (prev ?? []).filter((r) => r.id !== row.id))
          }
          className={rowActionClass}
          aria-label="حذف از پیشنهاد"
        >
          <Trash2 className="size-4 text-danger" />
        </Button>
      </div>
    </div>
  );
}

const rowActionClass =
  "inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface text-text-secondary hover:bg-background/60";