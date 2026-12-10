import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import {
  rowActionButtonClassName,
  rowActionButtonDangerClassName,
} from "../ui/tableStyles";
import { Modal } from "../ui/Modal";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { CompetencyLevelForm } from "./CompetencyLevelForm";
import type {
  CompetencyLevel,
  CompetencyLevelFormValues,
  CompetencyLevelPayload,
} from "./CompetencyLevelForm";

type LevelsResponse = {
  success: true;
  message: string;
  data: CompetencyLevel[];
};

type ActiveLevelForm =
  | { mode: "create" }
  | { mode: "edit"; level: CompetencyLevel };

const emptyValues: CompetencyLevelFormValues = {
  level: "",
  title: "",
  description: "",
  behavioralIndicators: [],
  legacyBehavioralIndicators: null,
  hasLegacyBehavioralIndicators: false,
  preserveOriginalBehavioralIndicators: true,
};

function isStringIndicatorList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((indicator) => typeof indicator === "string")
  );
}

function toFormValues(level: CompetencyLevel): CompetencyLevelFormValues {
  const stringIndicators = isStringIndicatorList(level.behavioralIndicators);
  const hasLegacyBehavioralIndicators =
    level.behavioralIndicators != null && !stringIndicators;

  return {
    level: String(level.level),
    title: level.title,
    description: level.description ?? "",
    behavioralIndicators: isStringIndicatorList(level.behavioralIndicators)
      ? level.behavioralIndicators
      : [],
    legacyBehavioralIndicators: level.behavioralIndicators,
    hasLegacyBehavioralIndicators,
    preserveOriginalBehavioralIndicators: true,
  };
}

