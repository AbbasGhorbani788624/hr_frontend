import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import type { OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";
import { getApiErrorMessage } from "../../../lib/api";
import { fetchDraftContent, fetchDraftValidation } from "../../../lib/orgStructureVersionDraftApi";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import {
  computeDraftStructureStepCompletion,
  useDraftStructureStepCompletion,
} from "../../../hooks/useDraftStructureStepCompletion";
import { effectiveVersionPositionJobLinks } from "../../../lib/deriveVersionPositionJobLinks";
import { StructureDesignSteps } from "../StructureDesignSteps";
import type { StructureStepId } from "../StructureFlowStepper";
import { DraftEditorHeader } from "./draft/DraftEditorHeader";
import { DraftEnvironmentBar } from "./draft/DraftEnvironmentBar";
import { VersionDraftMetaLifecycleSection } from "./draft/VersionDraftMetaLifecycleSection";

export function VersionDraftEditorPanel({
  companyId,
  companyName,
  version,
  baseVersionLabel,
  onBack,
  onOpenWorkflow,
  canManageDraft = true,
  initialStep,
}: {
  companyId: string;
  companyName: string;
  version: OrgStructureVersionMeta;
  baseVersionLabel?: string | null;
  onBack: () => void;
  onOpenWorkflow: () => void;
  canManageDraft?: boolean;
  initialStep?: StructureStepId;
}) {
  const queryClient = useQueryClient();
  const [activeStep, setActiveStep] = useState<StructureStepId>(initialStep ?? "units");

  useEffect(() => {
    if (initialStep) {
      setActiveStep(initialStep);
    }
  }, [initialStep, version.id]);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const contentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", version.id],
    queryFn: () => fetchDraftContent(companyId, version.id),
  });

  const completionQuery = useDraftStructureStepCompletion(companyId, version.id);

  const validationQueryKey = [
    "company",
    companyId,
    "org-structure-draft-validation",
    version.id,
  ] as const;

  const validationQuery = useQuery({
    queryKey: [...validationQueryKey],
    queryFn: () => fetchDraftValidation(companyId, version.id),
    enabled: false,
  });

  const refreshAfterDraftMutation = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-draft-content", version.id],
    });
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "draft-structure-step-completion", version.id],
    });
    const hadValidation = queryClient.getQueryData(validationQueryKey) !== undefined;
    await queryClient.invalidateQueries({ queryKey: [...validationQueryKey] });
    if (hadValidation) {
      await queryClient.fetchQuery({
        queryKey: [...validationQueryKey],
        queryFn: () => fetchDraftValidation(companyId, version.id),
      });
    }
  };

  const completion = useMemo(() => {
    if (contentQuery.data) {
      return computeDraftStructureStepCompletion(contentQuery.data);
    }
    return completionQuery.data;
  }, [contentQuery.data, completionQuery.data]);

  const departments = contentQuery.data?.departments ?? [];
  const positions = contentQuery.data?.positions ?? [];
  const relations = contentQuery.data?.positionRelations ?? [];
  const jobs = contentQuery.data?.jobs ?? [];
  const derivedLinkCount = contentQuery.data
    ? effectiveVersionPositionJobLinks(contentQuery.data).length
    : 0;

  const statsLine = contentQuery.data
    ? `${toFarsiNumber(String(departments.length))} واحد · ${toFarsiNumber(String(jobs.length))} شغل · ${toFarsiNumber(String(positions.length))} پست · ${toFarsiNumber(String(relations.length))} رابطه مدیریتی`
    : undefined;

  if (version.status !== "PROPOSED") {
    return (
      <section className="rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
        فقط نسخه‌های پیشنهادی را می‌توانید این‌جا ویرایش کنید.
        <button type="button" className="mr-2 font-semibold text-primary" onClick={onBack}>
          بازگشت
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <DraftEnvironmentBar sticky />
      <DraftEditorHeader
        version={version}
        companyName={companyName}
        baseVersionLabel={baseVersionLabel ?? null}
        onBack={onBack}
        onOpenWorkflow={onOpenWorkflow}
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((v) => !v)}
        statsLine={statsLine}
      />

      {settingsOpen && canManageDraft ? (
        <VersionDraftMetaLifecycleSection
          companyId={companyId}
          version={version}
          canManage={canManageDraft}
          layout="settings-panel"
          showDeleteZone
          onDeleted={onBack}
        />
      ) : null}

      {validationQuery.isFetching ? (
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <LoaderCircle className="size-4 animate-spin" />
          در حال بررسی ساختار…
        </div>
      ) : null}
      {validationQuery.data ? <ValidationSummary data={validationQuery.data} /> : null}

      {contentQuery.isLoading ? (
        <div className="flex items-center gap-2 p-6 text-sm text-text-secondary">
          <LoaderCircle className="size-5 animate-spin" />
          بارگذاری محتوای پیش‌نویس…
        </div>
      ) : contentQuery.isError ? (
        <p className="text-sm text-danger">
          {getApiErrorMessage(contentQuery.error, "بارگذاری محتوا ناموفق بود.")}
        </p>
      ) : contentQuery.data ? (
        <StructureDesignSteps
          step={activeStep}
          onStepChange={setActiveStep}
          companyId={companyId}
          companyName={companyName}
          completion={completion}
          completionLoading={completionQuery.isLoading && !contentQuery.data}
          draftVersionId={version.id}
          draftVersionSource={version.source}
          onVersionsStep={onBack}
          onDraftMutated={refreshAfterDraftMutation}
          stepperVariant="draft"
          structureWorkspaceContext="version-draft"
        />
      ) : null}

      {activeStep === "overview" && contentQuery.data ? (
        <></>
      ) : null}
    </div>
  );
}

function ValidationSummary({
  data,
}: {
  data: Awaited<ReturnType<typeof fetchDraftValidation>>;
}) {
  return (
    <section className="space-y-2 rounded-2xl border border-border bg-surface p-4 text-sm">
      <h3 className="font-bold text-text-primary">نتیجه بررسی ساختار</h3>
      {data.hasDraftBlockingIssues ? (
        <p className="text-danger">موارد زیر باید قبل از تأیید رفع شوند.</p>
      ) : (
        <p className="text-success">مانع ساختاری برای تأیید دیده نشد.</p>
      )}
      {data.activationReadiness.wouldBlockActivation ? (
        <p className="text-warning">
          با وضعیت فعلی، عملیاتی‌سازی پس از انتشار ممکن است مسدود شود.
        </p>
      ) : null}
      {data.critical.length > 0 ? (
        <ul className="list-disc pr-5 text-danger">
          {data.critical.map((item, i) => (
            <li key={`c-${i}`}>{item.message}</li>
          ))}
        </ul>
      ) : null}
      {data.warnings.length > 0 ? (
        <ul className="list-disc pr-5 text-warning">
          {data.warnings.map((item, i) => (
            <li key={`w-${i}`}>{item.message}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}