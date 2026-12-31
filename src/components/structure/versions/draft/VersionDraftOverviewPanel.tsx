import { useMemo, useState } from "react";
import type { Edge } from "@xyflow/react";
import { LoaderCircle } from "lucide-react";
import type { OrgStructureVersionContent } from "../../../../lib/orgStructureVersionTypes";
import { mapSnapshotToStructureFlowInput } from "../../../../lib/mapSnapshotToStructureFlow";
import {
  buildCompanyStructureFlow,
  buildDepartmentTreeFlow,
  buildPositionTreeFlow,
} from "../../buildCompanyStructureFlow";
import { OrgPlacementFlowCanvas } from "../../../profile/org-placement/OrgPlacementFlowCanvas";
import { DepartmentTreeView } from "../../DepartmentTreeView";
import { toFarsiNumber } from "../../../../utils/TofarsiNumber";
import { formatPersianDate } from "../../../../utils/persianDate";

export function VersionDraftOverviewPanel({
  companyName,
  content,
}: {
  companyName: string;
  content: OrgStructureVersionContent;
}) {
  const [tab, setTab] = useState<"map" | "units" | "positions">("map");

  const mapped = useMemo(() => mapSnapshotToStructureFlowInput(content), [content]);

  const flow = useMemo(
    () =>
      buildCompanyStructureFlow({
        companyName,
        departments: mapped.departments,
        positions: mapped.positions,
        positionRelations: mapped.positionRelations,
        jobs: mapped.jobs,
        positionJobLinks: mapped.positionJobLinks,
        employees: mapped.employees,
      }),
    [companyName, mapped],
  );

  const departmentFlow = useMemo(
    () => buildDepartmentTreeFlow(flow.nodes, flow.edges),
    [flow],
  );

  const positionFlow = useMemo(
    () => buildPositionTreeFlow(flow.nodes, mapped.positionRelations),
    [flow.nodes, mapped.positionRelations],
  );

  const unitTree = useMemo(
    () =>
      content.departments.map((d) => ({
        id: d.entityId,
        name: d.name,
        code: d.code,
        parentId: d.parentEntityId,
      })),
    [content.departments],
  );

  const stats = useMemo(() => {
    const emptyPositions = mapped.positions.filter((p) => p.occupantCount === 0).length;
    const assignedEmployees = mapped.employees.length;
    return {
      departments: content.departments.length,
      positions: content.positions.length,
      jobs: content.jobs.length,
      emptyPositions,
      assignedEmployees,
    };
  }, [content, mapped]);

  const tabClass = (id: typeof tab) =>
    `rounded-xl px-3 py-1.5 text-xs font-semibold ${
      tab === id ? "bg-primary text-white" : "bg-surface text-text-secondary border border-border"
    }`;

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4">
      <header>
        <h3 className="font-bold text-text-primary">نمای یکپارچه Snapshot</h3>
        <p className="mt-1 text-xs text-text-secondary">
          تاریخ ثبت Snapshot: {formatPersianDate(content.captureAsOfDate)} — داده از پیش‌نویس، نه
          Live لحظه‌ای.
        </p>
        <ul className="mt-2 flex flex-wrap gap-3 text-xs text-text-secondary">
          <li>{toFarsiNumber(String(stats.departments))} واحد</li>
          <li>{toFarsiNumber(String(stats.positions))} پست</li>
          <li>{toFarsiNumber(String(stats.jobs))} شغل</li>
          <li>{toFarsiNumber(String(stats.assignedEmployees))} کارمند در انتساب</li>
          <li>{toFarsiNumber(String(stats.emptyPositions))} پست خالی (PRIMARY فعال)</li>
        </ul>
      </header>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={tabClass("map")} onClick={() => setTab("map")}>
          نقشه کامل
        </button>
        <button type="button" className={tabClass("units")} onClick={() => setTab("units")}>
          درخت واحدها
        </button>
        <button type="button" className={tabClass("positions")} onClick={() => setTab("positions")}>
          سلسله پست‌ها
        </button>
      </div>

      {tab === "units" ? (
        <div className="space-y-3 rounded-2xl border border-border bg-background p-3">
          <p className="text-xs leading-5 text-text-secondary">
            درخت گرافیکی واحدها — همان نمای نقشهٔ سلسله‌مراتبی ساختار شرکت.
          </p>
          {departmentFlow.nodes.length === 0 ? (
            <p className="p-4 text-sm text-text-secondary">واحدی برای نمایش در درخت وجود ندارد.</p>
          ) : (
            <OrgPlacementFlowCanvas
              nodes={departmentFlow.nodes}
              edges={departmentFlow.edges as Edge[]}
              minHeight={420}
            />
          )}
        </div>
      ) : null}

      {tab === "map" ? (
        <div className="rounded-2xl border border-border bg-background p-2">
          {flow.nodes.length <= 1 ? (
            <p className="p-6 text-sm text-text-secondary">داده کافی برای نقشه نیست.</p>
          ) : (
            <OrgPlacementFlowCanvas nodes={flow.nodes} edges={flow.edges} minHeight={420} />
          )}
        </div>
      ) : null}

      {tab === "positions" ? (
        <div className="rounded-2xl border border-border bg-background p-2">
          {positionFlow.nodes.length === 0 ? (
            <p className="p-6 text-sm text-text-secondary">رابطه مدیریتی پست تعریف نشده.</p>
          ) : (
            <OrgPlacementFlowCanvas
              nodes={positionFlow.nodes}
              edges={positionFlow.edges as Edge[]}
              minHeight={360}
            />
          )}
        </div>
      ) : null}

      {tab === "map" && departmentFlow.nodes.length > 1 ? (
        <details className="rounded-xl border border-border p-3 text-xs">
          <summary className="cursor-pointer font-semibold text-text-primary">
            درخت واحدها (خلاصه)
          </summary>
          <div className="mt-2">
            <DepartmentTreeView departments={unitTree} />
          </div>
        </details>
      ) : null}
    </section>
  );
}

export function VersionDraftOverviewLoading() {
  return (
    <div className="flex items-center gap-2 p-6 text-sm text-text-secondary">
      <LoaderCircle className="size-5 animate-spin" />
      آماده‌سازی نمای Snapshot…
    </div>
  );
}