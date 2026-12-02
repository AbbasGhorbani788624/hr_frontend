import { useState } from "react";
import { LoaderCircle, Plus, Save } from "lucide-react";
import * as yup from "yup";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { PersonCompetencyRow } from "./PersonCompetencyRow";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import {
  personCompetencySchema,
  type AvailablePersonCompetency,
  type PersonCompetencyDraft,
  type PersonCompetencyEntry,
  type PersonCompetencyLevel,
  type PersonCompetencyPayload,
  type PersonCompetencyProfile,
} from "./personCompetencySchema";
import {
  personProfileCollectionsQueryKey,
  personProfileCollectionsQueryOptions,
  type PersonProfileCollectionsResponse,
} from "./personProfileQuery";

type CompetencyField = "competencyId" | "selfLevelId" | "evidence";
type RowErrors = Record<string, Partial<Record<CompetencyField, string>>>;

const competencyFields: CompetencyField[] = [
  "competencyId",
  "selfLevelId",
  "evidence",
];

const competencyTableColumns: ProfileTableColumn<PersonCompetencyDraft>[] = [
  {
    id: "name",
    header: "شایستگی",
    render: (row) => row.competencyName,
  },
  {
    id: "level",
    header: "سطح خودارزیابی",
    render: (row) => row.fallbackLevel?.title ?? "",
  },
  { id: "evidence", header: "شواهد", render: (row) => row.evidence },
];

function isCompetencyField(
  field: string | undefined,
): field is CompetencyField {
  return (
    field !== undefined &&
    competencyFields.some((allowedField) => allowedField === field)
  );
}

let nextRowId = 0;

function createRowId() {
  nextRowId += 1;
  return `person-competency-${nextRowId}`;
}

function toDraft(
  entry: PersonCompetencyEntry,
  availableCompetencies: AvailablePersonCompetency[],
): PersonCompetencyDraft {
  const competency = availableCompetencies.find(
    ({ competencyId }) => competencyId === entry.competencyId,
  );
  const fallbackLevel: PersonCompetencyLevel = {
    id: entry.selfLevelId,
    level: entry.selfLevel,
    title: entry.selfLevelTitle,
    description: entry.selfLevelDescription,
    behavioralIndicators: null,
  };

  return {
    rowId: entry.id,
    competencyId: entry.competencyId,
    selfLevelId: entry.selfLevelId,
    evidence: entry.evidence ?? "",
    selectedCompetency: competency ?? null,
    competencyName: entry.competencyName,
    fallbackLevel,
  };
}

function toPayload(row: PersonCompetencyDraft): PersonCompetencyPayload {
  return {
    competencyId: row.competencyId,
    selfLevelId: row.selfLevelId,
    evidence: row.evidence.trim() || null,
  };
}

