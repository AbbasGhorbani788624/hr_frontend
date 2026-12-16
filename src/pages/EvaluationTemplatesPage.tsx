import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  FileQuestion,
  LoaderCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Select } from "../components/ui/Select";
import { Textarea } from "../components/ui/Textarea";
import { getApiErrorMessage } from "../lib/api";
import { toFarsiNumber } from "../utils/TofarsiNumber";
import {
  createEvaluationFormTemplate,
  getEvaluationFormTemplate,
  listEvaluationFormTemplates,
  publishEvaluationFormTemplate,
  replaceEvaluationFormQuestions,
  updateEvaluationFormTemplate,
  type EvaluationFormQuestion,
  type EvaluationFormQuestionConfig,
  type EvaluationFormQuestionInput,
  type EvaluationFormQuestionType,
  type EvaluationFormRelationship,
  type EvaluationFormTemplate,
} from "../evaluation/api";

const relationships: {
  value: EvaluationFormRelationship;
  label: string;
}[] = [
  { value: "BOTTOM_UP", label: "از پایین به بالا" },
  { value: "PEER", label: "همکار هم‌سطح" },
  { value: "INTERNAL_CUSTOMER", label: "مشتری داخلی" },
  { value: "EXTERNAL_CUSTOMER", label: "مشتری خارجی" },
];

const questionTypes: {
  value: EvaluationFormQuestionType;
  label: string;
}[] = [
  { value: "TEXT", label: "پاسخ متنی" },
  { value: "SINGLE_CHOICE", label: "انتخاب یک گزینه" },
  { value: "MULTIPLE_CHOICE", label: "انتخاب چند گزینه" },
  { value: "YES_NO", label: "بله / خیر" },
  { value: "RATING_SCALE", label: "مقیاس امتیاز" },
];

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const textAreaClassName =
  "mt-1 min-h-24 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

type QuestionDraft = EvaluationFormQuestion & { clientKey: string };
let clientQuestionCounter = 0;

function isRelationship(value: string | null): value is EvaluationFormRelationship {
  return relationships.some((relationship) => relationship.value === value);
}

function newClientKey() {
  clientQuestionCounter += 1;
  return `question-${clientQuestionCounter}`;
}

function newQuestion(
  questionType: EvaluationFormQuestionType = "TEXT",
): QuestionDraft {
  return {
    clientKey: newClientKey(),
    questionType,
    prompt: "",
    required: true,
    config:
      questionType === "SINGLE_CHOICE" || questionType === "MULTIPLE_CHOICE"
        ? { options: [{ label: "" }, { label: "" }] }
        : questionType === "RATING_SCALE"
          ? { min: 1, max: 5 }
          : {},
  };
}

function toQuestionDraft(question: EvaluationFormQuestion): QuestionDraft {
  return { ...question, clientKey: question.id ?? newClientKey() };
}

function questionInput(question: QuestionDraft): EvaluationFormQuestionInput {
  return {
    questionType: question.questionType,
    prompt: question.prompt,
    required: question.required,
    config: question.config,
  };
}

function questionSetIsDirty(
  current: QuestionDraft[],
  original: EvaluationFormQuestion[],
) {
  const normalize = (question: EvaluationFormQuestion) => ({
    questionType: question.questionType,
    prompt: question.prompt,
    required: question.required,
    config: question.config ?? {},
  });
  return (
    JSON.stringify(current.map(normalize)) !==
    JSON.stringify(original.map(normalize))
  );
}

function validateQuestions(questions: QuestionDraft[]) {
  for (const [index, question] of questions.entries()) {
    if (!question.prompt.trim()) {
      return `متن سؤال ${toFarsiNumber(String(index + 1))} الزامی است.`;
    }

    if (
      question.questionType === "SINGLE_CHOICE" ||
      question.questionType === "MULTIPLE_CHOICE"
    ) {
      const options = question.config.options ?? [];
      if (options.length < 2 || options.some((option) => !option.label.trim())) {
        return `سؤال ${toFarsiNumber(String(index + 1))} باید دست‌کم دو گزینهٔ دارای متن داشته باشد.`;
      }
    }

    if (question.questionType === "RATING_SCALE") {
      const min = question.config.min;
      const max = question.config.max;
      if (
        !Number.isInteger(min) ||
        !Number.isInteger(max) ||
        min === undefined ||
        max === undefined ||
        min < 0 ||
        max <= min ||
        max - min > 20
      ) {
        return `بازهٔ امتیاز سؤال ${toFarsiNumber(String(index + 1))} معتبر نیست.`;
      }
    }
  }
  return null;
}

