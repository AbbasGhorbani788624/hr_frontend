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
  selectedId,
  onSelect,
}: {
  parentId: string | null;
  byParent: Map<string | null, DepartmentNode[]>;
  depth: number;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const children = byParent.get(parentId) ?? [];
  if (children.length === 0) {
    return null;
  }

  return (
    <ul className={depth === 0 ? "space-y-1" : "mr-4 space-y-1 border-r border-border pr-3"}>
      {children.map((node) => {
        const isSelected = selectedId === node.id;
        const interactive = Boolean(onSelect);
        return (
          <li key={node.id}>
            <div
              className={`flex flex-wrap items-baseline gap-2 rounded-lg px-2 py-1.5 text-sm ${
                interactive ? "cursor-pointer hover:bg-surface-hover" : ""
              } ${isSelected ? "bg-primary/10 ring-1 ring-primary/30" : ""}`}
              role={interactive ? "button" : undefined}
              tabIndex={interactive ? 0 : undefined}
              onClick={interactive ? () => onSelect!(node.id) : undefined}
              onKeyDown={
                interactive
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelect!(node.id);
                      }
                    }
                  : undefined
              }
            >
              <span className="font-medium text-text-primary">{node.name}</span>
              {node.code ? (
                <span className="text-xs text-text-secondary">({node.code})</span>
              ) : null}
            </div>
            <TreeBranch
              parentId={node.id}
              byParent={byParent}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          </li>
        );
      })}
    </ul>
  );
}

export function DepartmentTreeView({
  departments,
  selectedId,
  onSelect,
}: {
  departments: DepartmentNode[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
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
      <TreeBranch
        parentId={null}
        byParent={byParent}
        depth={0}
        selectedId={selectedId}
        onSelect={onSelect}
      />
    </div>
  );
}