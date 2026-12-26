import { ClipboardList } from "lucide-react";
import type { EvaluationActivationReadiness } from "../../evaluation/api";
import { evaluationRelationshipLabels } from "../../evaluation/evaluationRelationshipLabels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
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
    <section
      id="compose-forms"
      className="scroll-mt-4 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
    >
      <div className="border-b border-border bg-gradient-to-l from-primary/5 via-surface to-surface px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ClipboardList className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 text-right">
            <h3 className="text-sm font-bold text-text-primary">
              اختصاص فرم به روش ارزیابی
            </h3>
           
          </div>
        </div>
      </div>

      <ul className="space-y-0 divide-y divide-border">
        {requiredRelationships.map((relationship) => {
          const meta = readiness?.templatesByRelationship?.[relationship];
          const templateId = formTemplateByRelationship[relationship] ?? null;
          const ready = Boolean(templateId) || Boolean(meta?.ready);

          return (
            <li key={relationship} className="p-4 sm:p-5">
              <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                    {evaluationRelationshipLabels[relationship] ?? relationship}
                  </span>
                  <StatusPill ready={ready} />
                </div>
                {meta?.questionCount != null && meta.ready ? (
                  <span className="text-[11px] text-text-secondary">
                    {toFarsiNumber(String(meta.questionCount))} سؤال در قالب
                    ذخیره‌شده
                  </span>
                ) : null}
              </header>

              <EvaluationFormTemplatePicker
                companyId={companyId}
                value={templateId}
                savedTitle={meta?.templateTitle ?? null}
                savedQuestionCount={meta?.questionCount ?? null}
                onChange={(nextId) => {
                  const next = { ...formTemplateByRelationship };
                  if (nextId) {
                    next[relationship] = nextId;
                  } else {
                    delete next[relationship];
                  }
                  onChange(next);
                }}
                disabled={disabled}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function StatusPill({ ready: _ready }: { ready: boolean }) {
  void _ready;
  return null;
}