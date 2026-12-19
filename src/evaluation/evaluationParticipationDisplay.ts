import type {
  EvaluationCycle,
  EvaluationParticipationAssignment,
  EvaluationPhaseDisplayStatus,
  EvaluationPhaseTimelineItem,
} from "./api";
import { toFarsiNumber } from "../utils/TofarsiNumber";

const phaseLabels: Record<string, string> = {
  INITIAL: "آغاز دوره",
  DURING: "حین دوره",
  FINAL: "ارزیابی پایانی",
};

const cycleStatusLabels: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  ACTIVE: "فعال",
  COMPLETED: "پایان دوره",
};

const assignmentStatusLabels: Record<string, string> = {
  PENDING: "در انتظار شروع",
  ACTIVE: "در جریان",
  CLOSED: "بسته‌شده",
  COMPLETED: "پایان دوره",
  CANCELLED: "لغو‌شده",
};

const phaseDisplayLabels: Record<EvaluationPhaseDisplayStatus, string> = {
  PENDING: "در انتظار شروع",
  OPEN: "مرحله فعلی",
  COMPLETED: "پایان دوره",
  EXPIRED: "انجام‌نشده / منقضی‌شده",
};

export function evaluationPhaseLabel(phase: string | null | undefined) {
  if (!phase) {
    return "در انتظار شروع";
  }
  return phaseLabels[phase] ?? phase;
}

export function evaluationCycleStatusLabel(status: string | undefined) {
  if (!status) {
    return "—";
  }
  return cycleStatusLabels[status] ?? status;
}

export function formatAssignmentCloseReasonDetail(
  closeReason: string | null | undefined,
  closeReasonDetail: string | null | undefined,
) {
  if (closeReason === "INITIAL_GOAL_AGREEMENT_EXPIRED") {
    return "به‌دلیل پایان مهلت مرحله آغاز دوره، توافق و قفل اهداف عملکردی تکمیل نشد";
  }
  return closeReasonDetail ?? null;
}

export function evaluationAssignmentStatusLabel(status: string | undefined) {
  if (!status) {
    return "—";
  }
  return assignmentStatusLabels[status] ?? status;
}

export function evaluationPhaseDisplayStatusLabel(
  status: EvaluationPhaseDisplayStatus,
) {
  return phaseDisplayLabels[status];
}

export function formatPersianDateTime(value: string | null | undefined) {
  if (!value) {
    return "—";
  }
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatPersianDate(value: string | null | undefined) {
  if (!value) {
    return "—";
  }
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

export function formatRemainingDuration(ms: number | null | undefined) {
  if (ms == null) {
    return null;
  }
  if (ms <= 0) {
    return "مهلت به پایان رسیده است";
  }
  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];
  if (days > 0) {
    parts.push(`${toFarsiNumber(String(days))} روز`);
  }
  if (hours > 0) {
    parts.push(`${toFarsiNumber(String(hours))} ساعت`);
  }
  if (minutes > 0 && days < 2) {
    parts.push(`${toFarsiNumber(String(minutes))} دقیقه`);
  }
  return parts.length ? `${parts.join(" و ")} باقی مانده` : "کمتر از یک دقیقه";
}

export function currentPhaseWindow(assignment: EvaluationParticipationAssignment) {
  const phase = assignment.phases?.find((p) => p.phase === assignment.currentPhase);
  return phase ?? null;
}

export function cyclePhaseScheduleLines(cycle: EvaluationCycle | null) {
  if (!cycle) {
    return [];
  }
  return [
    { label: "پایان مرحله آغاز دوره", at: cycle.initialEndsAt },
    { label: "پایان مرحله حین دوره", at: cycle.duringEndsAt },
    { label: "پایان مرحله نهایی", at: cycle.finalEndsAt },
  ];
}

export function phaseStatusBadgeClass(status: EvaluationPhaseDisplayStatus) {
  switch (status) {
    case "COMPLETED":
      return "bg-success/15 text-success";
    case "OPEN":
      return "bg-primary/15 text-primary";
    case "EXPIRED":
      return "bg-danger/15 text-danger";
    default:
      return "bg-background text-text-secondary border border-border";
  }
}

export function assignmentStatusBadgeClass(status: string | undefined) {
  switch (status) {
    case "ACTIVE":
      return "bg-primary/15 text-primary";
    case "COMPLETED":
      return "bg-success/15 text-success";
    case "CLOSED":
      return "bg-danger/15 text-danger";
    case "PENDING":
      return "bg-warning/15 text-warning";
    default:
      return "bg-background text-text-secondary border border-border";
  }
}

const PHASE_ORDER = ["INITIAL", "DURING", "FINAL"] as const;

export function resolveTimelineVisualStatus(
  phase: EvaluationPhaseTimelineItem,
  currentPhase: EvaluationParticipationAssignment["currentPhase"],
): EvaluationPhaseDisplayStatus {
  if (phase.status === "EXPIRED") {
    return "EXPIRED";
  }
  const phaseIdx = PHASE_ORDER.indexOf(phase.phase);
  const currentIdx = currentPhase ? PHASE_ORDER.indexOf(currentPhase) : -1;
  if (currentIdx > phaseIdx) {
    return "COMPLETED";
  }
  if (phase.storeStatus === "CLOSED" && phase.status === "COMPLETED") {
    return "COMPLETED";
  }
  return phase.status;
}

export function timelineFromAssignment(
  assignment: EvaluationParticipationAssignment,
): EvaluationPhaseTimelineItem[] {
  if (assignment.phaseTimeline?.length) {
    return assignment.phaseTimeline;
  }
  return (assignment.phases ?? []).map((phase) => ({
    id: phase.id,
    phase: phase.phase,
    status:
      phase.status === "UPCOMING"
        ? "PENDING"
        : phase.status === "OPEN"
          ? "OPEN"
          : "COMPLETED",
    opensAt: phase.opensAt,
    closesAt: phase.closesAt,
    closedAt: phase.closedAt,
    remainingMs: null,
    expiredReason: null,
  }));
}