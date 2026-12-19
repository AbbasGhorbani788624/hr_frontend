import type { EvaluationActivationReadiness } from "../../evaluation/api";
import { evaluationRelationshipLabels } from "../../evaluation/evaluationRelationshipLabels";
import { EvaluationFormTemplatePicker } from "./EvaluationFormTemplatePicker";

type Props = {
  companyId: string;
  requiredRelationships: string[];
  formTemplateByRelationship: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  disabled?: boolean;
  readiness?: EvaluationActivationReadiness | null;
};

export function EvaluationCycleFormTemplatesSection({
  companyId,
  requiredRelationships,
  formTemplateByRelationship,
  onChange,
  disabled = false,
  readiness,
}: Props) {
  if (!requiredRelationships.length) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <h3 className="text-sm font-bold text-text-primary">
        اختصاص فرم به روش‌های ارزیابی
      </h3>
      <p className="mt-1 text-xs leading-5 text-text-secondary">
        برای روش‌های غیر از «بالا به پایین»، یک فرم از کتابخانه انتخاب کنید.
        جدیدترین فرم‌ها و جستجو در دسترس است.
      </p>
      <ul className="mt-4 space-y-4">
        {requiredRelationships.map((relationship) => {
          const meta = readiness?.templatesByRelationship?.[relationship];
          return (
            <li
              key={relationship}
              className="rounded-xl border border-border/80 bg-background/50 p-3"
            >
              <p className="text-xs font-semibold text-text-primary">
                {evaluationRelationshipLabels[relationship] ?? relationship}
              </p>
              {meta?.templateTitle && meta.ready ? (
                <p className="mt-0.5 text-[11px] text-success">
                  انتخاب‌شده: {meta.templateTitle}
                </p>
              ) : null}
              <div className="mt-2">
                <EvaluationFormTemplatePicker
                  companyId={companyId}
                  value={formTemplateByRelationship[relationship] ?? null}
                  onChange={(templateId) => {
                    const next = { ...formTemplateByRelationship };
                    if (templateId) {
                      next[relationship] = templateId;
                    } else {
                      delete next[relationship];
                    }
                    onChange(next);
                  }}
                  disabled={disabled}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}