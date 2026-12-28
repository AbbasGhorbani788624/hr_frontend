export type ParticipationCartableView = "evaluatee" | "evaluator" | "admin";

const STORAGE_KEY = "hr.evaluation.participation.view";
const OVERVIEW_EXPANDED_KEY = "hr.evaluation.participation.overviewExpanded";

export function readPersistedParticipationOverviewExpanded(): boolean {
  try {
    const value = localStorage.getItem(OVERVIEW_EXPANDED_KEY);
    if (value === "0") {
      return false;
    }
    if (value === "1") {
      return true;
    }
  } catch {
    /* ignore */
  }
  return true;
}

export function persistParticipationOverviewExpanded(expanded: boolean) {
  try {
    localStorage.setItem(OVERVIEW_EXPANDED_KEY, expanded ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function readPersistedParticipationView(): ParticipationCartableView {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (
      value === "evaluatee" ||
      value === "evaluator" ||
      value === "admin"
    ) {
      return value;
    }
  } catch {
    /* ignore */
  }
  return "evaluatee";
}

export function persistParticipationView(view: ParticipationCartableView) {
  try {
    localStorage.setItem(STORAGE_KEY, view);
  } catch {
    /* ignore */
  }
}

export function participationViewFromSearchParam(
  raw: string | null,
): ParticipationCartableView | null {
  if (raw === "evaluatee" || raw === "evaluator" || raw === "admin") {
    return raw;
  }
  return null;
}

/** کارتابل کار برای فیلتر تب‌ها وقتی `view` در URL نیست = ارزیابی‌شونده */
export function participationWorkbenchLensFromSearchParam(
  raw: string | null,
): "evaluatee" | "evaluator" {
  return raw === "evaluator" ? "evaluator" : "evaluatee";
}

export function participationCartableBackUrl(
  view?: ParticipationCartableView,
): string {
  const base = "/evaluation/participation";
  if (!view || view === "evaluatee") {
    return base;
  }
  return `${base}?view=${view}`;
}

/** Main IA tab on `/evaluation/participation` (distinct from role switch). */
export type ParticipationPageTab =
  | "work"
  | "self-assessments"
  | "final-analysis"
  | "development-plans"
  | "archives"
  | "cycles";

export type ParticipationPageBucket = "ALL" | "ACTION_REQUIRED" | "WAITING";

export function participationPageTabFromSearchParam(
  raw: string | null,
): ParticipationPageTab {
  if (raw === "archives" || raw === "cycles") {
    return raw;
  }
  if (raw === "self-assessments" || raw === "self_assessments") {
    return "self-assessments";
  }
  if (raw === "final-analysis" || raw === "final_analysis") {
    return "final-analysis";
  }
  if (raw === "development-plans" || raw === "development_plans") {
    return "development-plans";
  }
  return "work";
}

export function participationPageBucketFromSearchParam(
  raw: string | null,
): ParticipationPageBucket {
  if (raw === "ACTION_REQUIRED" || raw === "WAITING") {
    return raw;
  }
  return "ALL";
}

export function applyParticipationPageSearchParams(
  params: URLSearchParams,
  options: {
    view: ParticipationCartableView;
    pageTab: ParticipationPageTab;
    bucket: ParticipationPageBucket;
  },
) {
  if (options.view === "evaluatee") {
    params.delete("view");
  } else {
    params.set("view", options.view);
  }

  if (options.pageTab === "work") {
    params.delete("tab");
  } else {
    params.set("tab", options.pageTab);
  }

  if (
    options.pageTab !== "work" ||
    options.bucket === "ALL"
  ) {
    params.delete("bucket");
  } else {
    params.set("bucket", options.bucket);
  }
}