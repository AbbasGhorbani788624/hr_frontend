import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "../ui/Button";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

export type CompetencyCategoryNode = {
  id: string;
  companyId: string;
  parentId: string | null;
  name: string;
  description: string | null;
  parent: { id: string; name: string } | null;
  children: CompetencyCategoryNode[];
  competencyCount: number;
  childrenTruncated: boolean;
};

export type CategoryParentOption = {
  id: string;
  label: string;
};

type CompetencyCategoryTreeProps = {
  categories: CompetencyCategoryNode[];
  deletableIds: Set<string>;
  deletingId: string | null;
  onAddChild: (parentId: string) => void;
  onDelete: (category: CompetencyCategoryNode) => void;
  onEdit: (category: CompetencyCategoryNode) => void;
};

type CategoryNodeProps = Omit<CompetencyCategoryTreeProps, "categories"> & {
  category: CompetencyCategoryNode;
  level: number;
};

function CategoryNode({
  category,
  level,
  deletableIds,
  deletingId,
  onAddChild,
  onDelete,
  onEdit,
}: CategoryNodeProps) {
  const canDelete = deletableIds.has(category.id);

  return (
    <li className={level > 0 ? "mr-5 border-r border-border pr-4" : ""}>
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <FolderTree
                className="size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <h3 className="break-words text-sm font-bold text-text-primary">
                {category.name}
              </h3>
              <span className="rounded-full bg-primary-light px-2 py-0.5 text-xs text-primary">
                {toFarsiNumber(category.competencyCount)} شایستگی
              </span>
            </div>
            {category.description && (
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                {category.description}
              </p>
            )}
            {category.childrenTruncated && (
              <p className="mt-2 text-xs text-text-secondary">
                نمایش زیرشاخه‌ها به دلیل محدودیت عمق درخت متوقف شده است.
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-1">
            <Button
              type="button"
              onClick={() => onAddChild(category.id)}
              className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-primary hover:bg-primary-light"
              aria-label={`افزودن زیرمجموعه برای ${category.name}`}
            >
              <Plus className="size-4" aria-hidden="true" />
              زیرمجموعه
            </Button>
            <Button
              type="button"
              onClick={() => onEdit(category)}
              className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-text-secondary hover:bg-background"
              aria-label={`ویرایش ${category.name}`}
            >
              <Pencil className="size-4" aria-hidden="true" />
              ویرایش
            </Button>
            <Button
              type="button"
              disabled={!canDelete || deletingId === category.id}
              onClick={() => onDelete(category)}
              title={
                canDelete
                  ? "حذف دائمی دسته‌بندی"
                  : "این دسته‌بندی زیرشاخه یا شایستگی مرتبط دارد"
              }
              className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-danger hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={`حذف ${category.name}`}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {deletingId === category.id ? "در حال حذف..." : "حذف"}
            </Button>
          </div>
        </div>
      </div>
      {category.children.length > 0 && (
        <ul className="mt-3 space-y-3">
          {category.children.map((child) => (
            <CategoryNode
              key={child.id}
              category={child}
              level={level + 1}
              deletableIds={deletableIds}
              deletingId={deletingId}
              onAddChild={onAddChild}
              onDelete={onDelete}
              onEdit={onEdit}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function CompetencyCategoryTree({
  categories,
  ...actions
}: CompetencyCategoryTreeProps) {
  if (categories.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
        <FolderTree className="mx-auto size-9 text-text-secondary" aria-hidden="true" />
        <p className="mt-3 text-sm font-semibold text-text-primary">
          دسته‌بندی‌ای پیدا نشد
        </p>
        <p className="mt-1 text-sm text-text-secondary">
          برای شروع، یک دسته‌بندی اصلی ایجاد کنید.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-3" aria-label="درخت دسته‌بندی شایستگی">
      {categories.map((category) => (
        <CategoryNode
          key={category.id}
          category={category}
          level={0}
          {...actions}
        />
      ))}
    </ul>
  );
}
