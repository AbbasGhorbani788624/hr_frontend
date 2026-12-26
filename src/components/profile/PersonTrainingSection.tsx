import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { useState } from "react";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import * as yup from "yup";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import { formatPersianDate } from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  personTrainingSchema,
  trainingCertificateTypes,
  type PersonTraining,
} from "./personCollectionsSchema";
import type { PersonProfileCollectionsResponse } from "./personProfileQuery";
import {
  personCollectionsPatchPath,
  personCollectionsQueryKey,
  personCollectionsQueryOptions,
  type PersonCollectionsScope,
} from "./personCollectionsScope";
import {
  profileCollectionSectionClassName,
  profileCollectionTitleClassName,
  type ProfileCollectionSectionLayout,
} from "./profileCollectionSectionLayout";

type TrainingValues = {
  id: string | null;
  title: string;
  level: string;
  duration: string;
  certificateType: PersonTraining["certificateType"];
  date: string;
};

type FieldErrors = Record<string, string>;

const emptyTraining: TrainingValues = {
  id: null,
  title: "",
  level: "",
  duration: "",
  certificateType: "NONE",
  date: "",
};

const certificateLabels: Record<PersonTraining["certificateType"], string> = {
  NONE: "بدون گواهی",
  INTERNAL: "گواهی داخلی",
  INTERNATIONAL: "گواهی بین‌المللی",
};

const trainingTableColumns: ProfileTableColumn<TrainingValues>[] = [
  { id: "title", header: "عنوان دوره", render: (item) => item.title },
  { id: "level", header: "سطح", render: (item) => item.level },
  {
    id: "duration",
    header: "مدت (ساعت)",
    render: (item) => item.duration,
  },
  {
    id: "certificate",
    header: "گواهی",
    render: (item) => certificateLabels[item.certificateType],
  },
  {
    id: "date",
    header: "تاریخ",
    render: (item) => formatPersianDate(item.date),
  },
];

const inputClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

function toValues(
  item: PersonProfileCollectionsResponse["data"]["trainings"][number],
): TrainingValues {
  return {
    id: item.id,
    title: item.title,
    level: item.level ?? "",
    duration: item.duration == null ? "" : String(item.duration),
    certificateType: item.certificateType,
    date: item.date ?? "",
  };
}

function toPayload(item: TrainingValues): PersonTraining {
  const duration = item.duration.trim();
  return {
    title: item.title.trim(),
    level: item.level.trim() || null,
    duration: duration ? Number(duration) : null,
    certificateType: item.certificateType,
    date: item.date || null,
  };
}

