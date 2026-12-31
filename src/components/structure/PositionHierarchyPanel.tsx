import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { api } from "../../lib/api";
import { Button } from "../ui/Button";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type OverviewPosition = {
  id: string;
  title: string;
  positionCode: string;
  department: { name: string } | null;
  occupants: { employeeId: string; name: string; workDepartmentName: string | null }[];
  occupantCount: number;
  childPositionCount: number;
};

type Relation = {
  parentPositionId: string;
  childPositionId: string;
};

export function PositionHierarchyPanel({ companyId }: { companyId: string }) {
  const query = useQuery({
    queryKey: ["company", companyId, "org-structure-overview"],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: {
            positions: OverviewPosition[];
            positionRelations: Relation[];
          };
        }>(`/companies/${encodeURIComponent(companyId)}/org-structure/overview`)
      ).data.data,
  });

  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [detailId, setDetailId] = useState<string | null>(null);

  const { roots, childrenByParent, byId } = useMemo(() => {
    const positions = query.data?.positions ?? [];
    const relations = query.data?.positionRelations ?? [];
    const childSet = new Set(relations.map((r) => r.childPositionId));
    const map = new Map(positions.map((p) => [p.id, p]));
    const children = new Map<string, OverviewPosition[]>();
    for (const rel of relations) {
      const child = map.get(rel.childPositionId);
      if (!child) continue;
      const bucket = children.get(rel.parentPositionId) ?? [];
      bucket.push(child);
      children.set(rel.parentPositionId, bucket);
    }
    for (const [, list] of children) {
      list.sort((a, b) => a.title.localeCompare(b.title, "fa"));
    }
    const rootList = positions.filter((p) => !childSet.has(p.id));
    rootList.sort((a, b) => a.title.localeCompare(b.title, "fa"));
    return { roots: rootList, childrenByParent: children, byId: map };
  }, [query.data]);

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" />
        در حال بارگذاری سلسله‌مراتب پست‌ها…
      </div>
    );
  }

  if (query.isError) {
    return <p className="text-sm text-danger">بارگذاری درخت پست‌ها ناموفق بود.</p>;
  }

  const detail = detailId ? byId.get(detailId) : null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-text-primary">سلسله‌مراتب پست‌ها</h3>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          گزارش‌دهی بین <strong>پست‌ها</strong> است (مثلاً مدیرعامل به‌عنوان ریشه، سپس
          مدیر واحد و کارشناس). نام اشخاص از <strong>انتساب فعال کارمند</strong> روی هر
          پست می‌آید — نقش ادمین سیستم جای پست یا بالادست را پر نمی‌کند.
        </p>
      </div>
      {roots.length === 0 ? (
        <p className="text-sm text-text-secondary">پستی ثبت نشده یا همه در چرخه رابطه هستند.</p>
      ) : (
        <ul className="max-h-96 space-y-2 overflow-y-auto overscroll-contain">
          {roots.map((root) => (
            <TreeNode
              key={root.id}
              node={root}
              depth={0}
              childrenByParent={childrenByParent}
              expanded={expanded}
              onToggle={toggle}
              onDetail={setDetailId}
            />
          ))}
        </ul>
      )}
      {detail ? (
        <div className="rounded-xl border border-primary/20 bg-primary-light/10 p-3 text-sm">
          <p className="font-bold text-text-primary">{detail.title}</p>
          <p className="mt-1 text-text-secondary">
            واحد ساختاری:{" "}
            {detail.department?.name ?? "بدون واحد ساختاری"}
          </p>
          <p className="mt-1">
            اشغال‌کنندگان فعال:{" "}
            {detail.occupantCount === 0
              ? "پست خالی"
              : detail.occupants.map((o) => o.name).join("، ")}
          </p>
          <Button
            type="button"
            onClick={() => setDetailId(null)}
            className="mt-2 h-8 rounded-lg border border-border px-2 text-[11px]"
          >
            بستن جزئیات
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function TreeNode({
  node,
  depth,
  childrenByParent,
  expanded,
  onToggle,
  onDetail,
}: {
  node: OverviewPosition;
  depth: number;
  childrenByParent: Map<string, OverviewPosition[]>;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onDetail: (id: string) => void;
}) {
  const children = childrenByParent.get(node.id) ?? [];
  const isOpen = expanded.has(node.id);
  return (
    <li>
      <div
        className={`flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5 shadow-sm ${
          depth === 0
            ? "border-primary/30 bg-surface-selected"
            : "border-border bg-background/70"
        }`}
      >
        {children.length > 0 ? (
          <Button
            type="button"
            aria-label={isOpen ? "بستن" : "باز کردن"}
            onClick={() => onToggle(node.id)}
            className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary hover:text-primary"
          >
            <ChevronDown
              className={`size-4 transition-transform ${isOpen ? "rotate-180" : "-rotate-90"}`}
            />
          </Button>
        ) : (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
            {toFarsiNumber(String(depth + 1))}
          </span>
        )}
        <Button
          type="button"
          onClick={() => onDetail(node.id)}
          className={`text-right text-sm text-text-primary hover:text-primary ${depth === 0 ? "font-bold" : "font-medium"}`}
        >
          {node.title}
        </Button>
        {depth === 0 ? (
          <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
            ریشه
          </span>
        ) : null}
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
            node.occupantCount === 0
              ? "bg-warning/10 text-warning"
              : "bg-success/10 text-success"
          }`}
        >
          {node.occupantCount === 0
            ? "خالی"
            : `${toFarsiNumber(String(node.occupantCount))} متصدی`}
        </span>
        {node.department?.name ? (
          <span className="text-[10px] text-text-secondary">· {node.department.name}</span>
        ) : null}
      </div>
      {isOpen && children.length > 0 ? (
        <ul className="mr-6 mt-2 space-y-2 border-r-2 border-primary/20 pr-3">
          {children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              childrenByParent={childrenByParent}
              expanded={expanded}
              onToggle={onToggle}
              onDetail={onDetail}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
