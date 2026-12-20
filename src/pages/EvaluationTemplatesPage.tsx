import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileQuestion, LoaderCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { EvaluationFormTemplatesTable } from "../components/evaluation/EvaluationFormTemplatesTable";
import { EvaluationHubNav } from "../components/evaluation/EvaluationHubNav";
import {
  EvaluationTemplateFormModal,
  type EvaluationTemplateFormModalMode,
} from "../components/evaluation/EvaluationTemplateFormModal";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { PaginationControls } from "../components/ui/PaginationControls";
import {
  deleteEvaluationFormTemplate,
  listEvaluationFormTemplates,
  type EvaluationFormTemplate,
} from "../evaluation/api";
import { getApiErrorMessage } from "../lib/api";
import { toFarsiNumber } from "../utils/TofarsiNumber";

const PAGE_SIZE = 8;

type ModalState = {
  mode: EvaluationTemplateFormModalMode;
  templateId: string | null;
};

export function EvaluationTemplatesPage() {
  const { companyId } = useCompany();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EvaluationFormTemplate | null>(
    null,
  );

  const templatesQuery = useQuery({
    queryKey: ["evaluation", companyId, "templates", page],
    enabled: Boolean(companyId),
    queryFn: () =>
      listEvaluationFormTemplates(companyId, {
        page,
        pageSize: PAGE_SIZE,
      }),
  });

  const pageData = templatesQuery.data;
  const pageItems = pageData?.items ?? [];
  const totalPages = pageData?.totalPages ?? 1;
  const safePage = pageData?.page ?? page;
  const totalFiltered = pageData?.total ?? 0;

  const invalidateTemplates = () =>
    queryClient.invalidateQueries({
      queryKey: ["evaluation", companyId, "templates"],
    });

  const deleteMutation = useMutation({
    mutationFn: (templateId: string) =>
      deleteEvaluationFormTemplate(companyId, templateId),
    onSuccess: async () => {
      toast.success("فرم حذف شد.");
      setDeleteTarget(null);
      await invalidateTemplates();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "حذف قالب انجام نشد.")),
  });

  const openModal = (
    mode: EvaluationTemplateFormModalMode,
    templateId: string | null,
  ) => {
    setModal({ mode, templateId });
  };

  return (
    <CompanyAdminPage
      title="ارزیابی"
      subtitle="کتابخانهٔ فرم‌ها — فرم بسازید و در طراحی دوره به هر روش ارزیابی اختصاص دهید."
      guide="برای «ارزیابی توسط مدیر» قالب جدا لازم نیست؛ برای سایر روش‌ها هنگام طراحی دوره یک فرم از همین فهرست انتخاب می‌شود."
    >
      <div className="space-y-5">
        <EvaluationHubNav />

        <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span>
                  نمایش {toFarsiNumber(String(pageItems.length))} از{" "}
                  {toFarsiNumber(String(totalFiltered))} فرم
                </span>
            <Button
              type="button"
              onClick={() => openModal("create", null)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
            >
              <Plus className="size-4" aria-hidden="true" />
              فرم جدید
            </Button>
          </div>

          {templatesQuery.isLoading ? (
            <div
              className="flex min-h-48 items-center justify-center gap-2 text-sm text-text-secondary"
              role="status"
            >
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
              در حال دریافت فرم‌ها…
            </div>
          ) : templatesQuery.error ? (
            <p
              className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
              role="alert"
            >
              {getApiErrorMessage(
                templatesQuery.error,
                "دریافت فهرست فرم‌ها انجام نشد.",
              )}
            </p>
          ) : totalFiltered === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-background/40 p-10 text-center">
              <FileQuestion
                className="mx-auto size-10 text-text-secondary/70"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-semibold text-text-primary">
                هنوز فرمی ثبت نشده
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                با «فرم جدید» عنوان و سؤال‌ها را وارد کنید.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-sm text-text-secondary">
               
                <PaginationControls
                  page={safePage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  className="flex-1 justify-end sm:flex-none"
                />
              </div>
              <EvaluationFormTemplatesTable
                items={pageItems}
                onView={(id) => openModal("view", id)}
                onEdit={(id) => openModal("edit", id)}
                onDelete={setDeleteTarget}
              />
              <PaginationControls
                page={safePage}
                totalPages={totalPages}
                onPageChange={setPage}
                className="mt-4"
              />
            </>
          )}
        </section>
      </div>

      {modal ? (
        <EvaluationTemplateFormModal
          companyId={companyId}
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
        title="حذف فرم"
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
            قالب «{deleteTarget.title}» حذف شود؟
          </p>
        ) : null}
      </Modal>
    </CompanyAdminPage>
  );
}