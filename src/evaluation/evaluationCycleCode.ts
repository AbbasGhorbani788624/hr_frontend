export function formatEvaluationCycleCode(cycleNumber: number) {
  return `PMO-${String(cycleNumber).padStart(4, "0")}`;
}