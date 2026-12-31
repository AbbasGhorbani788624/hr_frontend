import type { PublishPreflightConflict } from "../../../lib/orgStructureVersionTypes";
import {
  presentOrgStructureConflict,
  type ConflictNavigationAction,
  type VersionConflictEditability,
} from "../../../lib/orgStructureVersionConflictUx";
import type { StructureStepId } from "../structureStepSearchParams";
import { Button } from "../../ui/Button";
import { ChevronDown } from "lucide-react";

export type PreflightConflictSeverity = "critical" | "warning";

/** یک ردیف در فهرست واحد — با `<details>` باز و بسته می‌شود. */
export function PreflightConflictDetailsRow({
  conflict,
  severity,
  editability,
  defaultOpen = false,
  onNavigateDraftStep,
  onCreateVersionFromThis,
  onReturnForCorrection,
  onViewSnapshot,
}: {
  conflict: PublishPreflightConflict;
  severity: PreflightConflictSeverity;
  editability: VersionConflictEditability;
  defaultOpen?: boolean;
  onNavigateDraftStep?: (step: StructureStepId) => void;
  onCreateVersionFromThis?: () => void;
  onReturnForCorrection?: () => void;
  onViewSnapshot?: () => void;
}) {
  const view = safePresentConflict(conflict, editability);
  const runNav = (action: ConflictNavigationAction | null) => {
    if (!action) {
      return;
    }
    if (action.type === "draft-step") {
      onNavigateDraftStep?.(action.step);
    } else if (action.type === "create-from-version") {
      onCreateVersionFromThis?.();
    } else if (action.type === "return-for-correction") {
      onReturnForCorrection?.();
    } else if (action.type === "view-snapshot") {
      onViewSnapshot?.();
    }
  };

  const navActions = [view.navigation, view.secondaryNavigation].filter(
    (a): a is ConflictNavigationAction => a != null,
  );

  const badgeClass =
    severity === "critical"
      ? "border-danger/40 bg-danger/10 text-danger"
      : "border-warning/40 bg-warning/10 text-warning";

  return (
    <details
      open={defaultOpen}
      className="group border-b border-border px-3 py-2 last:border-b-0"
    >
      <summary className="flex cursor-pointer list-none items-start gap-2 [&::-webkit-details-marker]:hidden">
        <ChevronDown
          className="mt-1 size-4 shrink-0 text-text-secondary transition-transform group-open:rotate-180"
          aria-hidden
        />
        <span
          className={`mt-0.5 shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${badgeClass}`}
        >
          {severity === "critical" ? "مانع انتشار" : "هشدار"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-6 text-text-primary">{view.title}</p>
          <p className="mt-0.5 text-sm leading-6 text-text-secondary">{view.whatHappened}</p>
        </div>
      </summary>

      <div className="me-2 mt-3 space-y-3 border-r border-border/70 pr-4 pb-1">
        <dl className="space-y-2 text-sm text-text-secondary">
          <div>
            <dt className="text-xs font-semibold text-text-primary">چرا مهم است؟</dt>
            <dd className="mt-0.5 leading-6">{view.whyItMatters}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-text-primary">چطور برطرف شود؟</dt>
            <dd className="mt-0.5 leading-6">{view.howToFix}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-text-primary">کجا اصلاح شود؟</dt>
            <dd className="mt-0.5 leading-6">{view.whereToFix}</dd>
          </div>
        </dl>

        {view.lockedVersionNote ? (
          <p className="text-xs leading-5 text-text-secondary">{view.lockedVersionNote}</p>
        ) : null}

        {navActions.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {navActions.map((action) => (
              <Button
                key={action.label}
                type="button"
                variant="secondary"
                className="h-8 text-xs"
                onClick={() => runNav(action)}
              >
                {action.label}
              </Button>
            ))}
          </div>
        ) : null}
      </div>
    </details>
  );
}

function safePresentConflict(
  conflict: PublishPreflightConflict,
  editability: VersionConflictEditability,
) {
  try {
    return presentOrgStructureConflict(conflict, editability);
  } catch {
    return {
      title: conflict.kind || "مشکل ساختاری",
      whatHappened: conflict.message?.trim() || "شرح این مورد در دسترس نیست.",
      whyItMatters: "تا رفع این مورد، ادامهٔ این مرحله ممکن نیست.",
      howToFix: "محتوای نسخه را در طراحی ساختار بازبینی کنید.",
      whereToFix: "طراحی ساختار سازمانی",
      lockedVersionNote: null,
      navigation: null,
      secondaryNavigation: null,
    };
  }
}