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
  educationDegrees,
  personEducationSchema,
  type PersonEducation,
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

type EducationValues = {
  id: string | null;
  degree: PersonEducation["degree"];
  fieldOfStudy: string;
  institution: string;
  country: string;
  startDate: string;
  endDate: string;
  grade: string;
  description: string;
};

type FieldErrors = Record<string, string>;

const emptyEducation: EducationValues = {
  id: null,
  degree: "DIPLOMA",
  fieldOfStudy: "",
  institution: "",
  country: "",
  startDate: "",
  endDate: "",
  grade: "",
  description: "",
};

const degreeLabels: Record<PersonEducation["degree"], string> = {
  BELOW_DIPLOMA: "زیر دیپلم",
  DIPLOMA: "دیپلم",
  ASSOCIATE: "کاردانی",
  BACHELOR: "کارشناسی",
  MASTER: "کارشناسی ارشد",
  PROFESSIONAL_DOCTORATE: "دکترای حرفه‌ای",
  DOCTORATE: "دکتری",
  POST_DOCTORATE: "پسادکتری",
};

const educationTableColumns: ProfileTableColumn<EducationValues>[] = [
  {
    id: "degree",
    header: "مقطع",
    render: (item) => degreeLabels[item.degree],
  },
  { id: "field", header: "رشته", render: (item) => item.fieldOfStudy },
  { id: "institution", header: "دانشگاه / مؤسسه", render: (item) => item.institution },
  {
    id: "start",
    header: "شروع",
    render: (item) => formatPersianDate(item.startDate),
  },
  {
    id: "end",
    header: "پایان",
    render: (item) => formatPersianDate(item.endDate),
  },
];

const inputClassName =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

function toValues(
  item: PersonProfileCollectionsResponse["data"]["educations"][number],
): EducationValues {
  return {
    id: item.id,
    degree: item.degree,
    fieldOfStudy: item.fieldOfStudy ?? "",
    institution: item.institution ?? "",
    country: item.country ?? "",
    startDate: item.startDate ?? "",
    endDate: item.endDate ?? "",
    grade: item.grade ?? "",
    description: item.description ?? "",
  };
}

function toPayload(item: EducationValues): PersonEducation {
  const nullableText = (value: string) => value.trim() || null;
  return {
    degree: item.degree,
    fieldOfStudy: nullableText(item.fieldOfStudy),
    institution: nullableText(item.institution),
    country: nullableText(item.country),
    startDate: item.startDate || null,
    endDate: item.endDate || null,
    grade: nullableText(item.grade),
    description: nullableText(item.description),
  };
}

