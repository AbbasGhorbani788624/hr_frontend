import { useState, type FormEvent } from "react";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  personPerformanceQueryKey,
  personPerformanceQueryOptions,
} from "./personProfileQuery";
import { Button } from "../ui/Button";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import { formatPersianDateRange } from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type PersonPerformance = {
  id: string;
  title: string;
  description: string | null;
  expectedResult: string | null;
  actualResult: string | null;
  selfScore: number | null;
  periodStart: string | null;
  periodEnd: string | null;
  evidenceFileId: string | null;
};

type PerformanceValues = {
  id: string | null;
  title: string;
  description: string;
  expectedResult: string;
  actualResult: string;
  selfScore: string;
  periodStart: string;
  periodEnd: string;
};

type PerformanceField = "title" | "selfScore" | "periodEnd";
type PerformanceErrors = Record<number, Partial<Record<PerformanceField, string>>>;

type PersonPerformanceProfile = {
  description: string | null;
  performances: PersonPerformance[];
};

type PerformanceResponse = {
  success: true;
  data: PersonPerformanceProfile;
  message: string;
};

const emptyPerformance: PerformanceValues = {
  id: null,
  title: "",
  description: "",
  expectedResult: "",
  actualResult: "",
  selfScore: "",
  periodStart: "",
  periodEnd: "",
};

const performanceTableColumns: ProfileTableColumn<PerformanceValues>[] = [
  { id: "title", header: "عنوان", render: (item) => item.title },
  {
    id: "expected",
    header: "نتیجهٔ مورد انتظار",
    render: (item) => item.expectedResult,
  },
  {
    id: "actual",
    header: "نتیجهٔ واقعی",
    render: (item) => item.actualResult,
  },
  { id: "score", header: "امتیاز", render: (item) => item.selfScore },
  {
    id: "period",
    header: "بازه",
    render: (item) =>
      formatPersianDateRange(item.periodStart, item.periodEnd),
  },
];

const fieldClassName =
  "mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary";

function toValues(item: PersonPerformance): PerformanceValues {
  return {
    id: item.id,
    title: item.title,
    description: item.description ?? "",
    expectedResult: item.expectedResult ?? "",
    actualResult: item.actualResult ?? "",
    selfScore: item.selfScore == null ? "" : String(item.selfScore),
    periodStart: item.periodStart ?? "",
    periodEnd: item.periodEnd ?? "",
  };
}

function toPayload(values: PerformanceValues) {
  const nullableText = (value: string) => value.trim() || null;

  return {
    title: values.title.trim(),
    description: nullableText(values.description),
    expectedResult: nullableText(values.expectedResult),
    actualResult: nullableText(values.actualResult),
    selfScore: values.selfScore ? Number(values.selfScore) : null,
    periodStart: values.periodStart || null,
    periodEnd: values.periodEnd || null,
  };
}

