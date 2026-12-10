import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LoaderCircle, Search } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { fetchEmployeeProfileOptions } from "../../lib/orgCatalogFetch";
import {
  departmentManagerStatusLabel,
  formatManagerPerson,
} from "../organization/orgStructureLabels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { PositionHierarchyPanel } from "./PositionHierarchyPanel";
import { OrgPlacementFlowCanvas } from "../profile/org-placement/OrgPlacementFlowCanvas";
import { buildCompanyStructureFlow } from "./buildCompanyStructureFlow";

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
}: {
  companyId: string;
  companyName: string;
}) {
  const [tab, setTab] = useState<"map" | "units" | "positions">("map");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const query = useQuery({
    queryKey: ["company", companyId, "org-structure-overview"],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: {
            departments: Dept[];
            positions: OverviewPosition[];
            positionRelations: PositionRelation[];
            jobs: { id: string; title: string }[];
            positionJobLinks: { positionId: string; jobId: string }[];
            stats: Record<string, number>;
          };
        }>(`/companies/${encodeURIComponent(companyId)}/org-structure/overview`)
      ).data.data,
  });

  const employeesQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-employees"],
    enabled: Boolean(companyId) && tab === "map",
    queryFn: () => fetchEmployeeProfileOptions(companyId),
  });

  const tree = useMemo(() => {
    const departments = query.data?.departments ?? [];
    const q = search.trim().toLowerCase();
    const filtered = q
      ? departments.filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            (d.code ?? "").toLowerCase().includes(q),
        )
      : departments;
    const byId = new Map(filtered.map((d) => [d.id, d]));
    const children = new Map<string, Dept[]>();
    for (const d of filtered) {
      const parentId =
        d.parent?.id && byId.has(d.parent.id) ? d.parent.id : null;
      if (!parentId) continue;
      const bucket = children.get(parentId) ?? [];
      bucket.push(d);
      children.set(parentId, bucket);
    }
    const rootList = filtered.filter((d) => {
      return !d.parent?.id || !byId.has(d.parent.id);
    });
    return { rootList, children };
  }, [query.data, search]);

  const flow = useMemo(
    () =>
      buildCompanyStructureFlow({
        companyName,
        departments: query.data?.departments ?? [],
        positions: query.data?.positions ?? [],
        positionRelations: query.data?.positionRelations ?? [],
        jobs: query.data?.jobs ?? [],
        positionJobLinks: query.data?.positionJobLinks ?? [],
        employees: employeesQuery.data ?? [],
      }),
    [companyName, employeesQuery.data, query.data],
  );

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" />
        در حال بارگذاری نمای ساختار…
      </div>
    );
  }

  if (query.isError) {
    return (
      <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
        {getApiErrorMessage(query.error, "بارگذاری نمای ساختار سازمانی ناموفق بود.")}
      </p>
    );
  }

  const stats = query.data?.stats;

  return (
    <div className="space-y-4">
      {stats ? (
        <div className="grid gap-2 text-xs sm:grid-cols-3">
          <Stat label="واحد فعال" value={stats.departmentCount} />
          <Stat label="پست فعال" value={stats.positionCount} />
          <Stat label="پست بدون اشغال" value={stats.vacantPositions} />
          <Stat label="واحد بدون پست مدیر" value={stats.departmentsWithoutManagerPosition} />
          <Stat label="صندلی مدیر خالی" value={stats.departmentsWithVacantManagerSeat} />
          <Stat label="پست بدون لینک شغل" value={stats.positionsWithoutJobLink} />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="نمای ساختار سازمانی">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "map"}
          onClick={() => setTab("map")}
          className={`rounded-xl px-4 py-2 text-sm ${tab === "map" ? "bg-primary text-white" : "border border-border"}`}
        >
          نقشه کامل سازمان
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "units"}
          onClick={() => setTab("units")}
          className={`rounded-xl px-4 py-2 text-sm ${tab === "units" ? "bg-primary text-white" : "border border-border"}`}
        >
          درخت واحدها
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "positions"}
          onClick={() => setTab("positions")}
          className={`rounded-xl px-4 py-2 text-sm ${tab === "positions" ? "bg-primary text-white" : "border border-border"}`}
        >
          درخت پست‌ها
        </button>
      </div>

      {tab === "map" ? (
        employeesQuery.isLoading ? (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface p-8 text-sm text-text-secondary">
            <LoaderCircle className="size-5 animate-spin" />
            در حال بارگذاری کارکنان شرکت و ارتباط‌های سازمانی…
          </div>
        ) : employeesQuery.isError ? (
          <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
            {getApiErrorMessage(employeesQuery.error, "بارگذاری کارکنان شرکت ناموفق بود.")}
          </p>
        ) : (
          <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-text-primary">نقشه کامل سازمان</h3>
                <p className="mt-1 text-xs text-text-secondary">
                  واحدها، سلسله‌مراتب پست‌ها، ارتباط شغل و پست و همه کارکنان شرکت.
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
        <PositionHierarchyPanel companyId={companyId} />
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
          <label className="flex items-center gap-2 rounded-xl border border-border bg-background px-3">
            <Search className="size-4 text-text-secondary" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی واحد…"
              className="h-10 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <ul className="max-h-96 space-y-1 overflow-y-auto overscroll-contain">
            {tree.rootList.map((dept) => (
              <DeptNode
                key={dept.id}
                dept={dept}
                depth={0}
                childrenByParent={tree.children}
                expanded={expanded}
                onToggle={(id) =>
                  setExpanded((prev) => {
                    const next = new Set(prev);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  })
                }
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function DeptNode({
  dept,
  depth,
  childrenByParent,
  expanded,
  onToggle,
}: {
  dept: Dept;
  depth: number;
  childrenByParent: Map<string, Dept[]>;
  expanded: Set<string>;
  onToggle: (id: string) => void;
}) {
  const children = childrenByParent.get(dept.id) ?? [];
  const open = expanded.has(dept.id);
  const managerName = formatManagerPerson(dept.resolvedManager?.managerEmployee);
  const managerLabel = managerName
    ? managerName
    : departmentManagerStatusLabel[dept.resolvedManager?.status ?? ""] ??
      "—";

  return (
    <li>
      <div
        className={`flex flex-wrap items-start gap-2 rounded-xl border px-3 py-2.5 shadow-sm ${
          depth === 0
            ? "border-primary/30 bg-primary-light/20"
            : "border-border bg-background/70"
        }`}
      >
        {children.length > 0 ? (
          <button
            type="button"
            aria-label={open ? `بستن زیرواحدهای ${dept.name}` : `باز کردن زیرواحدهای ${dept.name}`}
            onClick={() => onToggle(dept.id)}
            className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary hover:text-primary"
          >
            <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : "-rotate-90"}`} />
          </button>
        ) : (
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
            {toFarsiNumber(String(depth + 1))}
          </span>
        )}
        <div className="min-w-0 flex-1 text-sm">
          <span className="font-bold text-text-primary">{dept.name}</span>
          {children.length > 0 ? (
            <span className="mr-2 rounded-full bg-background px-2 py-0.5 text-[10px] text-text-secondary">
              {toFarsiNumber(String(children.length))} زیرواحد
            </span>
          ) : null}
          {dept.organizationalLevel?.name ? (
            <span className="mr-2 text-xs text-text-secondary">
              · رده: {dept.organizationalLevel.name}
            </span>
          ) : (
            <span className="mr-2 text-xs text-warning">· بدون رده سازمانی</span>
          )}
          <div className="mt-0.5 text-[11px] text-text-secondary">
            پست مدیر: {dept.managerPosition?.title ?? "تعیین نشده"} — مدیر فعلی:{" "}
            <span className={managerName ? "text-text-primary" : "text-warning"}>
              {managerLabel}
            </span>
          </div>
        </div>
      </div>
      {open && children.length > 0 ? (
        <ul className="mr-5 mt-2 space-y-2 border-r-2 border-primary/20 pr-3">
          {children.map((c) => (
            <DeptNode
              key={c.id}
              dept={c}
              depth={depth + 1}
              childrenByParent={childrenByParent}
              expanded={expanded}
              onToggle={onToggle}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-background/50 px-3 py-2">
      <span className="text-text-secondary">{label}</span>
      <span className="mr-2 font-bold text-text-primary">{toFarsiNumber(String(value))}</span>
    </div>
  );
}
