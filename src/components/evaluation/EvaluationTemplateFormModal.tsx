import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { getApiErrorMessage } from "../../lib/api";
import {
  createEvaluationFormTemplate,
  getEvaluationFormTemplate,
  publishEvaluationFormTemplate,
  replaceEvaluationFormQuestions,
  updateEvaluationFormTemplate,
  type EvaluationFormRelationship,
} from "../../evaluation/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { EvaluationTemplateQuestionsEditor } from "./EvaluationTemplateQuestionsEditor";
import {
  evaluationRelationships,
  evaluationTemplateFieldClassName,
  newQuestion,
  questionInput,
  toQuestionDraft,
  validateEvaluationQuestions,
  type QuestionDraft,
} from "./evaluationTemplateFormShared";

export type EvaluationTemplateFormModalMode = "create" | "edit" | "view";

type Props = {
  companyId: string;
  relationship: EvaluationFormRelationship;
  mode: EvaluationTemplateFormModalMode;
  templateId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
};

export function EvaluationTemplateFormModal({
  companyId,
  relationship,
  mode,
  templateId,
  isOpen,
  onClose,
  onSaved,
}: Props) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<QuestionDraft[]>([newQuestion()]);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ["evaluation", companyId, "templates", templateId, "modal"],
    enabled: Boolean(companyId && templateId && isOpen && mode !== "create"),
    queryFn: () => getEvaluationFormTemplate(companyId, templateId!),
  });

  const template = detailQuery.data;
  const readOnly = mode === "view" || template?.status === "PUBLISHED";
  const canEditDraft =
    mode === "edit" &&
    template?.status === "DRAFT" &&
    !template.usage?.isUsed;

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (mode === "create") {
      setTitle("");
      setQuestions([newQuestion()]);
      return;
    }
    if (template) {
      setTitle(template.title);
      setQuestions(
        (template.questions ?? []).length > 0
          ? (template.questions ?? []).map(toQuestionDraft)
          : [newQuestion()],
      );
    }
  }, [isOpen, mode, template]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["evaluation", companyId, "templates"],
    });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const validationMessage = validateEvaluationQuestions(questions);
      if (validationMessage) {
        throw new Error(validationMessage);
      }
      if (!title.trim()) {
        throw new Error("عنوان قالب را وارد کنید.");
      }
      if (mode === "create") {
        const created = await createEvaluationFormTemplate(companyId, {
          relationship,
          title: title.trim(),
        });
        if (questions.length > 0) {
          await replaceEvaluationFormQuestions(
            companyId,
            created.id,
            questions.map(questionInput),
          );
        }
        return created;
      }
      if (!templateId) {
        throw new Error("قالب یافت نشد.");
      }
      await updateEvaluationFormTemplate(companyId, templateId, {
        title: title.trim(),
      });
      return replaceEvaluationFormQuestions(
        companyId,
        templateId,
        questions.map(questionInput),
      );
    },
    onSuccess: async () => {
      toast.success(
        mode === "create" ? "قالب ایجاد شد." : "تغییرات ذخیره شد.",
      );
      await invalidate();
      onSaved();
      onClose();
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(
          error,
          mode === "create" ? "ایجاد قالب انجام نشد." : "ذخیره انجام نشد.",
        ),
      ),
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      if (!templateId) {
        throw new Error("قالب یافت نشد.");
      }
      const validationMessage = validateEvaluationQuestions(questions);
      if (validationMessage) {
        throw new Error(validationMessage);
      }
      if (canEditDraft) {
        await updateEvaluationFormTemplate(companyId, templateId, {
          title: title.trim(),
        });
        await replaceEvaluationFormQuestions(
          companyId,
          templateId,
          questions.map(questionInput),
        );
      }
      return publishEvaluationFormTemplate(companyId, templateId);
    },
    onSuccess: async () => {
      toast.success("قالب منتشر شد.");
      setPublishConfirmOpen(false);
      await invalidate();
      onSaved();
      onClose();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "انتشار قالب انجام نشد.")),
  });

  const relationshipLabel =
    evaluationRelationships.find((r) => r.value === relationship)?.label ?? "";

  const titleText =
    mode === "create"
      ? "قالب ارزیابی جدید"
      : mode === "view"
        ? "مشاهدهٔ قالب"
        : "ویرایش قالب";

  const busy = saveMutation.isPending || publishMutation.isPending;

  return (
    <>
      <Modal
        isOpen={isOpen}
        size="lg"
        title={titleText}
        description={`رابطه: ${relationshipLabel}`}
        onClose={onClose}
        closeDisabled={busy}
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              بستن
            </Button>
            <div className="flex flex-wrap gap-2">
              {canEditDraft ? (
                <>
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => saveMutation.mutate()}
                    className="h-10 rounded-xl border border-primary/30 px-4 text-sm font-semibold text-primary"
                  >
                    {saveMutation.isPending ? "در حال ذخیره…" : "ذخیره پیش‌نویس"}
                  </Button>
                  <Button
                    type="button"
                    disabled={busy || questions.length === 0}
                    onClick={() => setPublishConfirmOpen(true)}
                    className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    انتشار قالب
                  </Button>
                </>
              ) : mode === "create" ? (
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => saveMutation.mutate()}
                  className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saveMutation.isPending ? "در حال ایجاد…" : "ایجاد قالب"}
                </Button>
              ) : null}
            </div>
          </div>
        }
      >
        {mode !== "create" && detailQuery.isLoading ? (
          <p className="flex items-center gap-2 py-8 text-sm text-text-secondary">
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            در حال بارگذاری…
          </p>
        ) : mode !== "create" && detailQuery.error ? (
          <p className="text-sm text-danger" role="alert">
            {getApiErrorMessage(detailQuery.error, "دریافت قالب انجام نشد.")}
          </p>
        ) : (
          <div className="space-y-5">
            <label className="block text-sm font-medium text-text-primary">
              عنوان فرم
              <Input
                value={title}
                readOnly={readOnly}
                disabled={readOnly}
                maxLength={300}
                onChange={(event) => setTitle(event.currentTarget.value)}
                className={evaluationTemplateFieldClassName}
                placeholder="مثلاً ارزیابی همکار"
              />
            </label>
            {readOnly && template?.usage?.isUsed ? (
              <p className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-xs text-warning">
                این قالب در تخصیص‌ها استفاده شده؛ فقط مشاهده امکان‌پذیر است.
              </p>
            ) : null}
            <EvaluationTemplateQuestionsEditor
              questions={questions}
              onChange={setQuestions}
              readOnly={readOnly}
            />
          </div>
        )}
      </Modal>

      <Modal
        isOpen={publishConfirmOpen}
        title="انتشار قالب"
        description="این قالب تنها نسخهٔ فعال این رابطه می‌شود؛ نسخهٔ منتشرشدهٔ قبلی به پیش‌نویس برمی‌گردد."
        onClose={() => setPublishConfirmOpen(false)}
        closeDisabled={publishMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setPublishConfirmOpen(false)}
              disabled={publishMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => publishMutation.mutate()}
              disabled={publishMutation.isPending}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              {publishMutation.isPending ? "در حال انتشار…" : "تأیید انتشار"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-secondary">
          قالب «{title.trim()}» با{" "}
          {questions.length} سؤال منتشر می‌شود.
        </p>
      </Modal>
    </>
  );
}