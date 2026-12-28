import type { DevelopmentPlan, DevelopmentPlanStatus } from "../../../evaluation/developmentPlanApi";

export type DevelopmentPlanStepId = 1 | 2 | 3;

export type StepperStepState = "complete" | "current" | "upcoming";

export type DevelopmentPlanStepperModel = {
  steps: {
    id: DevelopmentPlanStepId;
    label: string;
    state: StepperStepState;
  }[];
};

const STATUS_ORDER: DevelopmentPlanStatus[] = [
  "NOT_REQUESTED",
  "GENERATING_NARRATIVE",
  "FAILED",
  "NARRATIVE_READY",
  "GENERATING_ACTIONS",
  "ACTIONS_DRAFT",
  "LOCKED",
];

const statusRank = (status: DevelopmentPlanStatus) => {
  const index = STATUS_ORDER.indexOf(status);
  return index === -1 ? 0 : index;
};

export const buildDevelopmentPlanStepperModel = (
  plan: Pick<DevelopmentPlan, "status" | "actionsRequested">,
  hasNarrative: boolean,
): DevelopmentPlanStepperModel => {
  const { status } = plan;
  const actionsRequested = Boolean(plan.actionsRequested);

  let step1: StepperStepState = "upcoming";
  let step2: StepperStepState = "upcoming";
  let step3: StepperStepState = "upcoming";

  if (status === "NOT_REQUESTED" || status === "GENERATING_NARRATIVE" || status === "FAILED") {
    step1 = "current";
  } else if (statusRank(status) >= statusRank("NARRATIVE_READY") && hasNarrative) {
    step1 = "complete";
  }

  if (step1 === "complete" && status === "NARRATIVE_READY" && !actionsRequested) {
    step2 = "current";
  } else if (actionsRequested || statusRank(status) >= statusRank("GENERATING_ACTIONS")) {
    if (step1 === "complete") {
      step2 = "complete";
    }
  }

  if (
    actionsRequested &&
    (status === "NARRATIVE_READY" ||
      status === "GENERATING_ACTIONS" ||
      status === "ACTIONS_DRAFT")
  ) {
    step3 = "current";
  }
  if (status === "LOCKED") {
    step3 = "complete";
    step2 = "complete";
    step1 = "complete";
  }

  return {
    steps: [
      { id: 1, label: "تحلیل و پیش‌نویس برنامه", state: step1 },
      { id: 2, label: "تأیید آمادگی برای اقدامات", state: step2 },
      { id: 3, label: "تولید و تدوین اقدامات اجرایی", state: step3 },
    ],
  };
};