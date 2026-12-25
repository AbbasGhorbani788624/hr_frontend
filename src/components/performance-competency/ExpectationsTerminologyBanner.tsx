import { Link } from "react-router";
import { Sparkles } from "lucide-react";
import { expectationsEvaluationContrast } from "./expectationsPageCopy";

export function ExpectationsTerminologyBanner() {
  return (
    <aside
      className="rounded-2xl border border-primary/20 bg-primary-light/10 p-4 sm:p-5"
      aria-label="تفاوت انتظارات سازمانی و اهداف دوره"
    >
      <p className="text-sm font-bold text-text-primary">انتظارات سازمانی</p>
      <p className="mt-2 text-sm leading-6 text-text-secondary">
        {expectationsEvaluationContrast}
      </p>
      <Link
        to="/evaluation/participation"
        className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <Sparkles className="size-3.5" aria-hidden="true" />
        اهداف و توافق در دوره مدیریت عملکرد (کارتابل)
      </Link>
    </aside>
  );
}