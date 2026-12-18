import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CopyPlus,
  Eye,
  FileQuestion,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { EvaluationHubNav } from "../components/evaluation/EvaluationHubNav";
import {
  EvaluationTemplateFormModal,
  type EvaluationTemplateFormModalMode,
} from "../components/evaluation/EvaluationTemplateFormModal";
import {
  evaluationRelationships,
  formatEvaluationTemplateDate,
  templateCanDelete,
  templateStatusClass,
  templateStatusLabel,
} from "../components/evaluation/evaluationTemplateFormShared";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { PaginationControls } from "../components/ui/PaginationControls";
import { Select } from "../components/ui/Select";
import { TableActionButton } from "../components/ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  tableActionsClassName,
} from "../components/ui/tableStyles";
import {
  createEvaluationFormTemplateVersion,
  deleteEvaluationFormTemplate,
  listEvaluationFormTemplates,
  type EvaluationFormRelationship,
  type EvaluationFormTemplate,
} from "../evaluation/api";
import { getApiErrorMessage } from "../lib/api";
import { toFarsiNumber } from "../utils/TofarsiNumber";

const PAGE_SIZE = 8;

function isRelationship(
  value: string | null,
): value is EvaluationFormRelationship {
  return evaluationRelationships.some(
    (relationship) => relationship.value === value,
  );
}

type ModalState = {
  mode: EvaluationTemplateFormModalMode;
  templateId: string | null;
};

