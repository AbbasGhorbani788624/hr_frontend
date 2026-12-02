import { useState } from "react";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import type {
  PositionAssignment,
  PositionAssignmentResponse,
  PositionCompetencyOption,
  PositionProfileLevel,
} from "./positionProfileSchema";

type CompetencyDraft = {
  rowKey: string;
  competencyId: string;
  selfLevelId: string;
  evidence: string;
  competencyName: string;
  fallbackLevel: PositionProfileLevel | null;
};

type CompetencyField = "competencyId" | "selfLevelId";
type CompetencyErrors = Record<
  string,
  Partial<Record<CompetencyField, string>>
>;

const fieldClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60";

const competencyTableColumns: ProfileTableColumn<CompetencyDraft>[] = [
  { id: "name", header: "شایستگی", render: (row) => row.competencyName },
  {
    id: "level",
    header: "سطح خودارزیابی",
    render: (row) => row.fallbackLevel?.title ?? "",
  },
  { id: "evidence", header: "شواهد", render: (row) => row.evidence },
];

let nextRowId = 0;

function createRowKey() {
  nextRowId += 1;
  return `position-competency-${nextRowId}`;
}

function toDraft(
  entry: PositionAssignment["competencies"]["competencies"][number],
): CompetencyDraft {
  return {
    rowKey: entry.id,
    competencyId: entry.competencyId,
    selfLevelId: entry.selfLevelId,
    evidence: entry.evidence ?? "",
    competencyName: entry.competencyName,
    fallbackLevel: {
      id: entry.selfLevelId,
      level: entry.selfLevel,
      title: entry.selfLevelTitle,
      description: entry.selfLevelDescription,
    },
  };
}

