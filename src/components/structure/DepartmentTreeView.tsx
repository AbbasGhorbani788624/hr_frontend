import { useMemo } from "react";

type DepartmentNode = {
  id: string;
  name: string;
  code: string | null;
  parentId: string | null;
};

function buildTree(items: DepartmentNode[]) {
  const byParent = new Map<string | null, DepartmentNode[]>();
  for (const item of items) {
    const key = item.parentId ?? null;
    const bucket = byParent.get(key) ?? [];
    bucket.push(item);
    byParent.set(key, bucket);
  }
  for (const bucket of byParent.values()) {
    bucket.sort((a, b) => a.name.localeCompare(b.name, "fa"));
  }
  return byParent;
}

function TreeBranch({
  parentId,
  byParent,
  depth,
}: {
  parentId: string | null;
  byParent: Map<string | null, DepartmentNode[]>;
  depth: number;
}) {
  const children = byParent.get(parentId) ?? [];
  if (children.length === 0) {
    return null;
  }

  return (
    <ul className={depth === 0 ? "space-y-1" : "mr-4 space-y-1 border-r border-border pr-3"}>
      {children.map((node) => (
        <li key={node.id}>
          <div className="flex flex-wrap items-baseline gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-background">
            <span className="font-medium text-text-primary">{node.name}</span>
          </div>
          <TreeBranch parentId={node.id} byParent={byParent} depth={depth + 1} />
        </li>
      ))}
    </ul>
  );
}

export function DepartmentTreeView({ departments }: { departments: DepartmentNode[] }) {
  const byParent = useMemo(() => buildTree(departments), [departments]);

  if (departments.length === 0) {
    return (
      <p className="text-sm text-text-secondary">
        واحدی ثبت نشده؛ اولین واحد را ایجاد کنید.
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <h3 className="mb-3 text-xs font-bold text-text-primary">نمای درختی واحدها</h3>
      <TreeBranch parentId={null} byParent={byParent} depth={0} />
    </div>
  );
}