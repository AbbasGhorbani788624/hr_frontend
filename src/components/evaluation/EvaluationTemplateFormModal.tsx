import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { getApiErrorMessage } from "../../lib/api";
import {
  createEvaluationFormTemplate,
  getEvaluationFormTemplate,
  replaceEvaluationFormQuestions,
  updateEvaluationFormTemplate,
} from "../../evaluation/api";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { EvaluationTemplateQuestionsEditor } from "./EvaluationTemplateQuestionsEditor";
import {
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
  mode: EvaluationTemplateFormModalMode;
  templateId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
};

export function EvaluationTemplateFormModal({
  companyId,
  mode,
  templateId,
  isOpen,
  onClose,
  onSaved,
}: Props) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<QuestionDraft[]>([newQuestion()]);

  const isCreateFlow = mode === "create";

  const detailQuery = useQuery({
    queryKey: ["evaluation", companyId, "templates", templateId, "modal"],
    enabled: Boolean(companyId && templateId && isOpen && !isCreateFlow),
    queryFn: () => getEvaluationFormTemplate(companyId, templateId!),
  });

  const template = detailQuery.data;
  const readOnly =
    mode === "view" || Boolean(template?.usage?.isUsed);
  const canEdit =
    mode === "edit" && template != null && !template.usage?.isUsed;

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (isCreateFlow) {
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
  }, [isOpen, isCreateFlow, template]);

  const saveFormOnServer = async () => {
    const validationMessage = validateEvaluationQuestions(questions);
    if (validationMessage) {
      throw new Error(validationMessage);
    }
    if (!title.trim()) {
      throw new Error("عنوان قالب را وارد کنید.");
    }
    if (templateId) {
      await updateEvaluationFormTemplate(companyId, templateId, {
        title: title.trim(),
      });
      await replaceEvaluationFormQuestions(
        companyId,
        templateId,
        questions.map(questionInput),
      );
      return templateId;
    }
    const created = await createEvaluationFormTemplate(companyId, {
      title: title.trim(),
    });
    await replaceEvaluationFormQuestions(
      companyId,
      created.id,
      questions.map(questionInput),
    );
    return created.id;
  };

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["evaluation", companyId, "templates"],
    });
    await queryClient.invalidateQueries({
      queryKey: ["evaluation", companyId, "form-template-picker"],
    });
  };

  const saveMutation = useMutation({
    mutationFn: () => saveFormOnServer(),
    onSuccess: async () => {
      toast.success(isCreateFlow ? "فرم ایجاد شد." : "تغییرات ذخیره شد.");
      await invalidate();
      onSaved();
      onClose();
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(
          error,
          mode === "create" ? "ایجاد فرم انجام نشد." : "ذخیره انجام نشد.",
        ),
      ),
  });

  const titleText =
    isCreateFlow
      ? "فرم ارزیابی جدید"
      : mode === "view"
        ? "مشاهدهٔ فرم"
        : "ویرایش فرم";

  const busy = saveMutation.isPending;

  return (
    <Modal
      isOpen={isOpen}
      size="lg"
      title={titleText}
      description="پس از ذخیره، فرم در کتابخانه قابل انتخاب برای دوره‌های ارزیابی است."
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
            {canEdit || isCreateFlow ? (
              <Button
                type="button"
                disabled={busy || questions.length === 0}
                onClick={() => saveMutation.mutate()}
                className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saveMutation.isPending
                  ? "در حال ذخیره…"
                  : isCreateFlow
                    ? "ایجاد فرم"
                    : "ذخیره تغییرات"}
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      {!isCreateFlow && detailQuery.isLoading ? (
        <p className="flex items-center gap-2 py-8 text-sm text-text-secondary">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          در حال بارگذاری…
        </p>
      ) : !isCreateFlow && detailQuery.error ? (
        <p className="text-sm text-danger" role="alert">
          {getApiErrorMessage(detailQuery.error, "دریافت فرم انجام نشد.")}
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
              این فرم در تخصیص‌ها استفاده شده؛ فقط مشاهده امکان‌پذیر است.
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
  );
}