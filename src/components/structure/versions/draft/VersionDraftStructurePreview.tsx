import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { getApiErrorMessage } from "../../../../lib/api";
import { fetchDraftContent } from "../../../../lib/orgStructureVersionDraftApi";
import { mapVersionContentToFlowInput } from "../../../../lib/mapVersionContentToFlow";
import { buildCompanyStructureFlow } from "../../buildCompanyStructureFlow";
import { OrgPlacementFlowCanvas } from "../../../profile/org-placement/OrgPlacementFlowCanvas";
import { DepartmentTreeView } from "../../DepartmentTreeView";

export function VersionDraftStructurePreview({
  companyId,
  versionId,
  companyName,
  enabled = true,
}: {
  companyId: string;
  versionId: string;
  companyName: string;
  enabled?: boolean;
}) {
  const contentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", versionId],
    queryFn: () => fetchDraftContent(companyId, versionId),
    enabled,
  });

  const flow = useMemo(() => {
    if (!contentQuery.data) {
      return null;
    }
    const input = mapVersionContentToFlowInput(contentQuery.data);
    return buildCompanyStructureFlow({
      companyName,
      departments: input.departments,
      positions: input.positions,
      positionRelations: input.positionRelations,
      jobs: input.jobs,
      positionJobLinks: input.positionJobLinks,
      employees: [],
    });
  }, [contentQuery.data, companyName]);

  const unitTree = useMemo(
    () =>
      (contentQuery.data?.departments ?? []).map((d) => ({
        id: d.entityId,
        name: d.name,
        code: d.code,
        parentId: d.parentEntityId,
      })),
    [contentQuery.data?.departments],
  );

  if (!enabled) {
    return null;
  }

  if (contentQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" />
        در حال بارگذاری پیش‌نمایش…
      </div>
    );
  }

  if (contentQuery.isError) {
    return (
      <p className="text-sm text-danger">
        {getApiErrorMessage(contentQuery.error, "بارگذاری پیش‌نمایش ناموفق بود.")}
      </p>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4">
      <header>
        <h3 className="font-bold text-text-primary">پیش‌نمایش ساختار (فقط‌خواندنی)</h3>
        <p className="mt-1 text-xs text-text-secondary">
          نمایش Snapshot همین پیش‌نویس — بدون اشخاص و بدون ویرایش روی نقشه.
        </p>
      </header>
      <DepartmentTreeView departments={unitTree} />
      {flow ? (
        <div className="rounded-2xl border border-border bg-background p-2">
          <OrgPlacementFlowCanvas nodes={flow.nodes} edges={flow.edges} minHeight={380} />
        </div>
      ) : (
        <p className="text-sm text-text-secondary">داده‌ای برای نقشه موجود نیست.</p>
      )}
    </section>
  );
}