export function PersonPerformanceSection() {
  const queryClient = useQueryClient();
  const [descriptionDraft, setDescriptionDraft] = useState<string | null>(null);
  const [performancesDraft, setPerformancesDraft] = useState<
    PerformanceValues[] | null
  >(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [performanceErrors, setPerformanceErrors] =
    useState<PerformanceErrors>({});
  const profileQuery = useQuery(personPerformanceQueryOptions());
  const profile = profileQuery.data?.data ?? null;
  const description =
    descriptionDraft ?? profile?.description ?? "";
  const performances =
    performancesDraft ??
    profile?.performances.map(toValues) ??
    [];

  const clearFeedback = () => {
    setSaveError("");
  };

  const updatePerformance = (
    index: number,
    field: keyof PerformanceValues,
    value: string,
  ) => {
    setPerformancesDraft((current) =>
      (current ?? profile?.performances.map(toValues) ?? []).map(
        (item, itemIndex) =>
          itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
    setPerformanceErrors((current) => ({
      ...current,
      [index]: { ...current[index], [field]: undefined },
    }));
    clearFeedback();
  };

  const addPerformance = () => {
    setEditingIndex(performances.length);
    setPerformancesDraft((current) => [
      ...(current ?? profile?.performances.map(toValues) ?? []),
      { ...emptyPerformance },
    ]);
    clearFeedback();
  };

  const removePerformance = (index: number) => {
    setPerformancesDraft((current) =>
      (current ?? profile?.performances.map(toValues) ?? []).filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    );
    setEditingIndex((current) =>
      current === index
        ? null
        : current !== null && current > index
          ? current - 1
          : current,
    );
    clearFeedback();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();
    const nextErrors: PerformanceErrors = {};
    performances.forEach((item, index) => {
      const rowErrors: Partial<Record<PerformanceField, string>> = {};
      if (!item.title.trim()) {
        rowErrors.title = "عنوان عملکرد الزامی است.";
      }
      if (item.selfScore) {
        const score = Number(item.selfScore);
        if (!Number.isFinite(score) || score < 1 || score > 5) {
          rowErrors.selfScore = "امتیاز باید عددی بین ۱ تا ۵ باشد.";
        }
      }
      if (
        item.periodStart &&
        item.periodEnd &&
        item.periodEnd < item.periodStart
      ) {
        rowErrors.periodEnd = "پایان دوره نمی‌تواند قبل از شروع آن باشد.";
      }
      if (Object.keys(rowErrors).length > 0) {
        nextErrors[index] = rowErrors;
      }
    });
    setPerformanceErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setEditingIndex(Number(Object.keys(nextErrors)[0]));
      return;
    }

    setIsSaving(true);

    try {
      const { data } = await api.patch<PerformanceResponse>(
        "/me/profile/person/performance",
        {
          description: description.trim() || null,
          performances: performances.map(toPayload),
        },
      );
      queryClient.setQueryData(personPerformanceQueryKey, data);
      setDescriptionDraft(data.data.description ?? "");
      setPerformancesDraft(data.data.performances.map(toValues));
      setEditingIndex(null);
      setPerformanceErrors({});
      toast.success("اطلاعات عملکرد با موفقیت ذخیره شد.");
    } catch (error) {
      setSaveError(
        getApiErrorMessage(error, "ذخیره اطلاعات عملکرد انجام نشد."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (profileQuery.isLoading) {
    return (
      <div
        className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary"
        role="status"
      >
        در حال دریافت عملکرد شخصی...
      </div>
    );
  }

  if (profileQuery.error && !profileQuery.data) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-surface p-6">
        <p className="text-sm leading-6 text-danger" role="alert">
          {getApiErrorMessage(
            profileQuery.error,
            "دریافت اطلاعات عملکرد انجام نشد. دوباره تلاش کنید.",
          )}
        </p>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <form
      id="person-performance-form"
      className="space-y-5"
      onSubmit={(event) => void handleSubmit(event)}
    >
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-text-primary">
            عملکرد شخصی
          </h2>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            موارد عملکرد را ثبت کنید. حذف ردیف‌ها پس از ذخیره اعمال می‌شود.
          </p>
        </div>

        <label className="block text-sm font-medium text-text-primary">
          توضیحات کلی عملکرد
          <textarea
            maxLength={10000}
            rows={3}
            className={fieldClassName}
            value={description}
            onChange={(event) => {
              setDescriptionDraft(event.target.value);
              clearFeedback();
            }}
          />
        </label>
      </section>

      <ProfileItemsTable
        columns={performanceTableColumns}
        data={performances.filter((item) => item.id !== null)}
        emptyMessage="هنوز مورد عملکردی ثبت نشده است."
        onEdit={(item) =>
          setEditingIndex(performances.findIndex(({ id }) => id === item.id))
        }
        onDelete={(item) => {
          const index = performances.findIndex(({ id }) => id === item.id);
          if (index >= 0) removePerformance(index);
        }}
      />

      <div className="space-y-4">
        {performances.map((item, index) =>
          index === editingIndex ? (
            <section
              key={index}
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <h3 className="font-bold text-text-primary">
                  مورد عملکرد {toFarsiNumber(index + 1)}
                </h3>
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={() => removePerformance(index)}
                  aria-label={`حذف مورد عملکرد ${toFarsiNumber(index + 1)}`}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-danger hover:bg-danger/10 disabled:opacity-60"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  حذف
                </Button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-text-primary sm:col-span-2">
                  عنوان
                  <input
                    required
                    maxLength={255}
                    className={fieldClassName}
                    value={item.title}
                    aria-invalid={Boolean(performanceErrors[index]?.title)}
                    onChange={(event) =>
                      updatePerformance(index, "title", event.target.value)
                    }
                  />
                  {performanceErrors[index]?.title && (
                    <span className="mt-1 block text-xs text-danger" role="alert">
                      {performanceErrors[index].title}
                    </span>
                  )}
                </label>

                <label className="text-sm font-medium text-text-primary sm:col-span-2">
                  توضیحات
                  <textarea
                    maxLength={10000}
                    rows={2}
                    className={fieldClassName}
                    value={item.description}
                    onChange={(event) =>
                      updatePerformance(
                        index,
                        "description",
                        event.target.value,
                      )
                    }
                  />
                </label>

                <label className="text-sm font-medium text-text-primary">
                  نتیجهٔ مورد انتظار
                  <textarea
                    maxLength={10000}
                    rows={2}
                    className={fieldClassName}
                    value={item.expectedResult}
                    onChange={(event) =>
                      updatePerformance(
                        index,
                        "expectedResult",
                        event.target.value,
                      )
                    }
                  />
                </label>
                <label className="text-sm font-medium text-text-primary">
                  نتیجهٔ واقعی
                  <textarea
                    maxLength={10000}
                    rows={2}
                    className={fieldClassName}
                    value={item.actualResult}
                    onChange={(event) =>
                      updatePerformance(
                        index,
                        "actualResult",
                        event.target.value,
                      )
                    }
                  />
                </label>

                <label className="text-sm font-medium text-text-primary">
                  امتیاز خودارزیابی
                  <select
                    className={fieldClassName}
                    value={item.selfScore}
                    aria-invalid={Boolean(performanceErrors[index]?.selfScore)}
                    onChange={(event) =>
                      updatePerformance(index, "selfScore", event.target.value)
                    }
                  >
                    <option value="">بدون امتیاز</option>
                    {[1, 2, 3, 4, 5].map((score) => (
                      <option key={score} value={score}>
                        {toFarsiNumber(score)}
                      </option>
                    ))}
                  </select>
                  {performanceErrors[index]?.selfScore && (
                    <span className="mt-1 block text-xs text-danger" role="alert">
                      {performanceErrors[index].selfScore}
                    </span>
                  )}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-medium text-text-primary">
                    شروع دوره
                    <PersianDatePicker
                      className={fieldClassName}
                      value={item.periodStart}
                      onChange={(value) =>
                        updatePerformance(index, "periodStart", value)
                      }
                    />
                  </label>
                  <label className="text-sm font-medium text-text-primary">
                    پایان دوره
                    <PersianDatePicker
                      className={fieldClassName}
                      value={item.periodEnd}
                      invalid={Boolean(performanceErrors[index]?.periodEnd)}
                      onChange={(value) =>
                        updatePerformance(index, "periodEnd", value)
                      }
                    />
                    {performanceErrors[index]?.periodEnd && (
                      <span className="mt-1 block text-xs text-danger" role="alert">
                        {performanceErrors[index].periodEnd}
                      </span>
                    )}
                  </label>
                </div>
              </div>
              {item.periodStart &&
                item.periodEnd &&
                item.periodEnd < item.periodStart && (
                  <p className="mt-3 text-sm text-danger" role="alert">
                    پایان دوره نمی‌تواند قبل از شروع آن باشد.
                  </p>
                )}
            </section>
            ) : null,
        )}
      </div>

      <Button
        type="button"
        disabled={isSaving}
        onClick={addPerformance}
        className="inline-flex items-center gap-2 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-light/60 disabled:opacity-60"
      >
        <Plus aria-hidden="true" className="size-4" />
        افزودن عملکرد
      </Button>

      {saveError && (
        <p className="text-sm leading-6 text-danger" role="alert">
          {saveError}
        </p>
      )}
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Save aria-hidden="true" className="size-4" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره عملکرد"}
        </Button>
      </div>
    </form>
  );
}
