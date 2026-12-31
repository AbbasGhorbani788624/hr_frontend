import { GitBranch } from "lucide-react";
import type { EvaluationDepartment } from "../../evaluation/api";
import { departmentManagerLabel } from "../../evaluation/departmentManagerUtils";
import { ORG_SCOPE_SCROLL_CLASS } from "../../evaluation/orgDepartmentTree";

type EvaluationOrgHierarchyPanelProps = {
  departments: EvaluationDepartment[];
  highlightedDepartmentIds: string[];
};

export function EvaluationOrgHierarchyPanel({
  departments,
  highlightedDepartmentIds,
}: EvaluationOrgHierarchyPanelProps) {
  const roots = buildTree(departments);
  const highlightSet = new Set(highlightedDepartmentIds);

  return (
    <aside
      className="rounded-2xl border border-border bg-gradient-to-b from-background to-surface p-4 lg:sticky lg:top-4 lg:self-start"
      aria-label="نمای سلسله‌مراتب واحدها"
    >
      <div className="flex items-center gap-2 text-primary">
        <GitBranch className="size-4" aria-hidden="true" />
        <h3 className="text-sm font-bold text-text-primary">نقشهٔ سازمان</h3>
      </div>
      <p className="mt-1 text-xs leading-5 text-text-secondary">
        فقط برای فهم سلسله‌مراتب است؛{" "}
        <strong className="font-semibold text-text-primary">
          انتخاب دامنه
        </strong>{" "}
        در بخش «دامنه در سازمان» انجام می‌شود. خط عمودی = زیرمجموعه.
      </p>
      {roots.length === 0 ? (
        <p className="mt-3 text-xs text-text-secondary">واحدی ثبت نشده است.</p>
      ) : (
        <ul className={`mt-3 space-y-1 ${ORG_SCOPE_SCROLL_CLASS}`}>
          {roots.map((node) => (
            <HierarchyNode
              key={node.id}
              node={node}
              departments={departments}
              highlightSet={highlightSet}
              depth={0}
            />
          ))}
        </ul>
      )}
    </aside>
  );
}

type DeptNode = EvaluationDepartment & { children: DeptNode[] };

function HierarchyNode({
  node,
  departments,
  highlightSet,
  depth,
}: {
  node: DeptNode;
  departments: EvaluationDepartment[];
  highlightSet: Set<string>;
  depth: number;
}) {
  const active = highlightSet.has(node.id);
  return (
    <li>
      <div
        className={`rounded-lg border px-3 py-2 text-xs ${
          active
            ? "border-primary bg-surface-selected font-semibold text-text-primary"
            : "border-transparent bg-surface/80 text-text-secondary"
        }`}
        style={{ marginInlineStart: depth * 14 }}
      >
        <span className="block">{node.name}</span>
        <span className="mt-0.5 block text-[10px] font-normal opacity-90">
          {departmentManagerLabel(node, departments)}
        </span>
      </div>
      {node.children.length > 0 ? (
        <ul className="mt-1 space-y-1 border-s-2 border-primary/15 ps-1">
          {node.children.map((child) => (
            <HierarchyNode
              key={child.id}
              node={child}
              departments={departments}
              highlightSet={highlightSet}
              depth={depth + 1}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function buildTree(departments: EvaluationDepartment[]): DeptNode[] {
  const nodes = new Map<string, DeptNode>();
  departments.forEach((d) => nodes.set(d.id, { ...d, children: [] }));
  const roots: DeptNode[] = [];
  nodes.forEach((node) => {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  });
  return roots;
}