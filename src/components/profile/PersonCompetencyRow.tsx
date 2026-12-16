import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { Trash2 } from "lucide-react";
import { Button } from "../ui/Button";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type {
  AvailablePersonCompetency,
  PersonCompetencyDraft,
} from "./personCompetencySchema";

type FieldErrors = Partial<
  Record<"competencyId" | "selfLevelId" | "evidence", string>
>;

const fieldClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60";

export function PersonCompetencyRow({
  row,
  rows,
  availableCompetencies,
  errors,
  disabled,
  onChange,
  onRemove,
  variant = "default",
}: {
  row: PersonCompetencyDraft;
  rows: PersonCompetencyDraft[];
  availableCompetencies: AvailablePersonCompetency[];
  errors?: FieldErrors;
  disabled: boolean;
  variant?: "default" | "supplementary";
  onChange: (rowId: string, changes: Partial<PersonCompetencyDraft>) => void;
  onRemove: (rowId: string) => void;
}) {
  const selectedCompetency =
    row.selectedCompetency ??
    availableCompetencies.find(
      ({ competencyId }) => competencyId === row.competencyId,
    ) ??
    null;
  const listedLevels = selectedCompetency?.levels ?? [];
  const levels = listedLevels.map((level) => ({
    id: level.id,
    level: level.level,
    title: level.title,
    description: level.description,
  }));
  const selectedByOtherRows = new Set(
    rows
      .filter(
        (otherRow) =>
          otherRow.rowId !== row.rowId && otherRow.competencyId.length > 0,
      )
      .map((otherRow) => otherRow.competencyId),
  );
  const options = availableCompetencies.filter(
    ({ competencyId }) =>
      !selectedByOtherRows.has(competencyId) ||
      competencyId === row.competencyId,
  );
  const hasFallbackCompetency =
    Boolean(row.competencyId) &&
    !availableCompetencies.some(
      ({ competencyId }) => competencyId === row.competencyId,
    );
  const hasFallbackLevel =
    row.fallbackLevel &&
    !levels.some(({ id }) => id === row.fallbackLevel?.id);

  return (
    <article className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-text-primary">
            {variant === "supplementary"
              ? "شایستگی تکمیلی خوداظهاری"
              : "شایستگی شخصی"}
          </h3>
          {hasFallbackCompetency && (
            <p className="mt-1 text-xs leading-5 text-warning">
              این شایستگی دیگر در فهرست قابل انتخاب نیست؛ برای ذخیره باید آن را
              حذف کنید.
            </p>
          )}
        </div>
        <Button
          type="button"
          disabled={disabled}
          onClick={() => onRemove(row.rowId)}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-danger hover:bg-danger/10 disabled:opacity-50"
        >
          <Trash2 className="size-4" aria-hidden="true" />
          حذف
        </Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${row.rowId}-person-competency`}
            className="text-sm font-medium text-text-primary"
          >
            شایستگی *
          </label>
          <Select
            id={`${row.rowId}-person-competency`}
            value={row.competencyId}
            disabled={disabled || Boolean(hasFallbackCompetency)}
            onChange={(event) => {
              const competencyId = event.currentTarget.value;
              const selected = availableCompetencies.find(
                (item) => item.competencyId === competencyId,
              );
              onChange(row.rowId, {
                competencyId,
                selfLevelId: "",
                selectedCompetency: selected ?? null,
                competencyName: selected?.name ?? "",
                fallbackLevel: null,
              });
            }}
            aria-invalid={Boolean(errors?.competencyId)}
            className={`${fieldClassName} ${
              errors?.competencyId ? "border-danger" : ""
            }`}
          >
            <option value="">انتخاب شایستگی</option>
            {hasFallbackCompetency && (
              <option value={row.competencyId}>
                {row.competencyName || selectedCompetency?.name || "شایستگی"}{" "}
                (غیرقابل انتخاب)
              </option>
            )}
            {options.map((competency) => (
              <option
                key={competency.competencyId}
                value={competency.competencyId}
              >
                {competency.name}
              </option>
            ))}
          </Select>
          {errors?.competencyId && (
            <p className="mt-1 text-xs text-danger" role="alert">
              {errors.competencyId}
            </p>
          )}
          {variant !== "supplementary" &&
          selectedCompetency?.expectedLevelTitle ? (
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              سطح مورد انتظار شرکت: {selectedCompetency.expectedLevelTitle}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={`${row.rowId}-person-level`}
            className="text-sm font-medium text-text-primary"
          >
            سطح خودارزیابی *
          </label>
          <Select
            id={`${row.rowId}-person-level`}
            value={row.selfLevelId}
            disabled={
              disabled ||
              !row.competencyId ||
              Boolean(hasFallbackCompetency)
            }
            onChange={(event) => {
              const selfLevelId = event.currentTarget.value;
              const level = levels.find((item) => item.id === selfLevelId);
              onChange(row.rowId, {
                selfLevelId,
                fallbackLevel: level ?? null,
              });
            }}
            aria-invalid={Boolean(errors?.selfLevelId)}
            className={`${fieldClassName} ${
              errors?.selfLevelId ? "border-danger" : ""
            }`}
          >
            <option value="">انتخاب سطح</option>
            {hasFallbackLevel && row.fallbackLevel && (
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
          {errors?.selfLevelId && (
            <p className="mt-1 text-xs text-danger" role="alert">
              {errors.selfLevelId}
            </p>
          )}
          {row.competencyId &&
            !levels.length &&
            !hasFallbackLevel && (
              <p className="mt-1 text-xs text-warning" role="status">
                برای این شایستگی سطحی تعریف نشده است.
              </p>
            )}
        </div>

        <label className="text-sm font-medium text-text-primary sm:col-span-2">
          شواهد و توضیحات
          <Textarea
            maxLength={10000}
            rows={3}
            disabled={disabled}
            value={row.evidence}
            onChange={(event) =>
              onChange(row.rowId, { evidence: event.currentTarget.value })
            }
            aria-invalid={Boolean(errors?.evidence)}
            className={`mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60 ${
              errors?.evidence ? "border-danger" : ""
            }`}
          />
          {errors?.evidence && (
            <span className="mt-1 block text-xs text-danger" role="alert">
              {errors.evidence}
            </span>
          )}
        </label>
      </div>
    </article>
  );
}
