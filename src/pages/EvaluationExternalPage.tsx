import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Check, LoaderCircle, ShieldCheck } from "lucide-react";
import { useParams } from "react-router";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { Textarea } from "../components/ui/Textarea";
import {
  getExternalEvaluationFinalForm,
  patchExternalEvaluationFinalForm,
  submitExternalEvaluationFinalForm,
  type EvaluationFormQuestion,
} from "../evaluation/api";
import { coerceChoiceOptions } from "../components/evaluation/EvaluationSelfAssessmentQuestions";

const SESSION_TOKEN_KEY = "hr.evaluation.externalToken";

function readExternalToken() {
  if (typeof window === "undefined") return "";
  const queryToken = new URLSearchParams(window.location.search).get("token");
  if (queryToken?.trim()) return queryToken.trim();

  const hashValue = window.location.hash.replace(/^#/, "").replace(/^\?/, "");
  const hashToken = new URLSearchParams(hashValue).get("token");
  if (hashToken?.trim()) return hashToken.trim();

  return window.sessionStorage.getItem(SESSION_TOKEN_KEY)?.trim() ?? "";
}

function storeExternalToken(token: string) {
  if (!token) return;
  window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
}

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function EvaluationExternalPage() {
  const { assignmentId = "" } = useParams();
  const [token] = useState(() => readExternalToken());
  const [responses, setResponses] = useState<Record<string, unknown>>({});
  const [isSubmitConfirmationOpen, setIsSubmitConfirmationOpen] =
    useState(false);

  if (token) {
    storeExternalToken(token);
  }

  const formQuery = useQuery({
    queryKey: ["evaluation-external", assignmentId, token],
    enabled: Boolean(assignmentId && token),
    queryFn: () => getExternalEvaluationFinalForm(assignmentId, token),
  });

  const effectiveResponses = useMemo(
    () => ({
      ...(formQuery.data?.finalForm?.responses ?? {}),
      ...responses,
    }),
    [formQuery.data, responses],
  );

  const saveMutation = useMutation({
    mutationFn: (nextResponses: Record<string, unknown>) =>
      patchExternalEvaluationFinalForm(
        assignmentId,
        token,
        nextResponses,
      ),
    onSuccess: (result) => {
      setResponses(result.finalForm.responses ?? {});
      toast.success("پیش‌نویس فرم ذخیره شد.");
    },
    onError: (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        toast.error("لینک منقضی یا نامعتبر است.");
        return;
      }
      toast.error("ذخیرهٔ پاسخ‌ها انجام نشد.");
    },
  });

  const submitMutation = useMutation({
    mutationFn: (nextResponses: Record<string, unknown>) =>
      submitExternalEvaluationFinalForm(
        assignmentId,
        token,
        nextResponses,
      ),
    onSuccess: (result) => {
      setResponses(result.finalForm.responses ?? {});
      setIsSubmitConfirmationOpen(false);
      toast.success("فرم نهایی با موفقیت ارسال شد.");
    },
    onError: (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        toast.error("لینک منقضی یا نامعتبر است.");
        return;
      }
      toast.error("ارسال فرم نهایی انجام نشد.");
    },
  });

  if (!token) {
    return (
      <main
        className="min-h-screen bg-background px-4 py-10 text-right"
        dir="rtl"
      >
        <ExternalShell>
          <ExternalError
            title="لینک دسترسی یافت نشد"
            message="لینک دعوت باید شامل توکن دسترسی باشد."
          />
        </ExternalShell>
      </main>
    );
  }

  if (formQuery.isLoading) {
    return (
      <main
        className="min-h-screen bg-background px-4 py-10"
        dir="rtl"
        role="status"
      >
        <ExternalShell>
          <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-text-secondary">
            <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" />
            در حال بارگذاری فرم نهایی...
          </div>
        </ExternalShell>
      </main>
    );
  }

  if (formQuery.error) {
    const status = axios.isAxiosError(formQuery.error)
      ? formQuery.error.response?.status
      : undefined;
    return (
      <main
        className="min-h-screen bg-background px-4 py-10"
        dir="rtl"
      >
        <ExternalShell>
          {status === 401 ? (
            <ExternalError
              title="لینک منقضی یا نامعتبر"
              message="دسترسی شما لغو شده یا تاریخ اعتبار آن تمام شده است."
            />
          ) : (
            <ExternalError
              title="دسترسی فرم نهایی ممکن نیست"
              message="لطفاً اتصال خود را بررسی کنید و دوباره تلاش کنید."
            />
          )}
        </ExternalShell>
      </main>
    );
  }

  const externalContext = formQuery.data;
  const form = externalContext?.finalForm;
  if (!externalContext || !form) {
    return (
      <main
        className="min-h-screen bg-background px-4 py-10"
        dir="rtl"
      >
        <ExternalShell>
          <ExternalError
            title="فرم نهایی آماده نیست"
            message="فرم نهایی هنوز برای این تخصیص ایجاد نشده یا فاز نهایی فعال نیست."
          />
        </ExternalShell>
      </main>
    );
  }

  const questions = form.formSchema?.questions ?? [];
  const submitted = form.status === "SUBMITTED";
  const missingRequired = questions.some((question) => {
    if (!question.required) return false;
    const value = effectiveResponses[question.id ?? ""];
    if (question.questionType === "TEXT") return !String(value ?? "").trim();
    if (question.questionType === "MULTIPLE_CHOICE") {
      return !Array.isArray(value) || value.length === 0;
    }
    return value === null || value === undefined || value === "";
  });

  return (
    <main
      className="min-h-screen bg-background px-3 py-6 sm:px-6 sm:py-10"
      dir="rtl"
    >
      <ExternalShell>
        <header className="mb-5 flex items-start gap-3 border-b border-border pb-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-primary">
              ارزیابی
            </p>
            <h1 className="mt-1 text-lg font-bold text-text-primary">
              {form.formSchema?.title ?? "فرم ارزیابی نهایی"}
            </h1>
            <p className="mt-1 text-xs text-text-secondary">
              ارزیاب مهمان: {externalContext.externalContact.displayName}
            </p>
          </div>
        </header>

        {submitted ? (
          <section
            className="rounded-xl border border-success/30 bg-success/5 p-4"
            role="status"
          >
            <div className="flex items-center gap-2 text-success">
              <Check className="size-5" aria-hidden="true" />
              <h2 className="font-bold">فرم نهایی ارسال شد</h2>
            </div>
            <p className="mt-2 text-xs text-text-secondary">
              تاریخ ارسال: {formatDate(form.submittedAt)}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              پاسخ‌ها پس از ارسال قفل شده‌اند.
            </p>
          </section>
        ) : null}

        {questions.length ? (
          <ol className="mt-5 space-y-3">
            {questions.map((question, index) => (
              <ExternalQuestion
                key={question.id ?? `${index}`}
                question={question}
                index={index}
                value={effectiveResponses[question.id ?? ""]}
                submitted={submitted}
                onChange={(value) => {
                  if (!question.id) return;
                  setResponses((current) => ({
                    ...current,
                    [question.id as string]: value,
                  }));
                }}
              />
            ))}
          </ol>
        ) : (
          <p className="mt-5 rounded-xl border border-danger/20 bg-danger/5 p-4 text-sm text-danger">
            فرم نهایی بدون سؤال است.
          </p>
        )}

        {!submitted ? (
          <>
            {missingRequired ? (
              <p className="mt-4 text-xs text-danger" role="status">
                پاسخ تمام سؤال‌های الزامی برای ارسال لازم است.
              </p>
            ) : null}
            <div className="mt-5 flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                onClick={() =>
                  saveMutation.mutate(effectiveResponses)
                }
                disabled={saveMutation.isPending || submitMutation.isPending}
                className="h-11 rounded-xl border border-border px-4 text-sm font-semibold text-text-primary disabled:opacity-50"
              >
                ذخیرهٔ پیش‌نویس
              </Button>
              <Button
                type="button"
                onClick={() => setIsSubmitConfirmationOpen(true)}
                disabled={
                  submitMutation.isPending ||
                  saveMutation.isPending ||
                  missingRequired ||
                  questions.length === 0
                }
                className="h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                ارسال فرم نهایی
              </Button>
            </div>
          </>
        ) : null}
      </ExternalShell>

      <Modal
        isOpen={isSubmitConfirmationOpen}
        title="تأیید ارسال"
        description="پس از ارسال، پاسخ‌ها قابل ویرایش نیستند."
        onClose={() => setIsSubmitConfirmationOpen(false)}
        closeDisabled={submitMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setIsSubmitConfirmationOpen(false)}
              disabled={submitMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() =>
                submitMutation.mutate(effectiveResponses)
              }
              disabled={submitMutation.isPending}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              تأیید و ارسال
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          ارسال نهایی را تأیید می‌کنید؟ این پاسخ‌ها برای ارزیابی نهایی ثبت می‌شوند.
        </p>
      </Modal>
    </main>
  );
}

function ExternalShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
      {children}
    </div>
  );
}

function ExternalError({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <section
      className="rounded-xl border border-danger/30 bg-danger/5 p-5 text-center"
      role="alert"
    >
      <h1 className="font-bold text-danger">{title}</h1>
      <p className="mt-2 text-sm leading-6 text-text-secondary">
        {message}
      </p>
    </section>
  );
}

function ExternalQuestion({
  question,
  index,
  value,
  submitted,
  onChange,
}: {
  question: EvaluationFormQuestion;
  index: number;
  value: unknown;
  submitted: boolean;
  onChange: (value: unknown) => void;
}) {
  return (
    <li className="rounded-xl border border-border p-4">
      <p className="text-sm font-semibold leading-6 text-text-primary">
        <span className="ml-2 text-primary">
          {new Intl.NumberFormat("fa-IR").format(index + 1)}.
        </span>
        {question.prompt}
        {question.required ? (
          <span className="mr-1 text-danger" aria-label="الزامی"> *</span>
        ) : null}
      </p>

      {submitted ? (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
          {formatExternalAnswer(question, value)}
        </p>
      ) : question.questionType === "TEXT" ? (
        <Textarea
          value={typeof value === "string" ? value : ""}
          maxLength={5000}
          onChange={(event) => onChange(event.currentTarget.value)}
          className="mt-3 min-h-24 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary"
        />
      ) : question.questionType === "YES_NO" ? (
        <div className="mt-3 flex gap-2">
          {[
            { value: true, label: "بله" },
            { value: false, label: "خیر" },
          ].map((option) => (
            <button
              key={String(option.value)}
              type="button"
              onClick={() => onChange(option.value)}
              className={`h-9 rounded-lg border px-4 text-sm ${
                value === option.value
                  ? "border-primary bg-primary/10 font-semibold text-primary"
                  : "border-border text-text-secondary"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : question.questionType === "SINGLE_CHOICE" ? (
        <div className="mt-3 space-y-2">
          {coerceChoiceOptions(question.config.options).map((option) => (
            <label
              key={option.id ?? option.label}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <input
                type="radio"
                checked={value === option.id}
                onChange={() => onChange(option.id)}
              />
              {option.label}
            </label>
          ))}
        </div>
      ) : question.questionType === "MULTIPLE_CHOICE" ? (
        <div className="mt-3 space-y-2">
          {coerceChoiceOptions(question.config.options).map((option) => (
            <label
              key={option.id ?? option.label}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                checked={
                  Boolean(
                    Array.isArray(value) &&
                    option.id &&
                    value.includes(option.id),
                  )
                }
                onChange={(event) => {
                  if (!option.id) return;
                  const selected = Array.isArray(value)
                    ? value.filter((item): item is string =>
                        typeof item === "string",
                      )
                    : [];
                  onChange(
                    event.currentTarget.checked
                      ? [...selected, option.id]
                      : selected.filter((id) => id !== option.id),
                  );
                }}
              />
              {option.label}
            </label>
          ))}
        </div>
      ) : question.questionType === "RATING_SCALE" ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {Array.from(
            {
              length:
                (question.config.max ?? 5) -
                (question.config.min ?? 1) +
                1,
            },
            (_, index) => (question.config.min ?? 1) + index,
          ).map((score) => (
            <button
              key={score}
              type="button"
              onClick={() => onChange(score)}
              className={`flex size-10 items-center justify-center rounded-lg border text-sm font-bold ${
                value === score
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-background text-text-primary"
              }`}
            >
              {new Intl.NumberFormat("fa-IR").format(score)}
            </button>
          ))}
        </div>
      ) : null}
    </li>
  );
}

function formatExternalAnswer(
  question: EvaluationFormQuestion,
  value: unknown,
) {
  if (value === null || value === undefined || value === "") {
    return "پاسخ ثبت نشده است.";
  }
  if (question.questionType === "YES_NO") {
    return value === true ? "بله" : "خیر";
  }
  if (question.questionType === "SINGLE_CHOICE") {
    return (
      coerceChoiceOptions(question.config.options).find(
        (option) => option.id === value,
      )?.label ?? String(value)
    );
  }
  if (question.questionType === "MULTIPLE_CHOICE") {
    const selected = Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
    return (
      coerceChoiceOptions(question.config.options)
        .filter((option) => selected.includes(option.id))
        .map((option) => option.label)
        .join("، ") || "پاسخ ثبت نشده است."
    );
  }
  if (question.questionType === "RATING_SCALE") {
    return `امتیاز ${new Intl.NumberFormat("fa-IR").format(Number(value))}`;
  }
  return String(value);
}
