import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import { Modal } from "../ui/Modal";
import { goalDefinitionCode } from "./goalFormValidation";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  goalSourceLabel,
  goalStatusLabel,
} from "./labels";
import {
  dataSourceOptions,
  directionOptions,
  frequencyOptions,
  measurementTypeOptions,
  qualitativeLevelOptions,
} from "./goalFormConstants";
import type { GoalDefinition } from "./types";
import { formatPersianDateRange } from "../../utils/persianDate";
import { rowActionButtonDangerClassName, rowActionButtonPrimaryClassName } from "../ui/tableStyles";

type GoalDetailDrawerProps = {
  companyId: string;
  goalId: string | null;
  canEdit: boolean;
  onClose: () => void;
  onUpdated: () => void;
  /** اهداف ساختاریافته (KPI / نوع اندازه‌گیری) فقط از فرم کامل ویرایش می‌شوند */
  onEdit?: (goalId: string) => void;
  /** انتظارات سازمانی: فقط عنوان، کد، توضیح — بدون وضعیت در UI */
  expectationsSimple?: boolean;
};

function optionLabel(
  options: { value: string; label: string }[],
  value: string | null | undefined,
) {
  if (!value) return "—";
  return options.find((o) => o.value === value)?.label ?? value;
}

export function GoalDetailDrawer({
  companyId,
  goalId,
  canEdit,
  onClose,
  onUpdated,
  onEdit,
  expectationsSimple = false,
}: GoalDetailDrawerProps) {
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [formDraft, setFormDraft] = useState<{
    goalId: string | null;
    values: Partial<GoalDefinition>;
  }>({ goalId: null, values: {} });

  const goalQuery = useQuery({
    queryKey: ["company", companyId, "goal-definition", goalId],
    enabled: Boolean(goalId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: GoalDefinition }>(
          `/companies/${encodeURIComponent(companyId)}/goal-definitions/${encodeURIComponent(goalId!)}`,
        )
      ).data.data,
  });

  const form: Partial<GoalDefinition> = {
    ...(goalQuery.data ?? {}),
    ...(formDraft.goalId === goalId ? formDraft.values : {}),
  };
  const updateForm = (patch: Partial<GoalDefinition>) => {
    setFormDraft((previous) => ({
      goalId,
      values: {
        ...(previous.goalId === goalId ? previous.values : {}),
        ...patch,
      },
    }));
  };

  const patchMutation = useMutation({
    mutationFn: async () => {
      const current = goalQuery.data;
      if (!goalId || !current) return;
      if (expectationsSimple && !current.measurementType) {
        await api.patch(
          `/companies/${encodeURIComponent(companyId)}/goal-definitions/${encodeURIComponent(goalId)}`,
          {
            title: form.title,
            description: form.description ?? null,
          },
        );
        return;
      }
      const isQualitative = current.measurementType === "QUALITATIVE";
      const body: Record<string, unknown> = {
        title: form.title,
        description: form.description ?? null,
        measurementMethod: form.measurementMethod ?? null,
        weight: form.weight ?? null,
        priority: form.priority ?? null,
      };
      if (!isQualitative) {
        body.targetValue = form.targetValue ?? null;
        body.unit = form.unit ?? null;
      }
      await api.patch(
        `/companies/${encodeURIComponent(companyId)}/goal-definitions/${encodeURIComponent(goalId)}`,
        body,
      );
    },
    onSuccess: async () => {
      toast.success("هدف به‌روزرسانی شد.");
      await goalQuery.refetch();
      onUpdated();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ویرایش هدف ناموفق بود.")),
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!goalId) return;
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/goal-definitions/${encodeURIComponent(goalId)}/approve`,
      );
    },
    onSuccess: async () => {
      toast.success("هدف تأیید و فعال شد.");
      await goalQuery.refetch();
      onUpdated();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "تأیید هدف ناموفق بود.")),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!goalId) return;
      await api.delete(
        `/companies/${encodeURIComponent(companyId)}/goal-definitions/${encodeURIComponent(goalId)}`,
      );
    },
    onSuccess: async () => {
      toast.success("هدف حذف شد.");
      setConfirmDelete(false);
      onClose();
      onUpdated();
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId],
        predicate: (q) =>
          String(q.queryKey[2] ?? "").includes("goal-definitions"),
      });
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "حذف هدف ناموفق بود.")),
  });

  const definition = goalQuery.data;
  const editable = Boolean(canEdit && definition);
  const showApprove =
    !expectationsSimple &&
    editable &&
    definition &&
    ["DRAFT", "PENDING_APPROVAL"].includes(definition.status);
  const isStructuredGoal = expectationsSimple
    ? Boolean(definition?.measurementType)
    : Boolean(definition?.measurementType || definition?.kpi?.trim());
  const isQualitativeGoal = definition?.measurementType === "QUALITATIVE";
  const measurementTypeLabel = optionLabel(
    measurementTypeOptions,
    definition?.measurementType ?? undefined,
  );
  const qualitativeLevelLabel = (level: string) =>
    qualitativeLevelOptions.find((o) => o.value === level)?.label ?? level;

  return (
    <Modal
      isOpen={Boolean(goalId)}
      onClose={onClose}
      title="جزئیات هدف عملکردی"
      size="lg"
      closeDisabled={patchMutation.isPending || deleteMutation.isPending}
    >
      {goalQuery.isLoading ? (
        <LoaderCircle className="mx-auto size-6 animate-spin text-primary" />
      ) : !definition ? (
        <p className="text-sm text-text-secondary">هدف پیدا نشد.</p>
      ) : (
        <div className="space-y-4 text-sm">
          {!expectationsSimple ? (
            <dl className="grid gap-2 sm:grid-cols-2">
              <Field label="وضعیت">
                {goalStatusLabel[definition.status] ?? definition.status}
              </Field>
              <Field label="منبع">
                {goalSourceLabel[definition.source] ?? definition.source}
              </Field>
            </dl>
          ) : null}

          {expectationsSimple && !isStructuredGoal ? (
            <dl className="grid gap-2">
              <Field label="عنوان">{definition.title}</Field>
              <Field label="کد">{goalDefinitionCode(definition) || "—"}</Field>
              <Field label="توضیحات">{definition.description ?? "—"}</Field>
            </dl>
          ) : null}

          {isStructuredGoal ? (
            <>
              <StructuredGoalDetails
                definition={definition}
                measurementTypeLabel={measurementTypeLabel}
                isQualitativeGoal={isQualitativeGoal}
              />
              {editable ? (
                <p className="text-xs leading-5 text-text-secondary">
                  این هدف با فرم کامل (KPI، بازهٔ زمانی، نوع اندازه‌گیری و …)
                  ثبت شده است. برای تغییر از دکمهٔ «ویرایش هدف» یا آیکن مداد در
                  فهرست استفاده کنید؛ فیلد قدیمی «روش اندازه‌گیری» متن آزاد جای KPI
                  نیست.
                </p>
              ) : null}
            </>
          ) : !expectationsSimple && editable ? (
            <div className="grid gap-3">
              <label className="block space-y-1">
                <span className="text-text-secondary">عنوان</span>
                <Input
                  value={form.title ?? ""}
                  onChange={(e) => updateForm({ title: e.target.value })}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-text-secondary">توضیحات</span>
                <Textarea
                  value={form.description ?? ""}
                  rows={3}
                  onChange={(e) => updateForm({ description: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-3 py-2"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-text-secondary">روش اندازه‌گیری</span>
                  <Input
                    value={form.measurementMethod ?? ""}
                    onChange={(e) =>
                      updateForm({ measurementMethod: e.target.value })
                    }
                    className="h-10 w-full rounded-xl border border-border bg-background px-3"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-text-secondary">مقدار هدف</span>
                  <PersianNumberInput
                    min={0}
                    decimal
                    value={form.targetValue ?? ""}
                    onValueChange={(value) => updateForm({ targetValue: value })}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-text-secondary">واحد</span>
                  <Input
                    value={form.unit ?? ""}
                    onChange={(e) => updateForm({ unit: e.target.value })}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-text-secondary">وزن</span>
                  <PersianNumberInput
                    min={0}
                    decimal
                    value={form.weight ?? ""}
                    onValueChange={(value) => updateForm({ weight: value })}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-text-secondary">اولویت</span>
                  <PersianNumberInput
                    min={0}
                    value={form.priority ?? ""}
                    onValueChange={(value) =>
                      updateForm({ priority: value ? Number(value) : null })
                    }
                    className="h-10 w-full rounded-xl border border-border bg-background px-3"
                  />
                </label>
              </div>
            </div>
          ) : !expectationsSimple ? (
            <LegacyGoalDetails definition={definition} />
          ) : null}

          {definition.qualitativeCriteria?.length ? (
            <section className="rounded-xl border border-border p-3">
              <h4 className="mb-2 text-xs font-bold text-text-primary">
                معیارهای تحقق کیفی
              </h4>
              <ul className="space-y-2">
                {definition.qualitativeCriteria.map((row) => (
                  <li
                    key={row.id}
                    className="rounded-lg border border-border bg-background px-3 py-2"
                  >
                    <p className="font-medium text-text-primary">{row.title}</p>
                    {row.description ? (
                      <p className="mt-1 text-xs text-text-secondary">
                        {row.description}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-text-secondary">
                      سطح تحقق: {qualitativeLevelLabel(row.achievementLevel)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : isQualitativeGoal ? (
            <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-text-primary">
              این هدف «کیفی» است اما هنوز معیار تحقق کیفی ثبت نشده. از ویرایش کامل
              هدف در فهرست، حداقل یک معیار (مثلاً تحقق کامل / نسبی) اضافه کنید.
            </p>
          ) : null}

        

          <div className="flex flex-wrap gap-2 justify-end">
            {editable ? (
              <>
                {isStructuredGoal && onEdit && goalId ? (
                  <Button
                    type="button"
                    onClick={() => onEdit(goalId)}
                    className={rowActionButtonPrimaryClassName}
                  >
                    ویرایش هدف
                  </Button>
                ) : expectationsSimple && onEdit && goalId && !isStructuredGoal ? (
                  <Button
                    type="button"
                    onClick={() => onEdit(goalId)}
                    className={rowActionButtonPrimaryClassName}
                  >
                    ویرایش هدف
                  </Button>
                ) : !isStructuredGoal ? (
                  <Button
                    type="button"
                    disabled={patchMutation.isPending}
                    onClick={() => void patchMutation.mutate()}
                    className={rowActionButtonPrimaryClassName}
                  >
                    ذخیره تغییرات
                  </Button>
                ) : null}
                {showApprove ? (
                  <Button
                    type="button"
                    disabled={approveMutation.isPending}
                    onClick={() => void approveMutation.mutate()}
                    className="inline-flex h-9 items-center rounded-lg border border-success/40 px-3 text-xs font-medium text-success"
                  >
                    تأیید / فعال‌سازی هدف
                  </Button>
                ) : null}
                <Button
                  type="button"
                  className={rowActionButtonDangerClassName}
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  حذف
                </Button>
              </>
            ) : null}
            <Button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-xs"
            >
              بستن
            </Button>
          </div>

          {confirmDelete ? (
            <p className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-xs text-danger">
              حذف این هدف برگشت‌پذیر نیست.{" "}
              <Button
                type="button"
                className="font-bold underline"
                disabled={deleteMutation.isPending}
                onClick={() => void deleteMutation.mutate()}
              >
                تأیید حذف
              </Button>{" "}
              ·{" "}
              <Button
                type="button"
                className="underline"
                onClick={() => setConfirmDelete(false)}
              >
                انصراف
              </Button>
            </p>
          ) : null}
        </div>
      )}
    </Modal>
  );
}

function StructuredGoalDetails({
  definition,
  measurementTypeLabel,
  isQualitativeGoal,
}: {
  definition: GoalDefinition;
  measurementTypeLabel: string;
  isQualitativeGoal: boolean;
}) {
  return (
    <dl className="grid gap-2">
      <Field label="عنوان">{definition.title}</Field>
      {definition.description ? (
        <Field label="شرح هدف">{definition.description}</Field>
      ) : null}
      {definition.kpi ? <Field label="شاخص (KPI)">{definition.kpi}</Field> : null}
      {definition.measurementType ? (
        <Field label="نوع اندازه‌گیری">{measurementTypeLabel}</Field>
      ) : null}
      {!isQualitativeGoal ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {definition.baselineValue != null ? (
            <Field label="مقدار مبنا">
              {toFarsiNumber(String(definition.baselineValue))}
            </Field>
          ) : null}
          <Field label="مقدار هدف">
            {definition.targetValue != null
              ? toFarsiNumber(String(definition.targetValue))
              : "—"}
          </Field>
          <Field label="واحد">{definition.unit ?? "—"}</Field>
          {definition.measurementDirection ? (
            <Field label="جهت مطلوب">
              {optionLabel(directionOptions, definition.measurementDirection)}
            </Field>
          ) : null}
        </div>
      ) : null}
      {definition.validFrom && definition.validTo ? (
        <Field label="بازهٔ زمانی">
          {formatPersianDateRange(definition.validFrom, definition.validTo)}
        </Field>
      ) : null}
      {definition.measurementFrequency ? (
        <Field label="تناوب اندازه‌گیری">
          {optionLabel(frequencyOptions, definition.measurementFrequency)}
        </Field>
      ) : null}
      {definition.dataSource ? (
        <Field label="منبع داده">
          {optionLabel(dataSourceOptions, definition.dataSource)}
          {definition.dataSource === "OTHER" && definition.dataSourceOther
            ? ` — ${definition.dataSourceOther}`
            : null}
        </Field>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="وزن (٪)">
          {definition.weight != null
            ? toFarsiNumber(String(definition.weight))
            : "—"}
        </Field>
        <Field label="اولویت">
          {definition.priority != null
            ? toFarsiNumber(String(definition.priority))
            : "—"}
        </Field>
      </div>
    </dl>
  );
}

function LegacyGoalDetails({ definition }: { definition: GoalDefinition }) {
  return (
    <dl className="grid gap-2">
      <Field label="عنوان">{definition.title}</Field>
      {definition.description ? (
        <Field label="توضیحات">{definition.description}</Field>
      ) : null}
      {definition.measurementMethod ? (
        <Field label="روش اندازه‌گیری">{definition.measurementMethod}</Field>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label="مقدار هدف">
          {definition.targetValue != null
            ? toFarsiNumber(String(definition.targetValue))
            : "—"}
        </Field>
        <Field label="واحد">{definition.unit ?? "—"}</Field>
        <Field label="وزن">
          {definition.weight != null
            ? toFarsiNumber(String(definition.weight))
            : "—"}
        </Field>
      </div>
      <Field label="اولویت">
        {definition.priority != null
          ? toFarsiNumber(String(definition.priority))
          : "—"}
      </Field>
    </dl>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs text-text-secondary">{label}</dt>
      <dd className="mt-0.5 text-text-primary">{children}</dd>
    </div>
  );
}