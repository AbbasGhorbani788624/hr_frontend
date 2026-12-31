import { Button } from "../ui/Button";
import { useMemo, useState } from "react";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { useQuery } from "@tanstack/react-query";
import type { Edge } from "@xyflow/react";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { fetchEmployeeProfileOptions } from "../../lib/orgCatalogFetch";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { OrgPlacementFlowCanvas } from "../profile/org-placement/OrgPlacementFlowCanvas";
import type { OrgFlowNode } from "../profile/org-placement/orgPlacementFlowTypes";
import {
  buildCompanyStructureFlow,
  buildDepartmentTreeFlow,
  buildPositionTreeFlow,
} from "./buildCompanyStructureFlow";
import { fetchDraftContent } from "../../lib/orgStructureVersionDraftApi";
import { mapSnapshotToStructureFlowInput } from "../../lib/mapSnapshotToStructureFlow";

type Dept = {
  id: string;
  name: string;
  code: string | null;
  parent: { id: string; name: string } | null;
  organizationalLevel: { name: string } | null;
  managerPosition: { id: string; title: string } | null;
  resolvedManager: {
    managerEmployee: { firstName: string; lastName: string } | null;
    status: string;
    ambiguous: boolean;
  };
};

type OverviewPosition = {
  id: string;
  title: string;
  positionCode: string;
  department: { id: string; name: string } | null;
  occupants: { employeeId: string; name: string; workDepartmentName: string | null }[];
  occupantCount: number;
  childPositionCount: number;
};

type PositionRelation = {
  parentPositionId: string;
  childPositionId: string;
};

