import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { ExpectedSelfAssessmentRow } from "./profileExpectedCompetencies";

const fieldClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60";

export function ExpectedCompetencySelfAssessmentRow({
  row,
  disabled,
  errors,
  onChange,
  expectationHint = "از انتظارات تعریف‌شده برای شرکت، واحد، پست، شغل یا شخص شما",
}: {
  row: ExpectedSelfAssessmentRow;
  disabled: boolean;
  errors?: { selfLevelId?: string; evidence?: string };
  onChange: (changes: Partial<ExpectedSelfAssessmentRow>) => void;
  expectationHint?: string;
}) {
  const expectedLabel =
    row.expectedLevelRank != null
      ? `${toFarsiNumber(String(row.expectedLevelRank))}${
          row.expectedLevelTitle ? ` — ${row.expectedLevelTitle}` : ""
        }`
      : "تعیین نشده در برآیند سازمان";

  return (
    <article className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <header>
        <h3 className="text-base font-semibold text-text-primary">
          {row.competencyName}
        </h3>
        <p className="mt-1 text-xs text-text-secondary">{expectationHint}</p>
      </header>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl border border-dashed border-border/80 bg-background px-3 py-2">
          <dt className="text-xs text-text-secondary">سطح مورد انتظار سازمان</dt>
          <dd className="mt-1 font-semibold text-text-primary">{expectedLabel}</dd>
        </div>
        <div>
          <label className="text-xs font-medium text-text-secondary">
            سطح خودارزیابی من
          </label>
          <Select
            className={fieldClassName}
            disabled={disabled || row.levels.length === 0}
            value={row.selfLevelId}
            onChange={(event) =>
              onChange({ selfLevelId: event.target.value })
            }
            aria-invalid={Boolean(errors?.selfLevelId)}
          >
            <option value="">هنوز تکمیل نشده</option>
            {row.levels.map((level) => (
              <option key={level.id} value={level.id}>
                {toFarsiNumber(String(level.level))}
                {level.title ? ` — ${level.title}` : ""}
              </option>
            ))}
          </Select>
          {errors?.selfLevelId ? (
            <p className="mt-1 text-xs text-danger">{errors.selfLevelId}</p>
          ) : null}
        </div>
      </dl>

      <label className="block text-sm font-medium text-text-primary">
        شواهد و توضیحات
        <Textarea
          maxLength={10000}
          rows={2}
          disabled={disabled}
          className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary"
          value={row.evidence}
          onChange={(event) => onChange({ evidence: event.target.value })}
          placeholder="مثال: مدیریت دو پروژه در سال گذشته…"
        />
      </label>
    </article>
  );
}