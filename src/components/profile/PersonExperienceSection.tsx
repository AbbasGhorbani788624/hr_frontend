import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useState } from "react";
import { LoaderCircle, Plus, Save, Trash2 } from "lucide-react";
import * as yup from "yup";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import { formatPersianDate } from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  personExperienceSchema,
  type PersonExperience,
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

type ExperienceValues = {
  id: string | null;
  experienceType: PersonExperience["experienceType"];
  companyName: string;
  jobTitle: string;
  startDate: string;
  endDate: string;
  responsibilities: string;
  achievements: string;
  isCurrent: boolean;
};

type FieldErrors = Record<string, string>;

const emptyExperience: ExperienceValues = {
  id: null,
  experienceType: "EMPLOYMENT",
  companyName: "",
  jobTitle: "",
  startDate: "",
  endDate: "",
  responsibilities: "",
  achievements: "",
  isCurrent: false,
};

const experienceTableColumns: ProfileTableColumn<ExperienceValues>[] = [
  {
    id: "title",
    header: "عنوان شغلی",
    render: (item) => item.jobTitle,
  },
  {
    id: "company",
    header: "شرکت / مجموعه",
    render: (item) =>
      item.experienceType === "EMPLOYMENT"
        ? item.companyName || "—"
        : "—",
  },
  {
    id: "type",
    header: "نوع سابقه",
    render: (item) => item.experienceType === "EMPLOYMENT" ? "استخدام" : "آزادکاری",
  },
  {
    id: "start",
    header: "شروع",
    render: (item) => formatPersianDate(item.startDate),
  },
  {
    id: "end",
    header: "پایان",
    render: (item) =>
      item.isCurrent ? "فعلی" : formatPersianDate(item.endDate),
  },
];

const inputClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

function toValues(
  item: PersonProfileCollectionsResponse["data"]["experiences"][number],
): ExperienceValues {
  return {
    id: item.id,
    experienceType: item.experienceType,
    companyName:
      item.experienceType === "EMPLOYMENT" ? (item.companyName ?? "") : "",
    jobTitle: item.jobTitle,
    startDate: item.startDate ?? "",
    endDate: item.endDate ?? "",
    responsibilities: item.responsibilities ?? "",
    achievements: item.achievements ?? "",
    isCurrent: item.isCurrent,
  };
}

function toPayload(item: ExperienceValues): PersonExperience {
  const nullableText = (value: string) => value.trim() || null;
  return {
    experienceType: item.experienceType,
    companyName:
      item.experienceType === "EMPLOYMENT"
        ? nullableText(item.companyName)
        : null,
    jobTitle: item.jobTitle.trim(),
    startDate: item.startDate || null,
    endDate: item.isCurrent ? null : item.endDate || null,
    responsibilities: nullableText(item.responsibilities),
    achievements: nullableText(item.achievements),
    isCurrent: item.isCurrent,
  };
}