function templateStatusLabel(status: EvaluationFormTemplate["status"]) {
  if (status === "PUBLISHED") return "منتشرشده";
  if (status === "ARCHIVED") return "آرشیوشده";
  return "پیش‌نویس";
}

function templateStatusClass(status: EvaluationFormTemplate["status"]) {
  if (status === "PUBLISHED") return "bg-success/10 text-success";
  if (status === "ARCHIVED") return "bg-background text-text-secondary";
  return "bg-warning/10 text-warning";
}

function TemplateError({ error }: { error: unknown }) {
  return (
    <p
      className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm leading-6 text-danger"
      role="alert"
    >
      {getApiErrorMessage(error, "عملیات قالب ارزیابی انجام نشد.")}
    </p>
  );
}

export function EvaluationTemplatesPage() {
  const { companyId } = useCompany();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const relationshipParam = searchParams.get("relationship");
  const relationship = isRelationship(relationshipParam)
    ? relationshipParam
    : relationships[0].value;
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [userClearedSelection, setUserClearedSelection] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const templatesQuery = useQuery({
    queryKey: ["evaluation", companyId, "templates", relationship],
    enabled: Boolean(companyId),
    queryFn: () => listEvaluationFormTemplates(companyId, relationship),
  });
  const templates = templatesQuery.data ?? [];
  const visibleTemplateId = templates.some(
    (template) => template.id === selectedTemplateId,
  )
    ? selectedTemplateId
    : userClearedSelection
      ? ""
      : (templates[0]?.id ?? "");
  const selectedTemplate = templates.find(
    (template) => template.id === visibleTemplateId,
  );
  const templateQuery = useQuery({
    queryKey: ["evaluation", companyId, "templates", visibleTemplateId],
    enabled: Boolean(companyId && visibleTemplateId),
    queryFn: () => getEvaluationFormTemplate(companyId, visibleTemplateId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createEvaluationFormTemplate(companyId, {
        relationship,
        title: newTitle.trim(),
      }),
    onSuccess: async (template) => {
      toast.success("قالب پیش‌نویس ایجاد شد.");
      setIsCreateOpen(false);
      setNewTitle("");
      setUserClearedSelection(false);
      setSelectedTemplateId(template.id);
      queryClient.setQueryData<EvaluationFormTemplate[]>(
        ["evaluation", companyId, "templates", relationship],
        (current) => [
          template,
          ...(current ?? []).filter((item) => item.id !== template.id),
        ],
      );
      await queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "templates", relationship],
      });
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ایجاد قالب انجام نشد.")),
  });

  const changeRelationship = (nextRelationship: EvaluationFormRelationship) => {
    setUserClearedSelection(false);
    setSelectedTemplateId("");
    const next = new URLSearchParams(searchParams);
    next.set("relationship", nextRelationship);
    setSearchParams(next);
  };

  const templateMaster = (
    <TemplateMaster
      relationship={relationship}
      templates={templates}
      selectedTemplateId={visibleTemplateId}
      isLoading={templatesQuery.isLoading}
      error={templatesQuery.error}
      onCreate={() => setIsCreateOpen(true)}
      onSelect={(templateId) => {
        setUserClearedSelection(false);
        setSelectedTemplateId(templateId);
      }}
    />
  );

  return (
    <CompanyAdminPage
      title="قالب‌های ارزیابی"
      subtitle="برای هر رابطه، قالب سؤال‌های ارزیابی را بسازید و منتشر کنید."
      guide="برای رابطهٔ «از بالا به پایین» قالب ادمین نیاز نیست؛ فرم نهایی آن در فاز پایانی با هوش مصنوعی تولید می‌شود."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="نوع رابطه">
          {relationships.map((item) => (
            <Button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={relationship === item.value}
              onClick={() => changeRelationship(item.value)}
              className={`h-10 rounded-xl border px-3 text-sm font-semibold transition-colors ${
                relationship === item.value
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-text-secondary hover:bg-background"
              }`}
            >
              {item.label}
            </Button>
          ))}
        </div>

        {visibleTemplateId && selectedTemplate ? (
          templateQuery.isLoading ? (
            <TemplateLoading />
          ) : templateQuery.error ? (
            <TemplateError error={templateQuery.error} />
          ) : templateQuery.data ? (
            <TemplateEditor
              key={`${templateQuery.data.id}:${templateQuery.data.status}:${templateQuery.data.version ?? ""}`}
              companyId={companyId}
              template={templateQuery.data}
              onBack={() => {
                setUserClearedSelection(true);
                setSelectedTemplateId("");
              }}
            />
          ) : (
            templateMaster
          )
        ) : (
          templateMaster
        )}
      </div>

      <Modal
        isOpen={isCreateOpen}
        title="ایجاد قالب ارزیابی"
        description={`قالب جدید برای رابطهٔ «${relationships.find((item) => item.value === relationship)?.label}» ساخته می‌شود.`}
        onClose={() => setIsCreateOpen(false)}
        closeDisabled={createMutation.isPending}
      >
        <form
          className="space-y-4"
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            if (!newTitle.trim()) {
              toast.error("عنوان قالب را وارد کنید.");
              return;
            }
            createMutation.mutate();
          }}
        >
          <label className="block text-sm font-medium text-text-primary">
            عنوان قالب
            <Input
              required
              autoFocus
              maxLength={300}
              value={newTitle}
              onChange={(event) => setNewTitle(event.currentTarget.value)}
              className={fieldClassName}
              placeholder="مثلاً ارزیابی همکار"
            />
          </label>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              disabled={createMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {createMutation.isPending ? "در حال ایجاد..." : "ایجاد پیش‌نویس"}
            </Button>
          </div>
        </form>
      </Modal>
    </CompanyAdminPage>
  );
}

