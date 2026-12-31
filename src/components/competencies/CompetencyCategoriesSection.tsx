import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import {
  DebouncedSearchField,
  useDebouncedSearch,
} from "../../hooks/useDebouncedSearch";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { CompetencyCategoryForm } from "./CompetencyCategoryForm";
import {
  CompetencyCategoryTree,
  type CategoryParentOption,
  type CompetencyCategoryNode,
} from "./CompetencyCategoryTree";
import type {
  CompetencyCategoryFormValues,
  CompetencyCategoryPayload,
} from "./competencyCategorySchema";

type CategoryTreeResponse = {
  success: true;
  message: string;
  data: {
    items: CompetencyCategoryNode[];
    maxDepth: number;
  };
};

type ActiveCategoryForm =
  | { mode: "create"; parentId: string | null }
  | { mode: "edit"; category: CompetencyCategoryNode };

const endpoint = "/company/competency-categories";

function flattenCategories(
  categories: CompetencyCategoryNode[],
  parentPath = "",
): CategoryParentOption[] {
  return categories.flatMap((category) => {
    const label = parentPath
      ? `${parentPath} / ${category.name}`
      : category.name;
    return [
      { id: category.id, label },
      ...flattenCategories(category.children, label),
    ];
  });
}

function filterCategoryTree(
  categories: CompetencyCategoryNode[],
  searchTerm: string,
): CompetencyCategoryNode[] {
  if (!searchTerm) {
    return categories;
  }

  const query = searchTerm.toLocaleLowerCase();
  return categories.flatMap((category) => {
    const matches =
      category.name.toLocaleLowerCase().includes(query) ||
      category.description?.toLocaleLowerCase().includes(query);

    if (matches) {
      return [category];
    }

    const children = filterCategoryTree(category.children, searchTerm);
    return children.length > 0 ? [{ ...category, children }] : [];
  });
}

function getCategoryAndDescendantIds(
  category: CompetencyCategoryNode,
): Set<string> {
  const ids = new Set([category.id]);
  const addChildren = (children: CompetencyCategoryNode[]) => {
    for (const child of children) {
      ids.add(child.id);
      addChildren(child.children);
    }
  };
  addChildren(category.children);
  return ids;
}

function getDeletableCategoryIds(
  categories: CompetencyCategoryNode[],
): Set<string> {
  const deletableIds = new Set<string>();

  const visit = (nodes: CompetencyCategoryNode[]) => {
    for (const category of nodes) {
      if (
        category.children.length === 0 &&
        !category.childrenTruncated &&
        category.competencyCount === 0
      ) {
        deletableIds.add(category.id);
      }

      visit(category.children);
    }
  };

  visit(categories);
  return deletableIds;
}

function getInitialFormValues(
  form: ActiveCategoryForm,
): CompetencyCategoryFormValues {
  if (form.mode === "create") {
    return {
      name: "",
      description: "",
      parentId: form.parentId ?? "",
    };
  }

  return {
    name: form.category.name,
    description: form.category.description ?? "",
    parentId: form.category.parentId ?? "",
  };
}

