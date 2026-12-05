import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LoaderCircle, Search } from "lucide-react";
import { api } from "../../lib/api";
import {
  departmentManagerStatusLabel,
  formatManagerPerson,
} from "../organization/orgStructureLabels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { PositionHierarchyPanel } from "./PositionHierarchyPanel";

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

export function OrgStructureOverviewPanel({ companyId }: { companyId: string }) {
  const [tab, setTab] = useState<"units" | "positions">("units");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const query = useQuery({
    queryKey: ["company", companyId, "org-structure-overview"],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { departments: Dept[]; stats: Record<string, number> };
        }>(`/companies/${encodeURIComponent(companyId)}/org-structure/overview`)
      ).data.data,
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

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 p-8 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" />
        در حال بارگذاری نمای ساختار…
      </div>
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

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("units")}
          className={`rounded-xl px-4 py-2 text-sm ${tab === "units" ? "bg-primary text-white" : "border border-border"}`}
        >
          درخت واحدها
        </button>
        <button
          type="button"
          onClick={() => setTab("positions")}
          className={`rounded-xl px-4 py-2 text-sm ${tab === "positions" ? "bg-primary text-white" : "border border-border"}`}
        >
          درخت پست‌ها
        </button>
      </div>

      {tab === "positions" ? (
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
          <ul className="space-y-1">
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
      <div className="flex flex-wrap items-start gap-2 rounded-lg border border-border/40 px-2 py-1.5">
        {children.length > 0 ? (
          <button type="button" onClick={() => onToggle(dept.id)}>
            <ChevronDown className={`size-4 ${open ? "rotate-180" : "-rotate-90"}`} />
          </button>
        ) : (
          <span className="w-4" />
        )}
        <div className="min-w-0 flex-1 text-sm">
          <span className="font-medium text-text-primary">{dept.name}</span>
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
        <ul className="mr-5 border-r border-border pr-2">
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
