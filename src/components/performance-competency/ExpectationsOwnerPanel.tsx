import { OrgScopeEntitySelect } from "./OrgScopeEntitySelect";
import { CompetencyExpectationSourceSelect } from "./CompetencyExpectationSourceSelect";
import { competencySourceDefinition } from "./competencyExpectationSources";
import type { OrgScope } from "./types";

type ExpectationsOwnerPanelProps = {
  companyId: string;
  companyName: string;
  panelMode: "goals" | "competency";
  scope: OrgScope;
  entityId: string;
  profileId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
  onProfileIdChange: (id: string) => void;
  onProfileError: (message: string) => void;
  onLifecycleSuccess: () => void;
};

export function ExpectationsOwnerPanel({
  companyId,
  companyName,
  panelMode,
  scope,
  entityId,
  profileId: _profileId,
  onScopeChange,
  onEntityChange,
  onProfileIdChange: _onProfileIdChange,
  onProfileError: _onProfileError,
  onLifecycleSuccess: _onLifecycleSuccess,
}: ExpectationsOwnerPanelProps) {
  const ownerReady = scope === "COMPANY" || Boolean(entityId);
  const sourceDef = competencySourceDefinition(scope);

  return (
    <div className="space-y-4">
      {panelMode === "competency" ? (
        <CompetencyExpectationSourceSelect
          companyId={companyId}
          companyName={companyName}
          scope={scope}
          entityId={entityId}
          onScopeChange={onScopeChange}
          onEntityChange={onEntityChange}
        />
      ) : (
        <OrgScopeEntitySelect
          companyId={companyId}
          companyName={companyName}
          mode="performance"
          scope={scope}
          entityId={entityId}
          onScopeChange={onScopeChange}
          onEntityChange={onEntityChange}
        />
      )}

      {panelMode === "goals" && ownerReady ? (
        <p className="text-xs leading-5 text-text-secondary">
          {scope === "COMPANY"
            ? "اهداف سطح شرکت؛ مستقل از واحد، پست و شغل. هر هدف با ذخیره در همین لیست اعمال می‌شود."
            : "اهداف فقط برای مالک انتخاب‌شده؛ افزودن، ویرایش و حذف مستقیم است."}
        </p>
      ) : panelMode === "goals" && !ownerReady ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-text-secondary">
          برای مدیریت اهداف، ابتدا مالک (واحد، پست یا شغل) را انتخاب کنید.
        </p>
      ) : panelMode === "competency" && ownerReady ? (
        <p className="text-xs leading-5 text-text-secondary">
          {sourceDef?.description ?? "انتظارات همین مالک."} افزودن، ویرایش و
          حذف در فهرست زیر بلافاصله اعمال می‌شود.
        </p>
      ) : panelMode === "competency" && !ownerReady ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-text-secondary">
          {sourceDef?.ownerFieldLabel
            ? `برای مدیریت انتظارات، ${sourceDef.ownerFieldLabel} را انتخاب کنید.`
            : "مالک انتظارات را انتخاب کنید."}
        </p>
      ) : null}
    </div>
  );
}