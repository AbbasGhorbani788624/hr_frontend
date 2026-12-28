import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import type { OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";
import { getApiErrorMessage } from "../../../lib/api";
import { fetchDraftContent, fetchDraftValidation } from "../../../lib/orgStructureVersionDraftApi";
import { orgStructureVersionStatusLabel, versionStatusClass } from "../../../lib/orgStructureVersionLabels";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { Button } from "../../ui/Button";
import { VersionDraftMetaLifecycleSection } from "./draft/VersionDraftMetaLifecycleSection";
import type { StructureStepId } from "../StructureFlowStepper";
import {
  computeDraftStructureStepCompletion,
  useDraftStructureStepCompletion,
} from "../../../hooks/useDraftStructureStepCompletion";
import { effectiveVersionPositionJobLinks } from "../../../lib/deriveVersionPositionJobLinks";
import { StructureDesignSteps } from "../StructureDesignSteps";

export function VersionDraftEditorPanel({
  companyId,
  companyName,
  version,
  onBack,
  onOpenWorkflow,
  canManageDraft = true,
}: {
  companyId: string;
  companyName: string;
  version: OrgStructureVersionMeta;
  onBack: () => void;
  onOpenWorkflow: () => void;
  canManageDraft?: boolean;
}) {
  const queryClient = useQueryClient();
  const [activeStep, setActiveStep] = useState<StructureStepId>("units");

  const contentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", version.id],
    queryFn: () => fetchDraftContent(companyId, version.id),
  });

  const completionQuery = useDraftStructureStepCompletion(companyId, version.id);

  const validationQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-validation", version.id],
    queryFn: () => fetchDraftValidation(companyId, version.id),
    enabled: false,
  });

  const validationQueryKey = [
    "company",
    companyId,
    "org-structure-draft-validation",
    version.id,
  ] as const;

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

  if (version.status !== "PROPOSED") {
    return (
      <section className="rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm">
        فقط نسخه‌های پیشنهادی قابل ویرایش مستقیم هستند.
        <button type="button" className="mr-2 font-semibold text-primary" onClick={onBack}>
          بازگشت
        </button>
      </section>
    );
  }

  const draftBanner = (
    <div className="mb-4 rounded-2xl border border-primary/25 bg-primary/5 p-4">
      <button type="button" className="text-sm font-semibold text-primary" onClick={onBack}>
        ← بازگشت به فهرست نسخه‌ها
      </button>
      <h2 className="mt-2 text-lg font-bold text-text-primary">
        طراحی نسخه {toFarsiNumber(String(version.versionNumber))} — {version.title}
      </h2>
      <p className="mt-1 text-sm text-text-secondary">شرکت: {companyName}</p>
      <p
        className="mt-2 rounded-lg border border-primary/20 bg-background/60 px-3 py-2 text-sm text-text-primary"
        role="status"
      >
        تمام تغییرات این صفحه فقط روی پیش‌نویس Snapshot اعمال می‌شوند؛ ساختار عملیاتی (Live) تا
        زمان عملیاتی‌سازی تغییر نمی‌کند.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        <span className={`font-semibold ${versionStatusClass(version.status)}`}>
          {orgStructureVersionStatusLabel[version.status] ?? version.status}
        </span>
        <span className="text-text-secondary">
          {departments.length} واحد · {positions.length} پست · {relations.length} رابطه ·{" "}
          {jobs.length} شغل · {derivedLinkCount} پیوند مشتق‌شده
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => validationQuery.refetch()}>
          اعتبارسنجی پیش‌نویس
        </Button>
        <Button type="button" variant="secondary" onClick={onOpenWorkflow}>
          گردش کار و انتشار
        </Button>
      </div>
      <div className="mt-4">
        <VersionDraftMetaLifecycleSection
          companyId={companyId}
          version={version}
          canManage={canManageDraft}
          compact
          onDeleted={onBack}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {validationQuery.isFetching ? (
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <LoaderCircle className="size-4 animate-spin" />
          در حال اعتبارسنجی…
        </div>
      ) : null}
      {validationQuery.data ? <ValidationSummary data={validationQuery.data} /> : null}

      {contentQuery.isLoading ? (
        <div className="flex items-center gap-2 p-6 text-sm text-text-secondary">
          <LoaderCircle className="size-5 animate-spin" />
          بارگذاری محتوای نسخه…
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
          onVersionsStep={onBack}
          onDraftMutated={refreshAfterDraftMutation}
          banner={draftBanner}
        />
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
      <h3 className="font-bold text-text-primary">نتیجه اعتبارسنجی</h3>
      {data.hasDraftBlockingIssues ? (
        <p className="text-danger">مشکلات ساختاری در نسخه وجود دارد که باید قبل از تصویب رفع شود.</p>
      ) : (
        <p className="text-success">از نظر ساختاری مانع تصویب دیده نشد.</p>
      )}
      {data.activationReadiness.wouldBlockActivation ? (
        <p className="text-warning">
          با وضعیت فعلی، عملیاتی‌سازی (پس از انتشار) مسدود خواهد بود.
        </p>
      ) : (
        <p className="text-text-secondary">پیش‌بینی: عملیاتی‌سازی با پیش‌پرواز فعلی قابل انجام است.</p>
      )}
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