export function EvaluationTemplatesPage() {
  const { companyId } = useCompany();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const relationshipParam = searchParams.get("relationship");
  const relationship = isRelationship(relationshipParam)
    ? relationshipParam
    : evaluationRelationships[0].value;

  const [statusFilter, setStatusFilter] = useState<
    "ALL" | EvaluationFormTemplate["status"]
  >("ALL");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EvaluationFormTemplate | null>(
    null,
  );

  const templatesQuery = useQuery({
    queryKey: ["evaluation", companyId, "templates", relationship],
    enabled: Boolean(companyId),
    queryFn: () => listEvaluationFormTemplates(companyId, relationship),
  });

  const allTemplates = templatesQuery.data ?? [];
  const filtered = useMemo(() => {
    const byStatus =
      statusFilter === "ALL"
        ? allTemplates
        : allTemplates.filter((t) => t.status === statusFilter);
    return [...byStatus].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [allTemplates, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const relationshipLabel =
    evaluationRelationships.find((r) => r.value === relationship)?.label ?? "";

  const changeRelationship = (next: EvaluationFormRelationship) => {
    setPage(1);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("relationship", next);
    setSearchParams(nextParams);
  };

  const invalidateTemplates = () =>
    queryClient.invalidateQueries({
      queryKey: ["evaluation", companyId, "templates"],
    });

  const deleteMutation = useMutation({
    mutationFn: (templateId: string) =>
      deleteEvaluationFormTemplate(companyId, templateId),
    onSuccess: async () => {
      toast.success("پیش‌نویس حذف شد.");
      setDeleteTarget(null);
      await invalidateTemplates();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "حذف قالب انجام نشد.")),
  });

  const versionMutation = useMutation({
    mutationFn: (templateId: string) =>
      createEvaluationFormTemplateVersion(companyId, templateId),
    onSuccess: async (created) => {
      toast.success("نسخهٔ جدید به‌صورت پیش‌نویس ایجاد شد.");
      await invalidateTemplates();
      setModal({ mode: "edit", templateId: created.id });
      setStatusFilter("ALL");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ایجاد نسخهٔ جدید انجام نشد."),
      ),
  });

  const openModal = (
    mode: EvaluationTemplateFormModalMode,
    templateId: string | null,
  ) => {
    setModal({ mode, templateId });
  };

  const draftCount = allTemplates.filter((t) => t.status === "DRAFT").length;
  const publishedCount = allTemplates.filter(
    (t) => t.status === "PUBLISHED",
  ).length;

  return (
    <CompanyAdminPage
      title="ارزیابی"
      subtitle="قالب‌های سؤال — برای هر رابطه بسازید و منتشر کنید، سپس از تب دوره‌ها فعال‌سازی کنید."
      guide="برای رابطهٔ «از بالا به پایین» قالب ادمین نیاز نیست؛ فرم نهایی آن در فاز پایانی با هوش مصنوعی تولید می‌شود."
    >
      <div className="space-y-5">
        <EvaluationHubNav />

        <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="text-xs font-medium text-text-secondary">
                  نوع رابطه
                </p>
                <div
                  className="mt-2 inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-border bg-background/60 p-1"
                  role="tablist"
                  aria-label="نوع رابطه ارزیابی"
                >
                  {evaluationRelationships.map((item) => {
                    const active = relationship === item.value;
                    return (
                      <Button
                        key={item.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => changeRelationship(item.value)}
                        className={`h-9 shrink-0 rounded-lg px-3 text-xs font-semibold transition-colors sm:text-sm ${
                          active
                            ? "bg-primary text-white shadow-sm"
                            : "text-text-secondary hover:bg-surface hover:text-text-primary"
                        }`}
                      >
                        {item.label}
                      </Button>
                    );
                  })}
                </div>
              </div>
              <p className="text-sm text-text-secondary">
                قالب‌های رابطهٔ{" "}
                <span className="font-semibold text-text-primary">
                  {relationshipLabel}
                </span>
                : {toFarsiNumber(String(allTemplates.length))} مورد
                {draftCount > 0 || publishedCount > 0 ? (
                  <span className="text-text-secondary">
                    {" "}
                    · {toFarsiNumber(String(draftCount))} پیش‌نویس ·{" "}
                    {toFarsiNumber(String(publishedCount))} منتشرشده
                  </span>
                ) : null}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <Select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(
                    event.currentTarget.value as typeof statusFilter,
                  );
                  setPage(1);
                }}
                aria-label="فیلتر وضعیت قالب"
                className="h-10 min-w-[11rem] rounded-xl border border-border bg-background px-3 text-sm"
              >
                <option value="ALL">
                  همه وضعیت‌ها ({toFarsiNumber(String(allTemplates.length))})
                </option>
                <option value="DRAFT">
                  پیش‌نویس ({toFarsiNumber(String(draftCount))})
                </option>
                <option value="PUBLISHED">
                  منتشرشده ({toFarsiNumber(String(publishedCount))})
                </option>
              </Select>
              <Button
                type="button"
                onClick={() => openModal("create", null)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
              >
                <Plus className="size-4" aria-hidden="true" />
                قالب جدید
              </Button>
            </div>
          </div>
        </section>

        <TemplatesTableSection
          isLoading={templatesQuery.isLoading}
          error={templatesQuery.error}
          empty={filtered.length === 0}
          pageItems={pageItems}
          safePage={safePage}
          totalPages={totalPages}
          totalFiltered={filtered.length}
          onPageChange={setPage}
          onView={(id) => openModal("view", id)}
          onEdit={(id) => openModal("edit", id)}
          onDelete={setDeleteTarget}
          onNewVersion={(id) => versionMutation.mutate(id)}
          versionPending={versionMutation.isPending}
        />
      </div>

      {modal ? (
        <EvaluationTemplateFormModal
          companyId={companyId}
          relationship={relationship}
          mode={modal.mode}
          templateId={modal.templateId}
          isOpen
          onClose={() => setModal(null)}
          onSaved={() => {
            setPage(1);
          }}
        />
      ) : null}

      <Modal
        isOpen={Boolean(deleteTarget)}
        title="حذف پیش‌نویس"
        description="این عمل قابل بازگشت نیست."
        onClose={() => setDeleteTarget(null)}
        closeDisabled={deleteMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={deleteMutation.isPending || !deleteTarget}
              onClick={() =>
                deleteTarget && deleteMutation.mutate(deleteTarget.id)
              }
              className="h-10 rounded-xl border border-danger/40 bg-danger/10 px-4 text-sm font-semibold text-danger"
            >
              {deleteMutation.isPending ? "در حال حذف…" : "حذف"}
            </Button>
          </>
        }
      >
        {deleteTarget ? (
          <p className="text-sm text-text-secondary">
            قالب «{deleteTarget.title}» (نسخهٔ{" "}
            {toFarsiNumber(String(deleteTarget.version ?? 1))}) حذف شود؟
          </p>
        ) : null}
      </Modal>
    </CompanyAdminPage>
  );
}

function TemplatesTableSection(props: {
  isLoading: boolean;
  error: unknown;
  empty: boolean;
  pageItems: EvaluationFormTemplate[];
  safePage: number;
  totalPages: number;
  totalFiltered: number;
  onPageChange: (page: number) => void;
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (template: EvaluationFormTemplate) => void;
  onNewVersion: (id: string) => void;
  versionPending: boolean;
}) {
  const {
    isLoading,
    error,
    empty,
    pageItems,
    safePage,
    totalPages,
    totalFiltered,
    onPageChange,
    onView,
    onEdit,
    onDelete,
    onNewVersion,
    versionPending,
  } = props;

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface p-4 shadow-sm">
      {isLoading ? (
        <div
          className="flex min-h-48 items-center justify-center gap-2 text-sm text-text-secondary"
          role="status"
        >
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          در حال دریافت قالب‌ها…
        </div>
      ) : error ? (
        <p
          className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
          role="alert"
        >
          {getApiErrorMessage(error, "دریافت فهرست قالب‌ها انجام نشد.")}
        </p>
      ) : empty ? (
        <div className="rounded-2xl border border-dashed border-border bg-background/40 p-10 text-center">
          <FileQuestion
            className="mx-auto size-10 text-text-secondary/70"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-text-primary">
            هنوز قالبی برای این رابطه ثبت نشده
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            با «قالب جدید» عنوان و سؤال‌ها را در یک مرحله وارد کنید.
          </p>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-text-secondary">
            <span>
              نمایش {toFarsiNumber(String(pageItems.length))} از{" "}
              {toFarsiNumber(String(totalFiltered))} قالب
            </span>
            <PaginationControls
              page={safePage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              className="flex-1 justify-end sm:flex-none"
            />
          </div>
          <table className={dataTableClassName}>
            <thead>
              <tr>
                <th className={dataTableHeadCellClassName}>عنوان</th>
                <th className={dataTableHeadCellClassName}>نسخه</th>
                <th className={dataTableHeadCellClassName}>وضعیت</th>
                <th className={dataTableHeadCellClassName}>سؤال‌ها</th>
                <th className={dataTableHeadCellClassName}>تاریخ ایجاد</th>
                <th className={dataTableHeadCellClassName}>انتشار</th>
                <th className={dataTableHeadCellClassName}>استفاده</th>
                <th className={dataTableHeadCellClassName}>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((template) => {
                const canDelete = templateCanDelete(template);
                const canEditDraft =
                  template.status === "DRAFT" && !template.usage?.isUsed;
                const usage = template.usage;

                return (
                  <tr key={template.id}>
                    <td className={`${dataTableBodyCellClassName} text-start`}>
                      <div className="font-semibold text-text-primary">
                        {template.title}
                      </div>
                      {template.sourceTemplate ? (
                        <div className="mt-0.5 text-xs text-text-secondary">
                          از نسخهٔ{" "}
                          {toFarsiNumber(
                            String(template.sourceTemplate.version ?? "—"),
                          )}
                        </div>
                      ) : null}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {toFarsiNumber(String(template.version ?? 1))}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${templateStatusClass(template.status)}`}
                      >
                        {templateStatusLabel(template.status)}
                      </span>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {toFarsiNumber(String(template.questionCount ?? 0))}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {formatEvaluationTemplateDate(template.createdAt)}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {formatEvaluationTemplateDate(template.publishedAt)}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {usage?.isUsed ? (
                        <span className="text-xs text-text-secondary">
                          {toFarsiNumber(String(usage.assignmentCount ?? 0))}{" "}
                          تخصیص
                        </span>
                      ) : (
                        <span className="text-xs text-text-secondary">—</span>
                      )}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <div className={tableActionsClassName}>
                        {canEditDraft ? (
                          <TableActionButton
                            icon={Pencil}
                            label="ویرایش"
                            tone="primary"
                            onClick={() => onEdit(template.id)}
                          />
                        ) : (
                          <TableActionButton
                            icon={Eye}
                            label="مشاهده"
                            tone="neutral"
                            onClick={() => onView(template.id)}
                          />
                        )}
                        {template.status === "PUBLISHED" ? (
                          <TableActionButton
                            icon={CopyPlus}
                            label="نسخهٔ جدید"
                            tone="success"
                            disabled={versionPending}
                            onClick={() => onNewVersion(template.id)}
                          />
                        ) : null}
                        {canDelete ? (
                          <TableActionButton
                            icon={Trash2}
                            label="حذف پیش‌نویس"
                            tone="danger"
                            onClick={() => onDelete(template)}
                          />
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <PaginationControls
            page={safePage}
            totalPages={totalPages}
            onPageChange={onPageChange}
            className="mt-4"
          />
        </>
      )}
    </div>
  );
}