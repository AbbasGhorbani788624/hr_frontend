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
  VALID: "پست و شغل در این تاریخ هم‌پوشان هستند",
  INVALID: "پست و شغل در این تاریخ هم‌پوشانی ندارند",
  NOT_APPLICABLE: "پست یا شغل primary در این تاریخ نیست",
};

export function positionJobRequirementStatusLabel(status: string) {
  return positionJobRequirementStatusLabels[status] ?? status;
}