export function PersonCompetenciesSection() {
  const queryClient = useQueryClient();
  const [descriptionDraft, setDescriptionDraft] = useState<string | null>(null);
  const [rowsDraft, setRowsDraft] = useState<PersonCompetencyDraft[] | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [rowErrors, setRowErrors] = useState<RowErrors>({});
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const profileQuery = useQuery(personProfileCollectionsQueryOptions());

  const profile: PersonCompetencyProfile | null =
    profileQuery.data?.data ?? null;
  const description =
    descriptionDraft ?? profile?.competencyDescription ?? "";
  const rows =
    rowsDraft ??
    profile?.competencies.map((entry) =>
      toDraft(entry, profile.availableCompetencies),
    ) ??
    [];
  const setRows = (
    update: (current: PersonCompetencyDraft[]) => PersonCompetencyDraft[],
  ) => {
    setRowsDraft((current) =>
      update(
        current ??
          profile?.competencies.map((entry) =>
            toDraft(entry, profile.availableCompetencies),
          ) ??
          [],
      ),
    );
  };

  const clearFeedback = () => {
    setSaveError("");
  };

  const updateRow = (
    rowId: string,
    changes: Partial<PersonCompetencyDraft>,
  ) => {
    setRows((current) =>
      current.map((row) =>
        row.rowId === rowId ? { ...row, ...changes } : row,
      ),
    );
    setRowErrors((current) => ({ ...current, [rowId]: {} }));
    clearFeedback();
  };

  const addRow = () => {
    const rowId = createRowId();
    setRows((current) => [
      ...current,
      {
        rowId,
        competencyId: "",
        selfLevelId: "",
        evidence: "",
        selectedCompetency: null,
        competencyName: "",
        fallbackLevel: null,
      },
    ]);
    setEditingRowId(rowId);
    clearFeedback();
  };

  const removeRow = (rowId: string) => {
    setRows((current) => current.filter((row) => row.rowId !== rowId));
    setEditingRowId((current) => current === rowId ? null : current);
    setRowErrors((current) => {
      const next = { ...current };
      delete next[rowId];
      return next;
    });
    clearFeedback();
  };

  const handleSave = async () => {
    if (!profile) {
      return;
    }

    clearFeedback();
    setRowErrors({});
    setIsSaving(true);

    try {
      const nextErrors: RowErrors = {};
      await Promise.all(
        rows.map(async (row) => {
          try {
            await personCompetencySchema.validate(row, {
              abortEarly: false,
            });
          } catch (error) {
            if (!(error instanceof yup.ValidationError)) {
              throw error;
            }
            for (const validationError of error.inner) {
              if (!isCompetencyField(validationError.path)) {
                continue;
              }
              nextErrors[row.rowId] ??= {};
              nextErrors[row.rowId][validationError.path] ??=
                validationError.message;
            }
          }
        }),
      );

      const seenCompetencyIds = new Set<string>();
      const availableById = new Map(
        profile.availableCompetencies.map((item) => [
          item.competencyId,
          item,
        ]),
      );

      for (const row of rows) {
        if (
          row.competencyId &&
          seenCompetencyIds.has(row.competencyId)
        ) {
          nextErrors[row.rowId] ??= {};
          nextErrors[row.rowId].competencyId =
            "هر شایستگی را فقط یک‌بار انتخاب کنید.";
        }
        if (row.competencyId) {
          seenCompetencyIds.add(row.competencyId);
        }

        const competency = availableById.get(row.competencyId);
        if (row.competencyId && !competency) {
          nextErrors[row.rowId] ??= {};
          nextErrors[row.rowId].competencyId =
            "این شایستگی دیگر برای پروفایل قابل انتخاب نیست؛ آن را حذف کنید.";
        } else if (
          competency &&
          !competency.levels.some(({ id }) => id === row.selfLevelId)
        ) {
          nextErrors[row.rowId] ??= {};
          nextErrors[row.rowId].selfLevelId =
            "سطح انتخاب‌شده متعلق به این شایستگی نیست.";
        }
      }

      if (Object.keys(nextErrors).length > 0) {
        setRowErrors(nextErrors);
        setEditingRowId(Object.keys(nextErrors)[0]);
        return;
      }

      const { data } = await api.patch<PersonProfileCollectionsResponse>(
        "/me/profile/person/competencies",
        {
          competencyDescription: description.trim() || null,
          competencies: rows.map(toPayload),
        },
      );
      queryClient.setQueryData(personProfileCollectionsQueryKey, data);
      const nextProfile = data.data;
      setDescriptionDraft(nextProfile.competencyDescription ?? "");
      setRowsDraft(
        nextProfile.competencies.map((entry) =>
          toDraft(entry, nextProfile.availableCompetencies),
        ),
      );
      setEditingRowId(null);
      toast.success("شایستگی‌های شخصی با موفقیت ذخیره شدند.");
    } catch (error) {
      setSaveError(
        getApiErrorMessage(error, "ذخیرهٔ شایستگی‌های شخصی انجام نشد."),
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
        در حال دریافت شایستگی‌های شخصی...
      </div>
    );
  }

  if (profileQuery.error && !profileQuery.data) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-surface p-6">
        <p className="text-sm leading-6 text-danger" role="alert">
          {profileQuery.error
            ? getApiErrorMessage(
                profileQuery.error,
                "دریافت شایستگی‌های شخصی انجام نشد.",
              )
            : "دادهٔ شایستگی شخصی در دسترس نیست."}
        </p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div
        className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary"
        role="status"
      >
        در حال دریافت شایستگی‌های شخصی...
      </div>
    );
  }

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-text-primary">
          شایستگی‌های شخصی
        </h2>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          شایستگی‌ها را از گزینه‌های فعال شرکت انتخاب کنید و سطح خودارزیابی و
          شواهد مربوط به هرکدام را ثبت کنید. سطح مورد انتظار شرکت فقط جهت
          مقایسه نمایش داده می‌شود.
        </p>
      </header>

   

      <ProfileItemsTable
        columns={competencyTableColumns}
        data={rows.filter((row) =>
          profile.competencies.some((entry) => entry.id === row.rowId),
        )}
        disabled={isSaving}
        emptyMessage="هنوز شایستگی شخصی ثبت نشده است."
        getRowId={(row) => row.rowId}
        onEdit={(row) => setEditingRowId(row.rowId)}
        onDelete={(row) => removeRow(row.rowId)}
      />
      {rows.length === 0 && profile.availableCompetencies.length === 0 && (
        <p className="text-sm leading-6 text-text-secondary">
          در حال حاضر شایستگی قابل انتخابی برای شما در بانک شرکت وجود ندارد.
        </p>
      )}
      {rows.map((row) =>
        row.rowId === editingRowId ? (
            <PersonCompetencyRow
              key={row.rowId}
              row={row}
              rows={rows}
              availableCompetencies={profile.availableCompetencies}
              errors={rowErrors[row.rowId]}
              disabled={isSaving}
              onChange={updateRow}
              onRemove={removeRow}
            />
        ) : null,
      )}
      <Button
        type="button"
        disabled={isSaving || profile.availableCompetencies.length === 0}
        onClick={addRow}
        className="inline-flex items-center gap-2 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-light/60 disabled:opacity-60"
      >
        <Plus className="size-4" aria-hidden="true" />
        افزودن شایستگی
      </Button>

      {saveError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {saveError}
        </p>
      )}
         <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <label className="block text-sm font-medium text-text-primary">
          توضیحات کلی شایستگی‌ها
          <textarea
            maxLength={10000}
            rows={3}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
            value={description}
            disabled={isSaving}
            onChange={(event) => {
              setDescriptionDraft(event.currentTarget.value);
              clearFeedback();
            }}
          />
        </label>
      </section>
      <div className="flex justify-end">
        <Button
          type="button"
          onClick={() => void handleSave()}
          disabled={isSaving}
          className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره شایستگی‌ها"}
        </Button>
      </div>
    </section>
  );
}