export function PositionCompetenciesEditor({
  assignment,
  onUpdated,
}: {
  assignment: PositionAssignment;
  onUpdated: (assignment: PositionAssignment) => void;
}) {
  const [description, setDescription] = useState(
    assignment.competencies.description ?? "",
  );
  const [rows, setRows] = useState<CompetencyDraft[]>(() =>
    assignment.competencies.competencies.map(toDraft),
  );
  const [errors, setErrors] = useState<CompetencyErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [editingRowKey, setEditingRowKey] = useState<string | null>(null);

  const availableCompetencies = assignment.position.competencies;

  const clearFeedback = () => {
    setSaveError("");
  };

  const updateRow = (rowKey: string, changes: Partial<CompetencyDraft>) => {
    setRows((current) =>
      current.map((row) =>
        row.rowKey === rowKey ? { ...row, ...changes } : row,
      ),
    );
    setErrors((current) => ({ ...current, [rowKey]: {} }));
    clearFeedback();
  };

  const addRow = () => {
    const rowKey = createRowKey();
    setRows((current) => [
      ...current,
      {
        rowKey,
        competencyId: "",
        selfLevelId: "",
        evidence: "",
        competencyName: "",
        fallbackLevel: null,
      },
    ]);
    setEditingRowKey(rowKey);
    clearFeedback();
  };

  const removeRow = (rowKey: string) => {
    setRows((current) => current.filter((row) => row.rowKey !== rowKey));
    setEditingRowKey((current) => current === rowKey ? null : current);
    setErrors((current) => {
      const next = { ...current };
      delete next[rowKey];
      return next;
    });
    clearFeedback();
  };

  const validateRows = () => {
    const nextErrors: CompetencyErrors = {};
    const seenCompetencies = new Set<string>();
    const availableById = new Map(
      availableCompetencies.map((item) => [item.competencyId, item]),
    );

    for (const row of rows) {
      const rowErrors: Partial<Record<CompetencyField, string>> = {};
      if (!row.competencyId) {
        rowErrors.competencyId = "یک شایستگی انتخاب کنید.";
      } else if (seenCompetencies.has(row.competencyId)) {
        rowErrors.competencyId = "هر شایستگی را فقط یک‌بار انتخاب کنید.";
      }

      if (row.competencyId) seenCompetencies.add(row.competencyId);

      const competency = availableById.get(row.competencyId);
      if (row.competencyId && !competency) {
        rowErrors.competencyId =
          "این شایستگی دیگر برای پست انتخاب‌شده قابل ثبت نیست؛ آن را حذف یا جایگزین کنید.";
      } else if (
        competency &&
        !competency.levels.some((level) => level.id === row.selfLevelId)
      ) {
        rowErrors.selfLevelId =
          "سطح خوداظهاری را از سطح‌های همین شایستگی انتخاب کنید.";
      }

      if (!row.selfLevelId) {
        rowErrors.selfLevelId = "سطح فعلی خوداظهاری الزامی است.";
      }

      if (Object.keys(rowErrors).length > 0) {
        nextErrors[row.rowKey] = rowErrors;
      }
    }

    return nextErrors;
  };

  const handleSave = async () => {
    clearFeedback();
    const nextErrors = validateRows();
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
          competencies: {
            description: description.trim() || null,
            competencies: rows.map((row) => ({
              competencyId: row.competencyId,
              selfLevelId: row.selfLevelId,
              evidence: row.evidence.trim() || null,
            })),
          },
        },
      );
      setDescription(data.data.competencies.description ?? "");
      setRows(data.data.competencies.competencies.map(toDraft));
      onUpdated(data.data);
      setEditingRowKey(null);
      toast.success("شایستگی‌های این انتساب پست ذخیره شدند.");
    } catch (error) {
      setSaveError(
        getApiErrorMessage(
          error,
          "ذخیره شایستگی‌های این انتساب پست انجام نشد.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-text-primary">
          شایستگی‌های پست: {assignment.position.title}
        </h3>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          فقط شایستگی‌های موردنیاز تعریف‌شده برای این پست قابل انتخاب هستند و
          اطلاعات به همین انتساب تعلق دارد.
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
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
          />
        </label>
      </section>

      {availableCompetencies.length === 0 && (
        <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6 text-text-primary">
          برای این پست شایستگی موردنیازی در کاتالوگ شرکت تعریف نشده است؛ تا
          افزودن شایستگی موردنیاز، امکان ثبت شایستگی پستی وجود ندارد.
        </p>
      )}

      <ProfileItemsTable
        columns={competencyTableColumns}
        data={rows.filter((row) =>
          assignment.competencies.competencies.some(
            (entry) => entry.id === row.rowKey,
          ),
        )}
        disabled={isSaving}
        emptyMessage="هنوز شایستگی‌ای برای این انتساب ثبت نشده است."
        getRowId={(row) => row.rowKey}
        onEdit={(row) => setEditingRowKey(row.rowKey)}
        onDelete={(row) => removeRow(row.rowKey)}
      />
      {rows.length === 0 && (
        <p className="text-sm leading-6 text-text-secondary">
          ذخیرهٔ آرایهٔ خالی، شایستگی‌های همین انتساب را پاک می‌کند.
        </p>
      )}
      {rows.map((row, index) => {
          if (row.rowKey !== editingRowKey) return null;
          const rowErrors = errors[row.rowKey];
          const selectedCompetency = availableCompetencies.find(
            (item) => item.competencyId === row.competencyId,
          );
          const selectedByOtherRows = new Set(
            rows
              .filter(
                (otherRow) =>
                  otherRow.rowKey !== row.rowKey && otherRow.competencyId,
              )
              .map((otherRow) => otherRow.competencyId),
          );
          const options = availableCompetencies.filter(
            (item) =>
              !selectedByOtherRows.has(item.competencyId) ||
              item.competencyId === row.competencyId,
          );
          const levels = selectedCompetency?.levels ?? [];
          const hasFallbackCompetency =
            Boolean(row.competencyId) && !selectedCompetency;
          const hasFallbackLevel =
            row.fallbackLevel &&
            !levels.some((level) => level.id === row.fallbackLevel?.id);

          return (
            <article
              key={row.rowKey}
              className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
            >
              <header className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-text-primary">
                    شایستگی {toFarsiNumber(index + 1)}
                  </h4>
                  {hasFallbackCompetency && (
                    <p className="mt-1 text-xs leading-5 text-warning">
                      این شایستگی دیگر در الزامات پست نیست؛ برای ذخیره، آن را
                      حذف یا با مورد مجاز جایگزین کنید.
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={() => removeRow(row.rowKey)}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-danger hover:bg-danger/10 disabled:opacity-60"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  حذف
                </Button>
              </header>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-text-primary">
                  شایستگی مورد ارزیابی *
                  <select
                    value={row.competencyId}
                    onChange={(event) => {
                      const competencyId = event.currentTarget.value;
                      const option = availableCompetencies.find(
                        (item) => item.competencyId === competencyId,
                      );
                      updateRow(row.rowKey, {
                        competencyId,
                        selfLevelId: "",
                        competencyName: option?.name ?? "",
                        fallbackLevel: null,
                      });
                    }}
                    disabled={isSaving}
                    aria-invalid={Boolean(rowErrors?.competencyId)}
                    className={`${fieldClassName} ${
                      rowErrors?.competencyId ? "border-danger" : ""
                    }`}
                  >
                    <option value="">انتخاب شایستگی</option>
                    {hasFallbackCompetency && (
                      <option value={row.competencyId}>
                        {row.competencyName || "شایستگی ناموجود"}
                      </option>
                    )}
                    {options.map((option: PositionCompetencyOption) => (
                      <option key={option.competencyId} value={option.competencyId}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                  {rowErrors?.competencyId && (
                    <span className="mt-1 block text-xs text-danger" role="alert">
                      {rowErrors.competencyId}
                    </span>
                  )}
                  {selectedCompetency && (
                    <span className="mt-1 block text-xs text-text-secondary">
                      سطح مورد انتظار پست:{" "}
                      {selectedCompetency.requiredLevel.title}
                    </span>
                  )}
                </label>

                <label className="text-sm font-medium text-text-primary">
                  سطح فعلی خوداظهاری *
                  <select
                    value={row.selfLevelId}
                    onChange={(event) => {
                      const selfLevelId = event.currentTarget.value;
                      const level = levels.find(
                        (item) => item.id === selfLevelId,
                      );
                      updateRow(row.rowKey, {
                        selfLevelId,
                        fallbackLevel: level ?? null,
                      });
                    }}
                    disabled={isSaving || !row.competencyId}
                    aria-invalid={Boolean(rowErrors?.selfLevelId)}
                    className={`${fieldClassName} ${
                      rowErrors?.selfLevelId ? "border-danger" : ""
                    }`}
                  >
                    <option value="">انتخاب سطح</option>
                    {hasFallbackLevel && row.fallbackLevel && (
                      <option value={row.fallbackLevel.id}>
                        سطح {toFarsiNumber(row.fallbackLevel.level)} —{" "}
                        {row.fallbackLevel.title} (دیگر قابل انتخاب نیست)
                      </option>
                    )}
                    {levels.map((level) => (
                      <option key={level.id} value={level.id}>
                        سطح {toFarsiNumber(level.level)} — {level.title}
                      </option>
                    ))}
                  </select>
                  {rowErrors?.selfLevelId && (
                    <span className="mt-1 block text-xs text-danger" role="alert">
                      {rowErrors.selfLevelId}
                    </span>
                  )}
                </label>

                <label className="text-sm font-medium text-text-primary sm:col-span-2">
                  شواهد و مثال‌های رفتاری
                  <textarea
                    maxLength={10000}
                    rows={3}
                    value={row.evidence}
                    onChange={(event) =>
                      updateRow(row.rowKey, {
                        evidence: event.currentTarget.value,
                      })
                    }
                    disabled={isSaving}
                    className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
                  />
                </label>
              </div>
            </article>
          );
      })}

      <Button
        type="button"
        disabled={isSaving || availableCompetencies.length === 0}
        onClick={addRow}
        className="inline-flex items-center gap-2 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-light/60 disabled:opacity-60"
      >
        <Plus aria-hidden="true" className="size-4" />
        افزودن شایستگی
      </Button>

      {saveError && (
        <p className="text-sm leading-6 text-danger" role="alert">
          {saveError}
        </p>
      )}
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={isSaving}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Save aria-hidden="true" className="size-4" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره شایستگی‌ها"}
        </Button>
      </div>
    </div>
  );
}
