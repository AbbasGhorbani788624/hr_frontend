import { useState, type FormEvent } from "react";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import { formatPersianDateRange } from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type {
  PositionAssignment,
  PositionAssignmentResponse,
  PositionPerformanceEntry,
} from "./positionProfileSchema";

type PerformanceDraft = {
  rowKey: string;
  title: string;
  description: string;
  expectedResult: string;
  actualResult: string;
  selfScore: string;
  periodStart: string;
  periodEnd: string;
  evidenceFileId: string | null;
  evidenceFileName: string | null;
};

type PerformanceField = "title" | "selfScore" | "periodStart" | "periodEnd";
type PerformanceErrors = Record<
  string,
  Partial<Record<PerformanceField, string>>
>;

const fieldClassName =
  "mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

const performanceTableColumns: ProfileTableColumn<PerformanceDraft>[] = [
  { id: "title", header: "عملکرد / مسئولیت", render: (row) => row.title },
  { id: "result", header: "نتیجهٔ واقعی", render: (row) => row.actualResult },
  { id: "score", header: "امتیاز", render: (row) => row.selfScore },
  {
    id: "period",
    header: "بازه",
    render: (row) => formatPersianDateRange(row.periodStart, row.periodEnd),
  },
];

let nextRowId = 0;

function createRowKey() {
  nextRowId += 1;
  return `position-performance-${nextRowId}`;
}

function toDraft(entry: PositionPerformanceEntry): PerformanceDraft {
  return {
    rowKey: entry.id,
    title: entry.title,
    description: entry.description ?? "",
    expectedResult: entry.expectedResult ?? "",
    actualResult: entry.actualResult ?? "",
    selfScore: entry.selfScore == null ? "" : String(entry.selfScore),
    periodStart: entry.periodStart ?? "",
    periodEnd: entry.periodEnd ?? "",
    evidenceFileId: entry.evidenceFileId,
    evidenceFileName: entry.evidenceFile?.fileName ?? null,
  };
}

function validatePerformances(rows: PerformanceDraft[]): PerformanceErrors {
  const errors: PerformanceErrors = {};

  for (const row of rows) {
    const rowErrors: Partial<Record<PerformanceField, string>> = {};
    if (!row.title.trim()) {
      rowErrors.title = "عنوان عملکرد الزامی است.";
    }

    if (row.selfScore) {
      const score = Number(row.selfScore);
      if (!Number.isFinite(score) || score < 1 || score > 5) {
        rowErrors.selfScore = "امتیاز باید عددی بین ۱ تا ۵ باشد.";
      }
    }

    if (
      row.periodStart &&
      row.periodEnd &&
      row.periodEnd < row.periodStart
    ) {
      rowErrors.periodEnd = "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.";
    }

    if (Object.keys(rowErrors).length > 0) {
      errors[row.rowKey] = rowErrors;
    }
  }

  return errors;
}