export function PersonEducationSection({
  scope = { kind: "self" },
  layout = "standalone",
}: {
  scope?: PersonCollectionsScope;
  layout?: ProfileCollectionSectionLayout;
}) {
  const sectionClassName = profileCollectionSectionClassName(layout);
  const titleClassName = profileCollectionTitleClassName(layout);
  const queryClient = useQueryClient();
  const [itemsDraft, setItemsDraft] = useState<EducationValues[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const profileQuery = useQuery(personCollectionsQueryOptions(scope));
  const collectionsKey = personCollectionsQueryKey(scope);
  const items =
    itemsDraft ??
    profileQuery.data?.data.educations.map(toValues) ??
    [];
  const setItems = (
    update: (current: EducationValues[]) => EducationValues[],
  ) => {
    setItemsDraft((current) =>
      update(
        current ??
          profileQuery.data?.data.educations.map(toValues) ??
          [],
      ),
    );
  };

  const updateItem = (
    index: number,
    field: keyof EducationValues,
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
            await personEducationSchema.validate(item, { abortEarly: false });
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
        { educations: items.map(toPayload) },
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
      setItemsDraft(data.data.educations.map(toValues));
      setEditingIndex(null);
      toast.success("سوابق تحصیلی ذخیره شد.");
    } catch (error) {
      setSaveError(getApiErrorMessage(error, "ذخیرهٔ سوابق تحصیلی انجام نشد."));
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
        در حال دریافت سوابق تحصیلی...
      </section>
    );
  }

  if (profileQuery.error && !profileQuery.data) {
    return (
      <section className={`${sectionClassName} border-danger/30`}>
        <p className="text-sm leading-6 text-danger" role="alert">
          {getApiErrorMessage(
            profileQuery.error,
            "دریافت سوابق تحصیلی انجام نشد.",
          )}
        </p>
      </section>
    );
  }

  return (
    <section className={sectionClassName}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className={titleClassName}>تحصیلات</h2>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            هر بار ذخیره، کل فهرست تحصیلات فعلی را جایگزین می‌کند.
          </p>
        </div>
        <Button
          type="button"
          disabled={isSaving}
          onClick={() => {
            setEditingIndex(items.length);
            setItems((current) => [...current, { ...emptyEducation }]);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-primary px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن تحصیلات
        </Button>
      </header>

      <ProfileItemsTable
        columns={educationTableColumns}
        data={items.filter((item) => item.id !== null)}
        disabled={isSaving}
        emptyMessage="سابقهٔ تحصیلی ثبت نشده است."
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
            current === index ? null : current !== null && current > index
              ? current - 1
              : current,
          );
        }}
      />

      {items.map((item, index) =>
        index === editingIndex ? (
          <article key={index} className="space-y-4 rounded-xl border border-border p-4">
            <header className="flex items-center justify-between">
              <h3 className="font-semibold text-text-primary">
                تحصیلات {toFarsiNumber(index + 1)}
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
                مقطع تحصیلی *
                <Select
                  value={item.degree}
                  disabled={isSaving}
                  onChange={(event) =>
                    updateItem(index, "degree", event.currentTarget.value)
                  }
                  className={inputClassName}
                >
                  {educationDegrees.map((degree) => (
                    <option key={degree} value={degree}>{degreeLabels[degree]}</option>
                  ))}
                </Select>
              </label>
              {([
                ["fieldOfStudy", "رشته", 150],
                ["institution", "دانشگاه / مؤسسه", 255],
                ["country", "کشور", 100],
                ["grade", "معدل / نمره", 50],
              ] as const).map(([field, label, maxLength]) => (
                <label key={field} className="text-sm font-medium text-text-primary">
                  {label}
                  <Input
                    maxLength={maxLength}
                    value={item[field]}
                    disabled={isSaving}
                    onChange={(event) => updateItem(index, field, event.currentTarget.value)}
                    className={inputClassName}
                  />
                  {fieldErrors[`${index}.${field}`] && (
                    <span className="mt-1 block text-xs text-danger">{fieldErrors[`${index}.${field}`]}</span>
                  )}
                </label>
              ))}
              {([
                ["startDate", "تاریخ شروع"],
                ["endDate", "تاریخ پایان"],
              ] as const).map(([field, label]) => (
                <label key={field} className="text-sm font-medium text-text-primary">
                  {label}
                  <PersianDatePicker
                    value={item[field]}
                    disabled={isSaving}
                    onChange={(value) => updateItem(index, field, value)}
                    invalid={Boolean(fieldErrors[`${index}.${field}`])}
                    describedBy={
                      fieldErrors[`${index}.${field}`]
                        ? `education-${index}-${field}-error`
                        : undefined
                    }
                    className={inputClassName}
                  />
                  {fieldErrors[`${index}.${field}`] && (
                    <span
                      id={`education-${index}-${field}-error`}
                      className="mt-1 block text-xs text-danger"
                    >
                      {fieldErrors[`${index}.${field}`]}
                    </span>
                  )}
                </label>
              ))}
              <label className="text-sm font-medium text-text-primary sm:col-span-2">
                توضیحات
                <Textarea
                  rows={2}
                  maxLength={10000}
                  value={item.description}
                  disabled={isSaving}
                  onChange={(event) => updateItem(index, "description", event.currentTarget.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary"
                />
              </label>
            </div>
          </article>
        ) : null,
      )}

      {saveError && <p className="text-sm text-danger" role="alert">{saveError}</p>}
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={isSaving}
          onClick={() => void save()}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isSaving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
          {isSaving ? "در حال ذخیره..." : "ذخیرهٔ تحصیلات"}
        </Button>
      </div>
    </section>
  );
}
