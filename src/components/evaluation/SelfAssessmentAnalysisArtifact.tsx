import { LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "../ui/Button";
import type { EvaluationSelfAssessment } from "../../evaluation/api";

type Props = {
  assessment?: EvaluationSelfAssessment | null;
  onRetry: () => void;
  isRetrying: boolean;
};

export function SelfAssessmentAnalysisArtifact({
  assessment,
  onRetry,
  isRetrying,
}: Props) {
  if (!assessment || assessment.displayStatus === "NOT_STARTED") {
    return null;
  }

  if (
    assessment.displayStatus === "DRAFT" ||
    assessment.displayStatus === "SUBMITTED"
  ) {
    if (!assessment.analysisPending && !assessment.analysis && !assessment.analysisError) {
      if (assessment.displayStatus === "DRAFT") {
        return null;
      }
    }
  }

  if (assessment.analysisPending) {
    return (
      <section className="rounded-2xl border border-primary/25 bg-primary/5 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
          <LoaderCircle className="size-4 animate-spin text-primary" />
          نتیجه تحلیل خودارزیابی
        </div>
        <p className="mt-2 text-xs leading-6 text-text-secondary">
          تحلیل هوش مصنوعی در حال انجام است. پس از آماده شدن، برای هر دو نقش
          نمایش داده می‌شود.
        </p>
      </section>
    );
  }

  if (assessment.analysisError) {
    return (
      <section className="rounded-2xl border border-warning/35 bg-warning/5 p-4">
        <h2 className="text-sm font-bold text-text-primary">
          نتیجه تحلیل خودارزیابی
        </h2>
        <p className="mt-2 text-xs text-text-secondary">{assessment.analysisError}</p>
        <Button
          type="button"
          className="mt-3 h-9 rounded-xl bg-primary px-3 text-xs font-semibold text-white"
          disabled={isRetrying}
          onClick={onRetry}
        >
          تلاش مجدد برای تحلیل
        </Button>
      </section>
    );
  }

  if (!assessment.analysis) {
    return null;
  }

  const { analysis } = assessment;

  return (
    <section className="rounded-2xl border border-success/30 bg-surface p-4 shadow-sm">
      <span className="mb-2 inline-flex size-9 items-center justify-center rounded-xl bg-success/10 text-success">
        <Sparkles className="size-4" aria-hidden="true" />
      </span>
      <h2 className="text-sm font-bold text-text-primary">
        نتیجه تحلیل خودارزیابی
      </h2>
      <p className="mt-1 text-xs text-text-secondary">
        خروجی رسمی تحلیل — جدا از پاسخ‌های گفت‌وگوی دستیار
      </p>
      <p className="mt-3 text-sm leading-7 text-text-primary">
        {analysis.summary}
      </p>
      {analysis.strengths.length > 0 ? (
        <motionList title="نقاط قوت" items={analysis.strengths} />
      ) : null}
      {analysis.growthAreas.length > 0 ? (
        <motionList title="زمینه‌های قابل بهبود" items={analysis.growthAreas} />
      ) : null}
      {analysis.goalAlignmentNotes ? (
        <p className="mt-3 rounded-xl bg-background/80 p-3 text-xs leading-6 text-text-secondary">
          <span className="font-semibold text-text-primary">هم‌راستایی با اهداف: </span>
          {analysis.goalAlignmentNotes}
        </p>
      ) : null}
    </section>
  );
}

function motionList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="mt-3">
      <p className="text-xs font-semibold text-text-primary">{title}</p>
      <ul className="mt-1 list-disc pr-5 text-xs leading-6 text-text-secondary">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}