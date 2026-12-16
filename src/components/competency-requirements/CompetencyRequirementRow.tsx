import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { rowActionButtonDangerClassName } from "../ui/tableStyles";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  requirementImportance,
  type CompetencyRequirementDraft,
  type RequirementCompetency,
  type RequirementLevel,
} from "./competencyRequirementSchema";

type LevelsResponse = {
  success: true;
  data: RequirementLevel[];
};

type FieldErrors = Partial<
  Record<
    "competencyId" | "requiredLevelId" | "importance" | "description",
    string
  >
>;

const inputClassName =
  "h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60";

const importanceLabels: Record<(typeof requirementImportance)[number], string> =
  {
    ESSENTIAL: "ضروری",
    IMPORTANT: "مهم",
    PREFERRED: "ترجیحی",
  };

export function CompetencyRequirementRow({
  row,
  rows,
  competencies,
  errors,
  resourceNoun,
  disabled,
  onChange,
  onRemove,
}: {
  row: CompetencyRequirementDraft;
  rows: CompetencyRequirementDraft[];
  competencies: RequirementCompetency[];
  errors?: FieldErrors;
  resourceNoun: string;
  disabled?: boolean;
  onChange: (
    rowId: string,
    changes: Partial<CompetencyRequirementDraft>,
  ) => void;
  onRemove: (rowId: string) => void;
}) {
  const [levelResult, setLevelResult] = useState<{
    competencyId: string;
    levels: RequirementLevel[];
  } | null>(null);
  const [levelError, setLevelError] = useState<{
    competencyId: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!row.competencyId) {
      return;
    }

    let isMounted = true;
    api
      .get<LevelsResponse>(
        `/company/competencies/${encodeURIComponent(row.competencyId)}/levels`,
      )
      .then(({ data }) => {
        if (isMounted) {
          setLevelResult({
            competencyId: row.competencyId,
            levels: data.data,
          });
          setLevelError(null);
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setLevelError({
            competencyId: row.competencyId,
            message: getApiErrorMessage(
              error,
              "دریافت سطح‌های شایستگی انجام نشد.",
            ),
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [row.competencyId]);

  const loadedLevels =
    levelResult?.competencyId === row.competencyId
      ? levelResult.levels
      : null;
  const currentLevelError =
    levelError?.competencyId === row.competencyId
      ? levelError.message
      : "";
  const isLoadingLevels =
    Boolean(row.competencyId) && loadedLevels === null && !currentLevelError;

  const selectedCompetency =
    row.selectedCompetency ??
    competencies.find(({ id }) => id === row.competencyId) ??
    null;
  const isInactive = selectedCompetency?.status === "INACTIVE";
  const selectedByOtherRows = new Set(
    rows
      .filter(
        (otherRow) =>
          otherRow.rowId !== row.rowId && otherRow.competencyId.length > 0,
      )
      .map((otherRow) => otherRow.competencyId),
  );
  const availableCompetencies = competencies.filter(
    (competency) =>
      !selectedByOtherRows.has(competency.id) ||
      competency.id === row.competencyId,
  );
  const showFallbackCompetency =
    selectedCompetency &&
    !availableCompetencies.some(({ id }) => id === selectedCompetency.id);
  const levels = loadedLevels ?? [];
  const showFallbackLevel =
    row.fallbackLevel &&
    !levels.some(({ id }) => id === row.fallbackLevel?.id);

  const update = (changes: Partial<CompetencyRequirementDraft>) =>
    onChange(row.rowId, changes);

  return (
    <article className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-text-primary">
            شایستگی موردنیاز
          </h4>
          {isInactive && (
            <p className="mt-1 text-xs leading-5 text-warning">
              این شایستگی غیرفعال است؛ آن را از مجموعهٔ {resourceNoun} حذف
              کنید.
            </p>
          )}
        </div>
        <Button
          type="button"
          disabled={disabled}
          onClick={() => onRemove(row.rowId)}
          className={`${rowActionButtonDangerClassName} h-8 shrink-0 disabled:cursor-not-allowed`}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          حذف از مجموعه
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div>
          <label
            htmlFor={`${row.rowId}-competency`}
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            شایستگی *
          </label>
          <Select
            id={`${row.rowId}-competency`}
            value={row.competencyId}
            disabled={disabled || isInactive}
            onChange={(event) => {
              const competencyId = event.currentTarget.value;
              const competency =
                competencies.find((item) => item.id === competencyId) ?? null;
              update({
                competencyId,
                requiredLevelId: "",
                selectedCompetency: competency,
                fallbackLevel: null,
              });
            }}
            aria-invalid={Boolean(errors?.competencyId)}
            className={`${inputClassName} ${
              errors?.competencyId ? "border-danger" : ""
            }`}
          >
            <option value="">انتخاب شایستگی</option>
            {showFallbackCompetency && selectedCompetency && (
              <option value={selectedCompetency.id}>
                {selectedCompetency.name}
                {isInactive ? " (غیرفعال)" : ""}
              </option>
            )}
            {availableCompetencies.map((competency) => (
              <option key={competency.id} value={competency.id}>
                {competency.name}
              </option>
            ))}
          </Select>
          {errors?.competencyId && (
            <p className="mt-1 text-xs text-danger" role="alert">
              {errors.competencyId}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${row.rowId}-level`}
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            سطح موردنیاز *
          </label>
          <Select
            id={`${row.rowId}-level`}
            value={row.requiredLevelId}
            disabled={
              disabled || !row.competencyId || isLoadingLevels || isInactive
            }
            onChange={(event) => {
              const requiredLevelId = event.currentTarget.value;
              const level =
                levels.find((item) => item.id === requiredLevelId) ?? null;
              update({
                requiredLevelId,
                fallbackLevel: level,
              });
            }}
            aria-invalid={Boolean(errors?.requiredLevelId)}
            className={`${inputClassName} ${
              errors?.requiredLevelId ? "border-danger" : ""
            }`}
          >
            <option value="">
              {isLoadingLevels ? "در حال دریافت سطح‌ها..." : "انتخاب سطح"}
            </option>
            {showFallbackLevel && row.fallbackLevel && (
              <option value={row.fallbackLevel.id}>
                سطح {toFarsiNumber(row.fallbackLevel.level)} — {row.fallbackLevel.title}
              </option>
            )}
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                سطح {toFarsiNumber(level.level)} — {level.title}
              </option>
            ))}
          </Select>
          {currentLevelError && (
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-xs leading-5 text-danger" role="alert">
                {currentLevelError}
              </p>
            </div>
          )}
          {errors?.requiredLevelId && (
            <p className="mt-1 text-xs text-danger" role="alert">
              {errors.requiredLevelId}
            </p>
          )}
          {loadedLevels?.length === 0 && !currentLevelError && (
            <p className="mt-1 text-xs text-warning" role="status">
              برای این شایستگی سطحی تعریف نشده است.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${row.rowId}-importance`}
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            اهمیت
          </label>
          <Select
            id={`${row.rowId}-importance`}
            value={row.importance}
            disabled={disabled || isInactive}
            onChange={(event) => {
              const value = event.currentTarget.value;
              const importance = requirementImportance.find(
                (item) => item === value,
              );
              if (importance) {
                update({ importance });
              }
            }}
            className={inputClassName}
          >
            {requirementImportance.map((importance) => (
              <option key={importance} value={importance}>
                {importanceLabels[importance]}
              </option>
            ))}
          </Select>
        </div>

        <div className="md:col-span-2 xl:col-span-3">
          <label
            htmlFor={`${row.rowId}-description`}
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            توضیحات
          </label>
          <Textarea
            id={`${row.rowId}-description`}
            value={row.description}
            maxLength={10000}
            disabled={disabled || isInactive}
            onChange={(event) =>
              update({ description: event.currentTarget.value })
            }
            aria-invalid={Boolean(errors?.description)}
            className={`min-h-20 w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 ${
              errors?.description ? "border-danger" : ""
            }`}
          />
          {errors?.description && (
            <p className="mt-1 text-xs text-danger" role="alert">
              {errors.description}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