function TemplateMaster({
  relationship,
  templates,
  selectedTemplateId,
  isLoading,
  error,
  onCreate,
  onSelect,
}: {
  relationship: EvaluationFormRelationship;
  templates: EvaluationFormTemplate[];
  selectedTemplateId: string;
  isLoading: boolean;
  error: unknown;
  onCreate: () => void;
  onSelect: (templateId: string) => void;
}) {
  return (
    <section className="space-y-4 p-4 sm:p-5" dir="rtl">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-text-primary">قالب‌ها</h2>
          <p className="mt-1 text-xs text-text-secondary">
            {relationships.find((item) => item.value === relationship)?.label}
          </p>
        </div>
        <Button
          type="button"
          onClick={onCreate}
          className="h-10 rounded-xl bg-primary px-3 text-sm font-semibold text-white hover:bg-primary/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          قالب جدید
        </Button>
      </div>
      {isLoading ? (
        <TemplateLoading />
      ) : error ? (
        <TemplateError error={error} />
      ) : templates.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center">
          <FileQuestion className="mx-auto size-7 text-text-secondary" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-text-primary">
            هنوز قالبی برای این رابطه وجود ندارد.
          </p>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            یک پیش‌نویس بسازید، سؤال‌ها را اضافه کنید و سپس آن را منتشر کنید.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {templates.map((template) => (
            <li key={template.id}>
              <Button
                type="button"
                onClick={() => onSelect(template.id)}
                aria-current={
                  selectedTemplateId === template.id ? "true" : undefined
                }
                className={`w-full rounded-xl border p-3 text-right ${
                  selectedTemplateId === template.id
                    ? "border-primary/40 bg-primary-light/30"
                    : "border-border bg-surface hover:bg-background"
                }`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-text-primary">
                      {template.title}
                    </span>
                    <span className="mt-1 block text-xs text-text-secondary">
                      {toFarsiNumber(String(template.questionCount ?? template.questions?.length ?? 0))} سؤال
                      {template.version
                        ? ` · نسخهٔ ${toFarsiNumber(String(template.version))}`
                        : ""}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${templateStatusClass(template.status)}`}
                  >
                    {templateStatusLabel(template.status)}
                  </span>
                </span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function TemplateEditor({
  companyId,
  template,
  onBack,
}: {
  companyId: string;
  template: EvaluationFormTemplate;
  onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(template.title);
  const [questions, setQuestions] = useState<QuestionDraft[]>(
    () => (template.questions ?? []).map(toQuestionDraft),
  );
  const [isPublishConfirmationOpen, setIsPublishConfirmationOpen] =
    useState(false);
  const canEdit = template.status === "DRAFT";
  const titleIsDirty = title.trim() !== template.title;
  const questionsAreDirty = questionSetIsDirty(
    questions,
    template.questions ?? [],
  );

  const invalidateTemplateData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "templates"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "cycles"],
      }),
    ]);
  };

  const saveTitleMutation = useMutation({
    mutationFn: () =>
      updateEvaluationFormTemplate(companyId, template.id, {
        title: title.trim(),
      }),
    onSuccess: async (updated) => {
      setTitle(updated.title);
      toast.success("عنوان قالب ذخیره شد.");
      await invalidateTemplateData();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ذخیرهٔ عنوان قالب انجام نشد.")),
  });
  const saveQuestionsMutation = useMutation({
    mutationFn: () => {
      const validationMessage = validateQuestions(questions);
      if (validationMessage) {
        throw new Error(validationMessage);
      }
      return replaceEvaluationFormQuestions(
        companyId,
        template.id,
        questions.map(questionInput),
      );
    },
    onSuccess: async (updated) => {
      setQuestions((updated.questions ?? []).map(toQuestionDraft));
      toast.success("سؤال‌های قالب ذخیره شدند.");
      await invalidateTemplateData();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ذخیرهٔ سؤال‌ها انجام نشد.")),
  });
  const publishMutation = useMutation({
    mutationFn: () => publishEvaluationFormTemplate(companyId, template.id),
    onSuccess: async () => {
      setIsPublishConfirmationOpen(false);
      toast.success("قالب منتشر شد.");
      await invalidateTemplateData();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "انتشار قالب انجام نشد.")),
  });

  const updateQuestion = (
    clientKey: string,
    update: (question: QuestionDraft) => QuestionDraft,
  ) => {
    setQuestions((current) =>
      current.map((question) =>
        question.clientKey === clientKey ? update(question) : question,
      ),
    );
  };

  const questionSaveError = useMemo(
    () => validateQuestions(questions),
    [questions],
  );

  return (
    <section className="space-y-5 p-4 sm:p-6" dir="rtl">
      <Button
        type="button"
        onClick={onBack}
        className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-text-secondary hover:bg-background lg:hidden"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        بازگشت به فهرست قالب‌ها
      </Button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-text-primary">{template.title}</h2>
          <p className="mt-1 text-xs text-text-secondary">
            {relationships.find((item) => item.value === template.relationship)?.label}
            {template.version
              ? ` · نسخهٔ ${toFarsiNumber(String(template.version))}`
              : ""}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${templateStatusClass(template.status)}`}
        >
          {templateStatusLabel(template.status)}
        </span>
      </div>

      {canEdit ? (
        <>
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-56 flex-1 text-sm font-semibold text-text-primary">
                عنوان قالب
                <Input
                  value={title}
                  maxLength={300}
                  onChange={(event) => setTitle(event.currentTarget.value)}
                  className={fieldClassName}
                />
              </label>
              <Button
                type="button"
                onClick={() => saveTitleMutation.mutate()}
                disabled={
                  !title.trim() ||
                  !titleIsDirty ||
                  saveTitleMutation.isPending
                }
                className="h-10 rounded-xl border border-primary/30 px-4 text-sm font-semibold text-primary hover:bg-primary-light/30 disabled:opacity-40"
              >
                {saveTitleMutation.isPending ? "در حال ذخیره..." : "ذخیرهٔ عنوان"}
              </Button>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-text-primary">سؤال‌های قالب</h3>
                <p className="mt-1 text-xs text-text-secondary">
                  ترتیب سؤال‌ها با ترتیب این فهرست ذخیره می‌شود.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => setQuestions((current) => [...current, newQuestion()])}
                disabled={questions.length >= 200}
                className="h-9 rounded-lg border border-border px-3 text-xs font-semibold text-text-primary hover:bg-background disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden="true" />
                افزودن سؤال
              </Button>
            </div>

            {questions.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-secondary">
                برای انتشار قالب، حداقل یک سؤال اضافه کنید.
              </div>
            ) : (
              <ol className="mt-4 space-y-4">
                {questions.map((question, index) => (
                  <QuestionEditor
                    key={question.clientKey}
                    question={question}
                    index={index}
                    count={questions.length}
                    onChange={(update) =>
                      updateQuestion(question.clientKey, update)
                    }
                    onMove={(direction) =>
                      setQuestions((current) =>
                        moveQuestion(current, index, direction),
                      )
                    }
                    onRemove={() =>
                      setQuestions((current) =>
                        current.filter(
                          (item) => item.clientKey !== question.clientKey,
                        ),
                      )
                    }
                  />
                ))}
              </ol>
            )}

            {questionSaveError ? (
              <p className="mt-4 text-xs leading-5 text-danger" role="status">
                {questionSaveError}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-border pt-4">
              <Button
                type="button"
                onClick={() => saveQuestionsMutation.mutate()}
                disabled={
                  !questionsAreDirty ||
                  Boolean(questionSaveError) ||
                  saveQuestionsMutation.isPending ||
                  publishMutation.isPending
                }
                className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saveQuestionsMutation.isPending
                  ? "در حال ذخیره..."
                  : "ذخیرهٔ سؤال‌ها"}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (titleIsDirty || questionsAreDirty) {
                    toast.error(
                      "پیش از انتشار، ابتدا عنوان و سؤال‌های تغییرکرده را ذخیره کنید.",
                    );
                    return;
                  }
                  setIsPublishConfirmationOpen(true);
                }}
                disabled={
                  !questions.length ||
                  Boolean(questionSaveError) ||
                  publishMutation.isPending ||
                  saveQuestionsMutation.isPending ||
                  saveTitleMutation.isPending
                }
                className="h-10 rounded-xl border border-success/30 px-4 text-sm font-semibold text-success hover:bg-success/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {publishMutation.isPending ? "در حال انتشار..." : "انتشار قالب"}
              </Button>
            </div>
          </section>
        </>
      ) : (
        <PublishedTemplateView template={template} />
      )}

      <Modal
        isOpen={isPublishConfirmationOpen}
        title="انتشار قالب"
        description="پس از انتشار، قالب فعلی برای این رابطه فعال می‌شود و قالب منتشرشدهٔ قبلی به‌صورت خودکار آرشیو خواهد شد."
        onClose={() => setIsPublishConfirmationOpen(false)}
        closeDisabled={publishMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setIsPublishConfirmationOpen(false)}
              disabled={publishMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => publishMutation.mutate()}
              disabled={publishMutation.isPending}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              تأیید و انتشار
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          قالب «{template.title}» با {toFarsiNumber(String(template.questions?.length ?? 0))} سؤال برای رابطهٔ{" "}
          {relationships.find((item) => item.value === template.relationship)?.label} منتشر می‌شود.
        </p>
      </Modal>
    </section>
  );
}

function QuestionEditor({
  question,
  index,
  count,
  onChange,
  onMove,
  onRemove,
}: {
  question: QuestionDraft;
  index: number;
  count: number;
  onChange: (update: (question: QuestionDraft) => QuestionDraft) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  const changeType = (questionType: EvaluationFormQuestionType) => {
    const config: EvaluationFormQuestionConfig =
      questionType === "SINGLE_CHOICE" || questionType === "MULTIPLE_CHOICE"
        ? { options: [{ label: "" }, { label: "" }] }
        : questionType === "RATING_SCALE"
          ? { min: 1, max: 5 }
          : {};
    onChange((current) => ({ ...current, questionType, config }));
  };

  const options = question.config.options ?? [];

  return (
    <li className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-sm font-bold text-text-primary">
          سؤال {toFarsiNumber(String(index + 1))}
        </h4>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label="انتقال سؤال به بالا"
            className="size-8 rounded-lg border border-border text-text-secondary disabled:opacity-40"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === count - 1}
            aria-label="انتقال سؤال به پایین"
            className="size-8 rounded-lg border border-border text-text-secondary disabled:opacity-40"
          >
            <ArrowDown className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            onClick={onRemove}
            aria-label="حذف سؤال"
            className="size-8 rounded-lg border border-danger/30 text-danger hover:bg-danger/5"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-text-secondary">
          نوع سؤال
          <Select
            value={question.questionType}
            onChange={(event) =>
              changeType(event.currentTarget.value as EvaluationFormQuestionType)
            }
            className={fieldClassName}
          >
            {questionTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex items-end gap-2 pb-2 text-sm text-text-primary">
          <input
            type="checkbox"
            checked={question.required}
            onChange={(event) => {
              const required = event.currentTarget.checked;
              onChange((current) => ({
                ...current,
                required,
              }));
            }}
            className="size-4 accent-primary"
          />
          پاسخ اجباری است
        </label>
      </div>
      <label className="mt-3 block text-xs font-semibold text-text-secondary">
        متن سؤال
        <Textarea
          required
          maxLength={5000}
          value={question.prompt}
          onChange={(event) => {
            const prompt = event.currentTarget.value;
            onChange((current) => ({
              ...current,
              prompt,
            }));
          }}
          className={textAreaClassName}
          placeholder="سؤال را بنویسید"
        />
      </label>

      {question.questionType === "SINGLE_CHOICE" ||
      question.questionType === "MULTIPLE_CHOICE" ? (
        <fieldset className="mt-4 rounded-xl bg-background p-3">
          <legend className="px-1 text-xs font-semibold text-text-secondary">
            گزینه‌ها
          </legend>
          <div className="space-y-2">
            {options.map((option, optionIndex) => (
              <div
                key={option.id ?? `${question.clientKey}-option-${optionIndex}`}
                className="flex items-center gap-2"
              >
                <Input
                  required
                  maxLength={120}
                  value={option.label}
                  onChange={(event) => {
                    const label = event.currentTarget.value;
                    onChange((current) => ({
                      ...current,
                      config: {
                        ...current.config,
                        options: (current.config.options ?? []).map(
                          (currentOption, currentIndex) =>
                            currentIndex === optionIndex
                              ? {
                                  ...currentOption,
                                  label,
                                }
                              : currentOption,
                        ),
                      },
                    }));
                  }}
                  className={fieldClassName}
                  aria-label={`متن گزینهٔ ${optionIndex + 1}`}
                  placeholder={`گزینهٔ ${toFarsiNumber(String(optionIndex + 1))}`}
                />
                <Button
                  type="button"
                  onClick={() =>
                    onChange((current) => ({
                      ...current,
                      config: {
                        ...current.config,
                        options: (current.config.options ?? []).filter(
                          (_, currentIndex) => currentIndex !== optionIndex,
                        ),
                      },
                    }))
                  }
                  disabled={options.length <= 2}
                  aria-label="حذف گزینه"
                  className="size-9 shrink-0 rounded-lg border border-danger/30 text-danger disabled:opacity-40"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
          <Button
            type="button"
            onClick={() =>
              onChange((current) => ({
                ...current,
                config: {
                  ...current.config,
                  options: [...(current.config.options ?? []), { label: "" }],
                },
              }))
            }
            className="mt-3 h-8 rounded-lg border border-border px-3 text-xs font-medium text-text-secondary"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            افزودن گزینه
          </Button>
        </fieldset>
      ) : null}

      {question.questionType === "RATING_SCALE" ? (
        <fieldset className="mt-4 grid gap-3 rounded-xl bg-background p-3 sm:grid-cols-2">
          <legend className="px-1 text-xs font-semibold text-text-secondary">
            تنظیم مقیاس امتیاز
          </legend>
          <label className="text-xs font-semibold text-text-secondary">
            حداقل امتیاز
            <Input
              type="number"
              step="1"
              value={question.config.min ?? ""}
              onChange={(event) => {
                const rawValue = event.currentTarget.value;
                onChange((current) => ({
                  ...current,
                  config: {
                    ...current.config,
                    min: rawValue ? Number(rawValue) : undefined,
                  },
                }));
              }}
              className={fieldClassName}
            />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            حداکثر امتیاز
            <Input
              type="number"
              step="1"
              value={question.config.max ?? ""}
              onChange={(event) => {
                const rawValue = event.currentTarget.value;
                onChange((current) => ({
                  ...current,
                  config: {
                    ...current.config,
                    max: rawValue ? Number(rawValue) : undefined,
                  },
                }));
              }}
              className={fieldClassName}
            />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            برچسب حداقل (اختیاری)
            <Input
              maxLength={120}
              value={question.config.minLabel ?? ""}
              onChange={(event) => {
                const minLabel = event.currentTarget.value;
                onChange((current) => ({
                  ...current,
                  config: {
                    ...current.config,
                    minLabel,
                  },
                }));
              }}
              className={fieldClassName}
            />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            برچسب حداکثر (اختیاری)
            <Input
              maxLength={120}
              value={question.config.maxLabel ?? ""}
              onChange={(event) => {
                const maxLabel = event.currentTarget.value;
                onChange((current) => ({
                  ...current,
                  config: {
                    ...current.config,
                    maxLabel,
                  },
                }));
              }}
              className={fieldClassName}
            />
          </label>
        </fieldset>
      ) : null}
    </li>
  );
}

function PublishedTemplateView({
  template,
}: {
  template: EvaluationFormTemplate;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <p className="rounded-xl border border-primary/20 bg-primary-light/20 p-3 text-sm leading-6 text-text-primary">
        این قالب منتشر شده و برای حفظ snapshotهای دوره‌های فعال، فقط‌خواندنی است.
      </p>
      <ol className="mt-4 space-y-3">
        {(template.questions ?? []).map((question, index) => (
          <li
            key={question.id ?? index}
            className="rounded-xl border border-border p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-text-primary">
                {toFarsiNumber(String(index + 1))}. {question.prompt}
              </p>
              <span className="text-xs text-text-secondary">
                {questionTypes.find(
                  (type) => type.value === question.questionType,
                )?.label}
                {question.required ? " · اجباری" : " · اختیاری"}
              </span>
            </div>
            {question.config.options?.length ? (
              <p className="mt-2 text-sm text-text-secondary">
                {question.config.options.map((option) => option.label).join("، ")}
              </p>
            ) : null}
            {question.questionType === "RATING_SCALE" ? (
              <p className="mt-2 text-sm text-text-secondary">
                بازهٔ {toFarsiNumber(String(question.config.min ?? 1))} تا{" "}
                {toFarsiNumber(String(question.config.max ?? 5))}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function TemplateLoading() {
  return (
    <div
      className="flex min-h-48 items-center justify-center gap-2 p-8 text-sm text-text-secondary"
      role="status"
    >
      <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" />
      در حال دریافت قالب...
    </div>
  );
}

function moveQuestion(
  questions: QuestionDraft[],
  index: number,
  direction: -1 | 1,
) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= questions.length) {
    return questions;
  }
  const nextQuestions = [...questions];
  [nextQuestions[index], nextQuestions[nextIndex]] = [
    nextQuestions[nextIndex],
    nextQuestions[index],
  ];
  return nextQuestions;
}