export function PersonTrainingSection({
  scope = { kind: "self" },
  layout = "standalone",
}: {
  scope?: PersonCollectionsScope;
  layout?: ProfileCollectionSectionLayout;
}) {
  const sectionClassName = profileCollectionSectionClassName(layout);
  const titleClassName = profileCollectionTitleClassName(layout);
  const queryClient = useQueryClient();
  const [itemsDraft, setItemsDraft] = useState<TrainingValues[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const profileQuery = useQuery(personCollectionsQueryOptions(scope));
  const collectionsKey = personCollectionsQueryKey(scope);
  const items =
    itemsDraft ??
    profileQuery.data?.data.trainings.map(toValues) ??
    [];
  const setItems = (
    update: (current: TrainingValues[]) => TrainingValues[],
  ) => {
    setItemsDraft((current) =>
      update(
        current ??
          profileQuery.data?.data.trainings.map(toValues) ??
          [],
      ),
    );
  };

  const updateItem = (
    index: number,
    field: keyof TrainingValues,
    value: string,
  ) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item,
      ),
    );
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[`${index}.${field}`];
      return next;
    });
    setSaveError("");
  };

  const save = async () => {
    setFieldErrors({});
    setSaveError("");
    setIsSaving(true);
    try {
      const nextErrors: FieldErrors = {};
      await Promise.all(
        items.map(async (item, index) => {
          try {
            await personTrainingSchema.validate(item, { abortEarly: false });
          } catch (error) {
            if (!(error instanceof yup.ValidationError)) {
              throw error;
            }
            for (const validationError of error.inner) {
              if (validationError.path) {
                nextErrors[`${index}.${validationError.path}`] ??=
                  validationError.message;
              }
            }
          }
        }),
      );
      if (Object.keys(nextErrors).length) {
        setFieldErrors(nextErrors);
        setEditingIndex(Number(Object.keys(nextErrors)[0].split(".")[0]));
        return;
      }

      const { data } = await api.patch<PersonProfileCollectionsResponse>(
        personCollectionsPatchPath(scope),
        { trainings: items.map(toPayload) },
      );
      queryClient.setQueryData<PersonProfileCollectionsResponse>(
        collectionsKey,
        (current) => {
          if (!current) {
            return data;
          }
          return {
            ...data,
            data: { ...current.data, ...data.data },
          };
        },
      );
      setItemsDraft(data.data.trainings.map(toValues));
      setEditingIndex(null);
      toast.success("دوره‌های آموزشی ذخیره شدند.");
    } catch (error) {
      setSaveError(
        getApiErrorMessage(error, "ذخیرهٔ دوره‌های آموزشی انجام نشد."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (profileQuery.isLoading) {
    return (
      <section
        className={`${sectionClassName} text-sm text-text-secondary`}
        role="status"
      >
        در حال دریافت دوره‌های آموزشی...
      </section>
    );
  }

  if (profileQuery.error && !profileQuery.data) {
    return (
      <section className={`${sectionClassName} border-danger/30`}>
        <p className="text-sm leading-6 text-danger" role="alert">
          {getApiErrorMessage(
            profileQuery.error,
            "دریافت دوره‌های آموزشی انجام نشد.",
          )}
        </p>
      </section>
    );
  }

  return (
    <section className={sectionClassName}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className={titleClassName}>آموزش و دوره‌ها</h2>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            هر بار ذخیره، کل فهرست دوره‌های آموزشی را جایگزین می‌کند.
          </p>
        </div>
        <Button
          type="button"
          disabled={isSaving}
          onClick={() => {
            setEditingIndex(items.length);
            setItems((current) => [...current, { ...emptyTraining }]);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-primary px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن دوره
        </Button>
      </header>

      <ProfileItemsTable
        columns={trainingTableColumns}
        data={items.filter((item) => item.id !== null)}
        disabled={isSaving}
        emptyMessage="دوره‌ای ثبت نشده است."
        onEdit={(item) =>
          setEditingIndex(items.findIndex(({ id }) => id === item.id))
        }
        onDelete={(item) => {
          const index = items.findIndex(({ id }) => id === item.id);
          if (index < 0) return;
          setItems((current) =>
            current.filter((_, itemIndex) => itemIndex !== index),
          );
          setEditingIndex((current) =>
            current === index
              ? null
              : current !== null && current > index
                ? current - 1
                : current,
          );
        }}
      />

      {items.map((item, index) =>
        index === editingIndex ? (
          <article
            key={index}
            className="space-y-4 rounded-xl border border-border p-4"
          >
            <header className="flex items-center justify-between">
              <h3 className="font-semibold text-text-primary">
                دوره {toFarsiNumber(index + 1)}
              </h3>
              <Button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setItems((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index),
                  );
                  setEditingIndex(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-danger hover:bg-danger/10"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                حذف
              </Button>
            </header>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-text-primary sm:col-span-2">
                عنوان دوره *
                <Input
                  maxLength={255}
                  value={item.title}
                  disabled={isSaving}
                  onChange={(event) =>
                    updateItem(index, "title", event.currentTarget.value)
                  }
                  className={inputClassName}
                />
                {fieldErrors[`${index}.title`] && (
                  <span className="mt-1 block text-xs text-danger">
                    {fieldErrors[`${index}.title`]}
                  </span>
                )}
              </label>
              <label className="text-sm font-medium text-text-primary">
                سطح دوره
                <Input
                  maxLength={255}
                  value={item.level}
                  disabled={isSaving}
                  onChange={(event) =>
                    updateItem(index, "level", event.currentTarget.value)
                  }
                  className={inputClassName}
                />
              </label>
              <label className="text-sm font-medium text-text-primary">
                مدت (ساعت)
                <PersianNumberInput
                  value={item.duration}
                  disabled={isSaving}
                  onValueChange={(value) =>
                    updateItem(index, "duration", value)
                  }
                  className={inputClassName}
                />
                {fieldErrors[`${index}.duration`] && (
                  <span className="mt-1 block text-xs text-danger">
                    {fieldErrors[`${index}.duration`]}
                  </span>
                )}
              </label>
              <label className="text-sm font-medium text-text-primary">
                گواهی
                <Select
                  value={item.certificateType}
                  disabled={isSaving}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    const type = trainingCertificateTypes.find(
                      (option) => option === value,
                    );
                    if (type) {
                      updateItem(index, "certificateType", type);
                    }
                  }}
                  className={inputClassName}
                >
                  {trainingCertificateTypes.map((type) => (
                    <option key={type} value={type}>
                      {certificateLabels[type]}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="text-sm font-medium text-text-primary">
                تاریخ
                <PersianDatePicker
                  value={item.date}
                  disabled={isSaving}
                  onChange={(value) => updateItem(index, "date", value)}
                  className={inputClassName}
                />
              </label>
            </div>
          </article>
        ) : null,
      )}

      {saveError && (
        <p className="text-sm text-danger" role="alert">
          {saveError}
        </p>
      )}
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={isSaving}
          onClick={() => void save()}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیرهٔ دوره‌ها"}
        </Button>
      </div>
    </section>
  );
}