export function CompetencyCategoriesSection({
  onCategoriesChanged,
}: {
  onCategoriesChanged: () => void;
}) {
  const [categories, setCategories] = useState<CompetencyCategoryNode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [operationError, setOperationError] = useState("");
  const { draft: searchDraft, setDraft: setSearchDraft, query: searchTerm } =
    useDebouncedSearch();
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [activeForm, setActiveForm] = useState<ActiveCategoryForm | null>(
    null,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [categoryToDelete, setCategoryToDelete] =
    useState<CompetencyCategoryNode | null>(null);

  useEffect(() => {
    let isMounted = true;

    api
      .get<CategoryTreeResponse>(endpoint, { params: { view: "tree" } })
      .then(({ data }) => {
        if (isMounted) {
          setCategories(data.data.items);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setLoadError(
            getApiErrorMessage(
              error,
              "دریافت دسته‌بندی‌های شایستگی انجام نشد.",
            ),
          );
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [loadAttempt]);

  const allCategoryOptions = useMemo(
    () => flattenCategories(categories),
    [categories],
  );
  const visibleCategories = useMemo(
    () => filterCategoryTree(categories, searchTerm.trim()),
    [categories, searchTerm],
  );
  const visibleCategoryCount = useMemo(
    () => flattenCategories(visibleCategories).length,
    [visibleCategories],
  );
  const deletableIds = useMemo(
    () => getDeletableCategoryIds(categories),
    [categories],
  );

  function refreshCategories() {
    setLoadError("");
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  }

  const saveCategory = async (payload: CompetencyCategoryPayload) => {
    if (activeForm?.mode === "edit") {
      await api.patch(`${endpoint}/${encodeURIComponent(activeForm.category.id)}`, payload);
      toast.success("دسته‌بندی با موفقیت ویرایش شد.");
    } else {
      await api.post(endpoint, payload);
      toast.success("دسته‌بندی با موفقیت ایجاد شد.");
    }

    setOperationError("");
    setActiveForm(null);
    onCategoriesChanged();
    refreshCategories();
  };

  const deleteCategory = async () => {
    if (!categoryToDelete) {
      return;
    }

    const category = categoryToDelete;
    setDeletingId(category.id);
    setOperationError("");

    try {
      await api.delete(`${endpoint}/${encodeURIComponent(category.id)}`);
      toast.success("دسته‌بندی حذف شد.");
      setCategoryToDelete(null);
      onCategoriesChanged();
      refreshCategories();
    } catch (error) {
      setOperationError(
        getApiErrorMessage(error, "حذف دسته‌بندی انجام نشد."),
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = (category: CompetencyCategoryNode) => {
    setOperationError("");
    setActiveForm({ mode: "edit", category });
  };

  const handleCreate = (parentId: string | null) => {
    setOperationError("");
    setActiveForm({ mode: "create", parentId });
  };

  const parentOptions = useMemo(() => {
    if (activeForm?.mode !== "edit") {
      return allCategoryOptions;
    }

    const excludedIds = getCategoryAndDescendantIds(activeForm.category);
    return allCategoryOptions.filter(({ id }) => !excludedIds.has(id));
  }, [activeForm, allCategoryOptions]);

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              دسته‌بندی‌های شایستگی
            </h2>
            <p className="mt-1 text-sm leading-6 text-text-secondary">
              دسته‌بندی‌ها را به‌صورت درختی بسازید و مدیریت کنید.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => handleCreate(null)}
            className="flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            دسته‌بندی اصلی
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <DebouncedSearchField
            value={searchDraft}
            onChange={setSearchDraft}
            placeholder="جست‌وجو در دسته‌بندی‌ها..."
            aria-label="جست‌وجو در دسته‌بندی‌ها"
          />
          <span className="text-xs text-text-secondary">
            {searchTerm.trim()
              ? `${visibleCategoryCount} دسته‌بندی در نتایج`
              : `${toFarsiNumber(allCategoryOptions.length)} دسته‌بندی`}
          </span>
        </div>
      </div>

      {operationError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {operationError}
        </p>
      )}
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3">
          <p className="text-sm leading-6 text-danger" role="alert">
            {loadError}
          </p>
        </div>
      )}

      {activeForm ? (
        <Modal
          isOpen
          size="md"
          title={
            activeForm.mode === "edit" ? "ویرایش دسته‌بندی" : "دسته‌بندی جدید"
          }
          description="ساختار دسته‌بندی‌ها درختی است؛ برای ایجاد دسته‌بندی اصلی، والد را انتخاب نکنید."
          onClose={() => setActiveForm(null)}
        >
          <CompetencyCategoryForm
            key={
              activeForm.mode === "edit"
                ? activeForm.category.id
                : `new-${activeForm.parentId ?? "root"}`
            }
            initialValues={getInitialFormValues(activeForm)}
            parentOptions={parentOptions}
            isEditing={activeForm.mode === "edit"}
            inModal
            onCancel={() => setActiveForm(null)}
            onSubmit={saveCategory}
          />
        </Modal>
      ) : null}

      {isLoading ? (
        <div
          className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary"
          role="status"
        >
          در حال دریافت دسته‌بندی‌ها...
        </div>
      ) : !loadError ? (
        <CompetencyCategoryTree
          categories={visibleCategories}
          deletableIds={deletableIds}
          deletingId={deletingId}
          onAddChild={(parentId) => handleCreate(parentId)}
          onDelete={(category) => {
            setOperationError("");
            setCategoryToDelete(category);
          }}
          onEdit={handleEdit}
        />
      ) : null}
      <Modal
        isOpen={categoryToDelete !== null}
        title="حذف دائمی دسته‌بندی"
        description="این عملیات قابل بازگشت نیست."
        onClose={() => {
          setCategoryToDelete(null);
          setOperationError("");
        }}
        closeDisabled={deletingId !== null}
        footer={
          <>
            <Button
              type="button"
              onClick={() => {
                setCategoryToDelete(null);
                setOperationError("");
              }}
              disabled={deletingId !== null}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-surface-hover disabled:opacity-50"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void deleteCategory()}
              disabled={!categoryToDelete || deletingId !== null}
              className="h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {deletingId !== null ? "در حال حذف..." : "حذف دائمی"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          دسته‌بندی «{categoryToDelete?.name}» به‌صورت دائمی حذف شود؟
        </p>
        {operationError && (
          <p
            className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm leading-6 text-danger"
            role="alert"
          >
            {operationError}
          </p>
        )}
      </Modal>
    </section>
  );
}