export function CompetencyLevelsPanel({
  competencyId,
  competencyName,
}: {
  competencyId: string;
  competencyName: string;
}) {
  const [levels, setLevels] = useState<CompetencyLevel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [operationError, setOperationError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [activeForm, setActiveForm] = useState<ActiveLevelForm | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [levelToDelete, setLevelToDelete] =
    useState<CompetencyLevel | null>(null);

  useEffect(() => {
    let isMounted = true;

    api
      .get<LevelsResponse>(
        `/company/competencies/${encodeURIComponent(competencyId)}/levels`,
      )
      .then(({ data }) => {
        if (isMounted) {
          setLevels(data.data);
          setLoadError("");
        }
      })
      .catch((error: unknown) => {
        if (isMounted) {
          setLoadError(
            getApiErrorMessage(error, "دریافت سطوح شایستگی انجام نشد."),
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
  }, [competencyId, loadAttempt]);

  const refreshLevels = () => {
    setLoadError("");
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  };

  const saveLevel = async (payload: CompetencyLevelPayload) => {
    if (activeForm?.mode === "edit") {
      await api.patch(
        `/company/competencies/${encodeURIComponent(competencyId)}/levels/${encodeURIComponent(activeForm.level.id)}`,
        payload,
      );
      toast.success("سطح شایستگی ویرایش شد.");
    } else {
      await api.post(
        `/company/competencies/${encodeURIComponent(competencyId)}/levels`,
        payload,
      );
      toast.success("سطح شایستگی ایجاد شد.");
    }

    setOperationError("");
    setActiveForm(null);
    refreshLevels();
  };

  const deleteLevel = async () => {
    if (!levelToDelete) {
      return;
    }

    const level = levelToDelete;
    setDeletingId(level.id);
    setOperationError("");
    setActiveForm(null);

    try {
      await api.delete(
        `/company/competencies/${encodeURIComponent(competencyId)}/levels/${encodeURIComponent(level.id)}`,
      );
      toast.success("سطح شایستگی حذف شد.");
      setLevelToDelete(null);
      refreshLevels();
    } catch (error) {
      setOperationError(
        getApiErrorMessage(error, "حذف سطح شایستگی انجام نشد."),
      );
    } finally {
      setDeletingId(null);
    }
  };

  const startCreate = () => {
    setOperationError("");
    setActiveForm({ mode: "create" });
  };

  const startEdit = (level: CompetencyLevel) => {
    setOperationError("");
    setActiveForm({ mode: "edit", level });
  };

  const initialValues =
    activeForm?.mode === "edit" ? toFormValues(activeForm.level) : emptyValues;

  return (
    <section className="mt-4 space-y-4 rounded-2xl border border-primary/20 bg-primary-light/10 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-text-primary">
            سطوح شایستگی: {competencyName}
          </h4>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            سطح‌های تکراری مجاز نیستند؛ سطح‌های استفاده‌شده قابل حذف نیستند.
          </p>
        </div>
        <Button
          type="button"
          onClick={startCreate}
          className="flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:bg-primary/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن سطح
        </Button>
      </div>

      {operationError && (
        <p
          className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm leading-6 text-danger"
          role="alert"
        >
          {operationError}
        </p>
      )}
      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2">
          <p className="text-sm text-danger" role="alert">
            {loadError}
          </p>
        </div>
      )}

      {activeForm ? (
        <Modal
          isOpen
          size="lg"
          title={activeForm.mode === "edit" ? "ویرایش سطح" : "افزودن سطح"}
          description="شماره و عنوان سطح الزامی است. سطح‌های تکراری مجاز نیستند."
          onClose={() => setActiveForm(null)}
        >
          <CompetencyLevelForm
            key={
              activeForm.mode === "edit"
                ? activeForm.level.id
                : `new-${competencyId}`
            }
            initialValues={initialValues}
            isEditing={activeForm.mode === "edit"}
            inModal
            onCancel={() => setActiveForm(null)}
            onSubmit={saveLevel}
          />
        </Modal>
      ) : null}

      {isLoading ? (
        <div
          className="flex items-center justify-center gap-2 rounded-xl bg-surface p-6 text-sm text-text-secondary"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال دریافت سطح‌ها...
        </div>
      ) : loadError ? null : levels.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-surface p-5 text-center text-sm text-text-secondary">
          هنوز سطحی برای این شایستگی تعریف نشده است.
        </p>
      ) : (
        <ol className="space-y-3">
          {levels.map((level) => (
            <li
              key={level.id}
              className="rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex size-7 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary">
                      {toFarsiNumber(level.level)}
                    </span>
                    <h5 className="text-sm font-bold text-text-primary">
                      {level.title}
                    </h5>
                  </div>
                  {level.description && (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                      {level.description}
                    </p>
                  )}
                  {Array.isArray(level.behavioralIndicators) &&
                    level.behavioralIndicators.every(
                      (indicator) => typeof indicator === "string",
                    ) &&
                    level.behavioralIndicators.length > 0 && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs font-medium text-primary">
                        مشاهده شاخص‌های رفتاری
                      </summary>
                      <ul className="mt-2 list-inside list-disc space-y-1 rounded-lg bg-background p-3 text-sm leading-6 text-text-secondary">
                        {level.behavioralIndicators.map((indicator, index) => (
                          <li key={`${level.id}-indicator-${index}`}>
                            {indicator}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                  {level.behavioralIndicators != null &&
                    !(
                      Array.isArray(level.behavioralIndicators) &&
                      level.behavioralIndicators.every(
                        (indicator) => typeof indicator === "string",
                      )
                    ) && (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-xs font-medium text-primary">
                          مشاهدهٔ شاخص‌های قدیمی
                        </summary>
                        <pre
                          dir="ltr"
                          className="mt-2 overflow-x-auto rounded-lg bg-background p-3 text-xs leading-5 text-text-secondary"
                        >
                          {toFarsiNumber(
                            JSON.stringify(level.behavioralIndicators, null, 2),
                          )}
                        </pre>
                      </details>
                    )}
                </div>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    onClick={() => startEdit(level)}
                    className={rowActionButtonClassName}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                    ویرایش
                  </Button>
                  <Button
                    type="button"
                    disabled={deletingId === level.id}
                    onClick={() => {
                      setOperationError("");
                      setLevelToDelete(level);
                    }}
                    className={rowActionButtonDangerClassName}
                  >
                    {deletingId === level.id ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Trash2 className="size-4" aria-hidden="true" />
                    )}
                    حذف
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      <Modal
        isOpen={levelToDelete !== null}
        title="حذف سطح شایستگی"
        description="این عملیات قابل بازگشت نیست."
        onClose={() => {
          setLevelToDelete(null);
          setOperationError("");
        }}
        closeDisabled={deletingId !== null}
        footer={
          <>
            <Button
              type="button"
              onClick={() => {
                setLevelToDelete(null);
                setOperationError("");
              }}
              disabled={deletingId !== null}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => void deleteLevel()}
              disabled={!levelToDelete || deletingId !== null}
              className="h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {deletingId !== null ? "در حال حذف..." : "حذف"}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          سطح «{levelToDelete?.title}» از شایستگی «{competencyName}» حذف شود؟
          اگر در بخش دیگری استفاده شده باشد، Backend اجازهٔ حذف نمی‌دهد.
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