export function PersonExperienceSection({
  scope = { kind: "self" },
  layout = "standalone",
}: {
  scope?: PersonCollectionsScope;
  layout?: ProfileCollectionSectionLayout;
}) {
  const sectionClassName = profileCollectionSectionClassName(layout);
  const titleClassName = profileCollectionTitleClassName(layout);
  const queryClient = useQueryClient();
  const [itemsDraft, setItemsDraft] = useState<ExperienceValues[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const profileQuery = useQuery(personCollectionsQueryOptions(scope));
  const collectionsKey = personCollectionsQueryKey(scope);
  const items =
    itemsDraft ??
    profileQuery.data?.data.experiences.map(toValues) ??
    [];
  const setItems = (
    update: (current: ExperienceValues[]) => ExperienceValues[],
  ) => {
    setItemsDraft((current) =>
      update(
        current ??
          profileQuery.data?.data.experiences.map(toValues) ??
          [],
      ),
    );
  };

  const updateItem = (
    index: number,
    field: keyof ExperienceValues,
    value: string | boolean,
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
            await personExperienceSchema.validate(item, {
              abortEarly: false,
            });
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
        { experiences: items.map(toPayload) },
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
      setItemsDraft(data.data.experiences.map(toValues));
      setEditingIndex(null);
      toast.success("سوابق کاری ذخیره شدند.");
    } catch (error) {
      setSaveError(getApiErrorMessage(error, "ذخیرهٔ سوابق کاری انجام نشد."));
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
        در حال دریافت سوابق کاری...
      </section>
    );
  }

  if (profileQuery.error && !profileQuery.data) {
    return (
      <section className={`${sectionClassName} border-danger/30`}>
        <p className="text-sm leading-6 text-danger" role="alert">
          {getApiErrorMessage(
            profileQuery.error,
            "دریافت سوابق کاری انجام نشد.",
          )}
        </p>
      </section>
    );
  }

  return (
    <section className={sectionClassName}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className={titleClassName}>سوابق کاری</h2>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            هر بار ذخیره، کل فهرست سوابق کاری را جایگزین می‌کند.
          </p>
        </div>
        <Button
          type="button"
          disabled={isSaving}
          onClick={() => {
            setEditingIndex(items.length);
            setItems((current) => [...current, { ...emptyExperience }]);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-primary px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن سابقه
        </Button>
      </header>

      <ProfileItemsTable
        columns={experienceTableColumns}
        data={items.filter((item) => item.id !== null)}
        disabled={isSaving}
        emptyMessage="سابقهٔ کاری ثبت نشده است."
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
                سابقه {toFarsiNumber(index + 1)}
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
              <label className="text-sm font-medium text-text-primary">
                نوع سابقه *
                <Select
                  value={item.experienceType}
                  disabled={isSaving}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    if (value !== "EMPLOYMENT" && value !== "FREELANCE") {
                      return;
                    }
                    setItems((current) =>
                      current.map((row, itemIndex) =>
                        itemIndex === index
                          ? {
                              ...row,
                              experienceType: value,
                              companyName:
                                value === "FREELANCE" ? "" : row.companyName,
                            }
                          : row,
                      ),
                    );
                    setFieldErrors((current) => {
                      const next = { ...current };
                      delete next[`${index}.experienceType`];
                      delete next[`${index}.companyName`];
                      return next;
                    });
                    setSaveError("");
                  }}
                  className={inputClassName}
                >
                  <option value="EMPLOYMENT">استخدام</option>
                  <option value="FREELANCE">آزادکاری</option>
                </Select>
              </label>
              <label className="text-sm font-medium text-text-primary">
                عنوان شغلی *
                <Input
                  maxLength={255}
                  value={item.jobTitle}
                  disabled={isSaving}
                  onChange={(event) =>
                    updateItem(index, "jobTitle", event.currentTarget.value)
                  }
                  className={inputClassName}
                />
                {fieldErrors[`${index}.jobTitle`] && (
                  <span className="mt-1 block text-xs text-danger">
                    {fieldErrors[`${index}.jobTitle`]}
                  </span>
                )}
              </label>
              {item.experienceType === "EMPLOYMENT" ? (
                <label className="text-sm font-medium text-text-primary">
                  شرکت / مجموعه *
                  <Input
                    maxLength={255}
                    value={item.companyName}
                    disabled={isSaving}
                    onChange={(event) =>
                      updateItem(
                        index,
                        "companyName",
                        event.currentTarget.value,
                      )
                    }
                    className={inputClassName}
                  />
                  {fieldErrors[`${index}.companyName`] && (
                    <span className="mt-1 block text-xs text-danger">
                      {fieldErrors[`${index}.companyName`]}
                    </span>
                  )}
                </label>
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm font-medium text-text-primary">
                  شروع
                  <PersianDatePicker
                    value={item.startDate}
                    disabled={isSaving}
                    onChange={(value) => updateItem(index, "startDate", value)}
                    className={inputClassName}
                  />
                </label>
                <label className="text-sm font-medium text-text-primary">
                  پایان
                  <PersianDatePicker
                    value={item.endDate}
                    disabled={isSaving || item.isCurrent}
                    onChange={(value) => updateItem(index, "endDate", value)}
                    invalid={Boolean(fieldErrors[`${index}.endDate`])}
                    describedBy={
                      fieldErrors[`${index}.endDate`]
                        ? `experience-${index}-end-date-error`
                        : undefined
                    }
                    className={inputClassName}
                  />
                  {fieldErrors[`${index}.endDate`] && (
                    <span
                      id={`experience-${index}-end-date-error`}
                      className="mt-1 block text-xs text-danger"
                    >
                      {fieldErrors[`${index}.endDate`]}
                    </span>
                  )}
                </label>
              </div>
              <label className="flex items-center gap-2 self-end rounded-xl border border-border px-3 py-3 text-sm text-text-primary">
                <Input
                  type="checkbox"
                  checked={item.isCurrent}
                  disabled={isSaving}
                  onChange={(event) => {
                    updateItem(index, "isCurrent", event.currentTarget.checked);
                    if (event.currentTarget.checked) {
                      updateItem(index, "endDate", "");
                    }
                  }}
                  className="size-4 accent-primary"
                />
                سابقهٔ فعلی
              </label>
              <label className="text-sm font-medium text-text-primary sm:col-span-2">
                مسئولیت‌ها
                <Textarea
                  rows={3}
                  maxLength={10000}
                  value={item.responsibilities}
                  disabled={isSaving}
                  onChange={(event) =>
                    updateItem(
                      index,
                      "responsibilities",
                      event.currentTarget.value,
                    )
                  }
                  className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary"
                />
              </label>
              <label className="text-sm font-medium text-text-primary sm:col-span-2">
                دستاوردها
                <Textarea
                  rows={3}
                  maxLength={10000}
                  value={item.achievements}
                  disabled={isSaving}
                  onChange={(event) =>
                    updateItem(
                      index,
                      "achievements",
                      event.currentTarget.value,
                    )
                  }
                  className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary"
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
          {isSaving ? "در حال ذخیره..." : "ذخیرهٔ سوابق کاری"}
        </Button>
      </div>
    </section>
  );
}
