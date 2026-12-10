import { AlertTriangle } from "lucide-react";
import { positionJobRequirementStatusLabel } from "../employees/assignmentStatusLabels";
import type { ProfileResolutionData } from "./profileInsightsTypes";

function assignmentContextIssues(
  context: ProfileResolutionData["context"] | undefined,
): string[] {
  if (!context) return [];
  const issues: string[] = [];
  if (!context.primaryPositionAssignment) {
    issues.push("انتساب پست فعال ثبت نشده است.");
  }
  if (!context.workDepartment?.name) {
    issues.push("واحد سازمانی روی پست فعال تنظیم نشده است.");
  }
  if (!context.primaryJobAssignment) {
    issues.push("انتساب شغل فعال ثبت نشده است.");
  }
  if (context.positionJobRequirementStatus === "INVALID") {
    issues.push(
      "برای جفت پست و شغل فعلی، لینک پست–شغل در ساختار سازمان تعریف نشده است.",
    );
  }
  return issues;
}

export function ProfileAssignmentContextBanner({
  context,
  showAnchorLink,
}: {
  context: ProfileResolutionData["context"] | undefined;
  showAnchorLink?: boolean;
}) {
  const issues = assignmentContextIssues(context);
  if (issues.length === 0) {
    return null;
  }

  return (
    <div
      className="flex flex-wrap items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-text-primary"
      role="status"
    >
      <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium">
          زمینهٔ انتساب ناقص است؛ ممکن است فقط بخشی از انتظارات سازمان (مثلاً
          سطح شرکت) نمایش داده شود.
        </p>
        <ul className="list-inside list-disc text-text-secondary">
          {issues.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {context?.positionJobRequirementStatus ? (
          <p className="text-text-secondary">
            وضعیت پست/شغل:{" "}
            {positionJobRequirementStatusLabel(
              context.positionJobRequirementStatus,
            )}
          </p>
        ) : null}
        {showAnchorLink ? (
          <a
            href="#profile-org-context"
            className="inline-block font-medium text-primary hover:underline"
          >
            مشاهدهٔ جایگاه سازمانی
          </a>
        ) : null}
      </div>
    </div>
  );
}