export function OrgStructureOverviewPanel({
  companyId,
  companyName,
  draftVersionId,
}: {
  companyId: string;
  companyName: string;
  draftVersionId?: string;
}) {
  const [tab, setTab] = useState<"map" | "units" | "positions">("map");
  const [asOfDate, setAsOfDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );

  const draftContentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    enabled: Boolean(companyId && draftVersionId),
    queryFn: () => fetchDraftContent(companyId, draftVersionId!),
  });

  const query = useQuery({
    queryKey: ["company", companyId, "org-structure-overview", asOfDate],
    enabled: Boolean(companyId) && !draftVersionId,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: {
            asOfDate: string;
            departments: Dept[];
            positions: OverviewPosition[];
            positionRelations: PositionRelation[];
            jobs: { id: string; title: string }[];
            positionJobLinks: {
              positionId: string;
              jobId: string;
              validFrom: string | null;
              validTo: string | null;
              employeeCount: number;
            }[];
            stats: Record<string, number>;
          };
        }>(`/companies/${encodeURIComponent(companyId)}/org-structure/overview`, {
          params: { asOfDate },
        })
      ).data.data,
  });

  const employeesQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-employees"],
    enabled: Boolean(companyId) && tab === "map" && !draftVersionId,
    queryFn: () => fetchEmployeeProfileOptions(companyId),
  });

  const snapshotOverview = useMemo(() => {
    if (!draftVersionId || !draftContentQuery.data) {
      return null;
    }
    return mapSnapshotToStructureFlowInput(draftContentQuery.data);
  }, [draftVersionId, draftContentQuery.data]);

  const flow = useMemo(() => {
    if (snapshotOverview) {
      return buildCompanyStructureFlow({
        companyName,
        departments: snapshotOverview.departments as Dept[],
        positions: snapshotOverview.positions as OverviewPosition[],
        positionRelations: snapshotOverview.positionRelations as PositionRelation[],
        jobs: snapshotOverview.jobs,
        positionJobLinks: snapshotOverview.positionJobLinks.map((link) => ({
          ...link,
          validFrom: null,
          validTo: null,
          employeeCount: 0,
        })),
        employees: snapshotOverview.employees,
      });
    }
    return buildCompanyStructureFlow({
      companyName,
      departments: query.data?.departments ?? [],
      positions: query.data?.positions ?? [],
      positionRelations: query.data?.positionRelations ?? [],
      jobs: query.data?.jobs ?? [],
      positionJobLinks: query.data?.positionJobLinks ?? [],
      employees: employeesQuery.data ?? [],
    });
  }, [companyName, employeesQuery.data, query.data, snapshotOverview]);

  const positionRelationsForTree = snapshotOverview
    ? (snapshotOverview.positionRelations as PositionRelation[])
    : (query.data?.positionRelations ?? []);

  const departmentFlow = useMemo(
    () => buildDepartmentTreeFlow(flow.nodes, flow.edges),
    [flow],
  );
  const positionFlow = useMemo(
    () => buildPositionTreeFlow(flow.nodes, positionRelationsForTree),
    [flow.nodes, positionRelationsForTree],
  );

  const isLoading = draftVersionId
    ? draftContentQuery.isLoading
    : query.isLoading;

  const isError = draftVersionId ? draftContentQuery.isError : query.isError;
  const queryError = draftVersionId ? draftContentQuery.error : query.error;

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" />
        در حال بارگذاری نمای ساختار…
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
        {getApiErrorMessage(queryError, "بارگذاری نمای ساختار سازمانی ناموفق بود.")}
      </p>
    );
  }

  const stats = draftVersionId
    ? snapshotOverview
      ? {
          departmentCount: snapshotOverview.departments.length,
          positionCount: snapshotOverview.positions.length,
          vacantPositions: snapshotOverview.positions.filter(
            (row) => row.occupantCount === 0,
          ).length,
          departmentsWithoutManagerPosition: 0,
          departmentsWithVacantManagerSeat: 0,
          positionsWithoutJobLink: 0,
        }
      : undefined
    : query.data?.stats;

  const overviewAsOfDate = draftVersionId
    ? (snapshotOverview?.asOfDate ?? asOfDate)
    : asOfDate;

  return (
    <div className="space-y-4">
      <label className="flex flex-wrap items-center gap-3 text-sm font-medium text-text-primary">
        تاریخ مرجع نمای ساختار
        <PersianDatePicker
          value={overviewAsOfDate}
          onChange={draftVersionId ? () => {} : setAsOfDate}
          disabled={Boolean(draftVersionId)}
          className="h-10 w-44 rounded-xl border border-border bg-input px-3 text-sm disabled:opacity-70"
        />
        {draftVersionId ? (
          <span className="text-xs text-text-secondary">(تاریخ ثبت Snapshot)</span>
        ) : null}
      </label>
      {stats ? (
        <div className="grid gap-2 text-xs sm:grid-cols-3">
          <Stat label="واحد فعال" value={stats.departmentCount} />
          <Stat label="پست فعال" value={stats.positionCount} />
          <Stat label="پست بدون اشغال" value={stats.vacantPositions} />
          <Stat label="واحد بدون پست مدیر" value={stats.departmentsWithoutManagerPosition} />
          <Stat label="صندلی مدیر خالی" value={stats.departmentsWithVacantManagerSeat} />
          <Stat
            label="پست اشغال‌شده بدون شغل منتسب"
            value={stats.positionsWithoutJobLink}
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="نمای ساختار سازمانی">
        <Button
          type="button"
          role="tab"
          aria-selected={tab === "map"}
          onClick={() => setTab("map")}
          className={`rounded-xl px-4 py-2 text-sm ${tab === "map" ? "bg-primary text-on-status" : "border border-border bg-surface hover:bg-surface-hover"}`}
        >
          نقشه کامل سازمان
        </Button>
        <Button
          type="button"
          role="tab"
          aria-selected={tab === "units"}
          onClick={() => setTab("units")}
          className={`rounded-xl px-4 py-2 text-sm ${tab === "units" ? "bg-primary text-on-status" : "border border-border bg-surface hover:bg-surface-hover"}`}
        >
          درخت واحدها
        </Button>
        <Button
          type="button"
          role="tab"
          aria-selected={tab === "positions"}
          onClick={() => setTab("positions")}
          className={`rounded-xl px-4 py-2 text-sm ${tab === "positions" ? "bg-primary text-on-status" : "border border-border bg-surface hover:bg-surface-hover"}`}
        >
          درخت پست‌ها
        </Button>
      </div>

      {tab === "map" ? (
        !draftVersionId && employeesQuery.isLoading ? (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface p-8 text-sm text-text-secondary">
            <LoaderCircle className="size-5 animate-spin" />
            در حال بارگذاری کارکنان شرکت و ارتباط‌های سازمانی…
          </div>
        ) : !draftVersionId && employeesQuery.isError ? (
          <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
            {getApiErrorMessage(employeesQuery.error, "بارگذاری کارکنان شرکت ناموفق بود.")}
          </p>
        ) : (
          <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-text-primary">نقشه کامل سازمان</h3>
                <p className="mt-1 text-xs text-text-secondary">
                  واحدها، سلسله‌مراتب پست‌ها، ارتباط پست–شغل از انتساب کارمندان و همه
                  کارکنان شرکت.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] text-text-secondary">
                <span className="rounded-lg border border-border px-2 py-1">خط پیوسته: ساختار</span>
                <span className="rounded-lg border border-border px-2 py-1">خط‌چین: انتساب کارمند</span>
              </div>
            </div>
            <OrgPlacementFlowCanvas
              nodes={flow.nodes}
              edges={flow.edges}
              adminEmployeeLinks
              emptyMessage="داده‌ای برای نمایش ساختار سازمانی وجود ندارد."
            />
          </section>
        )
      ) : tab === "positions" ? (
        <HierarchyMapPanel
          title="درخت پست‌ها"
          description="رابطهٔ گزارش‌دهی پست‌ها را به‌صورت نقشهٔ سلسله‌مراتبی ببینید. انتخاب هر گره، جزئیات پست و متصدیان آن را نشان می‌دهد."
          nodes={positionFlow.nodes}
          edges={positionFlow.edges}
          emptyMessage="پستی برای نمایش در درخت وجود ندارد."
        />
      ) : (
        <HierarchyMapPanel
          title="درخت واحدها"
          description="واحدهای ریشه و زیرواحدها در یک نقشهٔ قابل پیمایش نمایش داده می‌شوند."
          nodes={departmentFlow.nodes}
          edges={departmentFlow.edges}
          emptyMessage="واحدی برای نمایش در درخت وجود ندارد."
        />
      )}
    </div>
  );
}

function HierarchyMapPanel({
  title,
  description,
  nodes,
  edges,
  emptyMessage,
}: {
  title: string;
  description: string;
  nodes: OrgFlowNode[];
  edges: Edge[];
  emptyMessage: string;
}) {
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <div>
        <h3 className="text-sm font-bold text-text-primary">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          {description}
        </p>
        <p className="mt-1 text-[11px] text-text-secondary">
          برای حرکت در نقشه بکشید؛ از کنترل‌های بزرگ‌نمایی برای دیدن شاخه‌ها استفاده کنید.
        </p>
      </div>
      <OrgPlacementFlowCanvas
        nodes={nodes}
        edges={edges}
        emptyMessage={emptyMessage}
      />
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2">
      <span className="text-text-secondary">{label}</span>
      <span className="mr-2 font-bold text-text-primary">{toFarsiNumber(String(value))}</span>
    </div>
  );
}