export function PositionPerformanceEditor({
  assignment,
  onUpdated,
}: {
  assignment: PositionAssignment;
  onUpdated: (assignment: PositionAssignment) => void;
}) {
  const [description, setDescription] = useState(
    assignment.performance.description ?? "",
  );
  const [performances, setPerformances] = useState<PerformanceDraft[]>(() =>
    assignment.performance.performances.map(toDraft),
  );
  const [errors, setErrors] = useState<PerformanceErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [editingRowKey, setEditingRowKey] = useState<string | null>(null);

  const clearFeedback = () => {
    setSaveError("");
  };

  const updatePerformance = (
    rowKey: string,
    field: keyof Omit<PerformanceDraft, "rowKey" | "evidenceFileName">,
    value: string | null,
  ) => {
    setPerformances((current) =>
      current.map((row) =>
        row.rowKey === rowKey ? { ...row, [field]: value } : row,
      ),
    );
    setErrors((current) => ({ ...current, [rowKey]: {} }));
    clearFeedback();
  };

  const addPerformance = () => {
    const rowKey = createRowKey();
    setPerformances((current) => [
      ...current,
      {
        rowKey,
        title: "",
        description: "",
        expectedResult: "",
        actualResult: "",
        selfScore: "",
        periodStart: "",
        periodEnd: "",
        evidenceFileId: null,
        evidenceFileName: null,
      },
    ]);
    setEditingRowKey(rowKey);
    clearFeedback();
  };

  const removePerformance = (rowKey: string) => {
    setPerformances((current) =>
      current.filter((row) => row.rowKey !== rowKey),
    );
    setEditingRowKey((current) => current === rowKey ? null : current);
    setErrors((current) => {
      const next = { ...current };
      delete next[rowKey];
      return next;
    });
    clearFeedback();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();

    const nextErrors = validatePerformances(performances);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setEditingRowKey(Object.keys(nextErrors)[0]);
      return;
    }

    setIsSaving(true);
    try {
      const { data } = await api.patch<PositionAssignmentResponse>(
        `/me/profile/person/positions/${encodeURIComponent(assignment.id)}/profile`,
        {
          performance: {
            description: description.trim() || null,
            performances: performances.map((row) => ({
              title: row.title.trim(),
              description: row.description.trim() || null,
              expectedResult: row.expectedResult.trim() || null,
              actualResult: row.actualResult.trim() || null,
              selfScore: row.selfScore ? Number(row.selfScore) : null,
              periodStart: row.periodStart || null,
              periodEnd: row.periodEnd || null,
              evidenceFileId: row.evidenceFileId,
            })),
          },
        },
      );
      setDescription(data.data.performance.description ?? "");
      setPerformances(data.data.performance.performances.map(toDraft));
      onUpdated(data.data);
      setEditingRowKey(null);
      toast.success("عملکرد این انتساب پست ذخیره شد.");
    } catch (error) {
      setSaveError(
        getApiErrorMessage(error, "ذخیره عملکرد این انتساب پست انجام نشد."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
    >
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-text-primary">
          عملکرد مرتبط با پست: {assignment.position.title}
        </h3>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          عملکرد فقط به این انتساب پست متصل است.
        </p>
        <label className="mt-5 block text-sm font-medium text-text-primary">
          توضیح تکمیلی بخش پست
          <textarea
            maxLength={10000}
            rows={3}
            value={description}
            onChange={(event) => {
              setDescription(event.currentTarget.value);
              clearFeedback();
            }}
            disabled={isSaving}
            className={fieldClassName}
          />
        </label>
      </section>

      <ProfileItemsTable
        columns={performanceTableColumns}
        data={performances.filter((row) =>
          assignment.performance.performances.some(
            (entry) => entry.id === row.rowKey,
          ),
        )}
        disabled={isSaving}
        emptyMessage="هنوز عملکردی برای این انتساب ثبت نشده است."
        getRowId={(row) => row.rowKey}
        onEdit={(row) => setEditingRowKey(row.rowKey)}
        onDelete={(row) => removePerformance(row.rowKey)}
      />
      {performances.length === 0 && (
        <p className="text-sm leading-6 text-text-secondary">
          ذخیرهٔ آرایهٔ خالی، عملکردهای قبلی همین انتساب را پاک می‌کند.
        </p>
      )}
      {performances.map((row, index) => {
        if (row.rowKey !== editingRowKey) return null;
          const rowErrors = errors[row.rowKey];
          return (
            <section
              key={row.rowKey}
              className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
            >
              <header className="flex items-center justify-between gap-3">
                <h4 className="font-bold text-text-primary">
                  عملکرد {toFarsiNumber(index + 1)}
                </h4>
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={() => removePerformance(row.rowKey)}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-danger hover:bg-danger/10 disabled:opacity-60"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  حذف
                </Button>
              </header>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-text-primary sm:col-span-2">
                  عنوان عملکرد / مسئولیت مرتبط با پست *
                  <input
                    required
                    maxLength={255}
                    value={row.title}
                    onChange={(event) =>
                      updatePerformance(
                        row.rowKey,
                        "title",
                        event.currentTarget.value,
                      )
                    }
                    disabled={isSaving}
                    aria-invalid={Boolean(rowErrors?.title)}
                    className={`${fieldClassName} ${
                      rowErrors?.title ? "border-danger" : ""
                    }`}
                  />
                  {rowErrors?.title && (
                    <span className="mt-1 block text-xs text-danger" role="alert">
                      {rowErrors.title}
                    </span>
                  )}
                </label>

                <label className="text-sm font-medium text-text-primary sm:col-span-2">
                  شرح فعالیت انجام‌شده
                  <textarea
                    maxLength={10000}
                    rows={3}
                    value={row.description}
                    onChange={(event) =>
                      updatePerformance(
                        row.rowKey,
                        "description",
                        event.currentTarget.value,
                      )
                    }
                    disabled={isSaving}
                    className={fieldClassName}
                  />
                </label>

                <label className="text-sm font-medium text-text-primary">
                  نتیجهٔ مورد انتظار
                  <textarea
                    maxLength={10000}
                    rows={3}
                    value={row.expectedResult}
                    onChange={(event) =>
                      updatePerformance(
                        row.rowKey,
                        "expectedResult",
                        event.currentTarget.value,
                      )
                    }
                    disabled={isSaving}
                    className={fieldClassName}
                  />
                </label>

                <label className="text-sm font-medium text-text-primary">
                  نتیجهٔ واقعی
                  <textarea
                    maxLength={10000}
                    rows={3}
                    value={row.actualResult}
                    onChange={(event) =>
                      updatePerformance(
                        row.rowKey,
                        "actualResult",
                        event.currentTarget.value,
                      )
                    }
                    disabled={isSaving}
                    className={fieldClassName}
                  />
                </label>

                <label className="text-sm font-medium text-text-primary">
                  امتیاز خودارزیابی (۱ تا ۵)
                  <PersianNumberInput
                    decimal
                    value={row.selfScore}
                    onValueChange={(value) =>
                      updatePerformance(
                        row.rowKey,
                        "selfScore",
                        value,
                      )
                    }
                    disabled={isSaving}
                    aria-invalid={Boolean(rowErrors?.selfScore)}
                    className={`${fieldClassName} ${
                      rowErrors?.selfScore ? "border-danger" : ""
                    }`}
                  />
                  {rowErrors?.selfScore && (
                    <span className="mt-1 block text-xs text-danger" role="alert">
                      {rowErrors.selfScore}
                    </span>
                  )}
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-medium text-text-primary">
                    از تاریخ
                    <PersianDatePicker
                      value={row.periodStart}
                      onChange={(value) =>
                        updatePerformance(row.rowKey, "periodStart", value)
                      }
                      disabled={isSaving}
                      className={fieldClassName}
                    />
                  </label>
                  <label className="text-sm font-medium text-text-primary">
                    تا تاریخ
                    <PersianDatePicker
                      value={row.periodEnd}
                      onChange={(value) =>
                        updatePerformance(row.rowKey, "periodEnd", value)
                      }
                      disabled={isSaving}
                      invalid={Boolean(rowErrors?.periodEnd)}
                      className={`${fieldClassName} ${
                        rowErrors?.periodEnd ? "border-danger" : ""
                      }`}
                    />
                    {rowErrors?.periodEnd && (
                      <span className="mt-1 block text-xs text-danger" role="alert">
                        {rowErrors.periodEnd}
                      </span>
                    )}
                  </label>
                </div>
              </div>

              {row.evidenceFileId && (
                <div className="rounded-xl border border-border bg-background p-3 text-sm">
                  <p className="font-medium text-text-primary">
                    مستند / فایل شواهد
                  </p>
                  <p className="mt-1 text-text-secondary">
                    {row.evidenceFileName ?? "فایل ثبت‌شده"}
                  </p>
                </div>
              )}
            </section>
          );
      })}

      <Button
        type="button"
        disabled={isSaving}
        onClick={addPerformance}
        className="inline-flex items-center gap-2 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-light/60 disabled:opacity-60"
      >
        <Plus aria-hidden="true" className="size-4" />
        افزودن عملکرد
      </Button>

      {saveError && (
        <p className="text-sm leading-6 text-danger" role="alert">
          {saveError}
        </p>
      )}
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Save aria-hidden="true" className="size-4" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره عملکرد"}
        </Button>
      </div>
    </form>
  );
}
