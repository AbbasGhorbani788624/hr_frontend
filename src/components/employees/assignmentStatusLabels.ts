const positionAssignmentStatusLabels: Record<string, string> = {
  ACTIVE: "فعال",
  SUSPENDED: "معلق",
  ENDED: "پایان‌یافته",
  CANCELLED: "لغوشده",
};

const jobAssignmentStatusLabels: Record<string, string> = {
  ACTIVE: "فعال",
  INACTIVE: "غیرفعال",
};

export function positionAssignmentStatusLabel(status: string) {
  return positionAssignmentStatusLabels[status] ?? status;
}

export function jobAssignmentStatusLabel(status: string) {
  return jobAssignmentStatusLabels[status] ?? status;
}

const positionJobRequirementStatusLabels: Record<string, string> = {
  VALID: "لینک پست–شغل تأیید شده",
  INVALID: "لینک پست–شغل تعریف نشده",
  NOT_APPLICABLE: "پست یا شغل فعال نیست",
};

export function positionJobRequirementStatusLabel(status: string) {
  return positionJobRequirementStatusLabels[status] ?? status;
}