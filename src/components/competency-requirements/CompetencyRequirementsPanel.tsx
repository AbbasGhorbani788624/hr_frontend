import { useEffect, useState } from "react";
import { LoaderCircle, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import * as yup from "yup";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { CompetencyRequirementRow } from "./CompetencyRequirementRow";
import {
  competencyRequirementItemSchema,
  type CompetencyRequirementDraft,
  type CompetencyRequirementPayloadItem,
  type RequirementCompetency,
  type RequirementImportance,
  type RequirementLevel,
} from "./competencyRequirementSchema";

type CompetencyRequirementRecord = {
  id: string;
  competencyId: string;
  requiredLevelId: string;
  importance: RequirementImportance;
  weight: number | null;
  description: string | null;
  competency: RequirementCompetency & {
    description: string | null;
    competencyType: string | null;
  };
  requiredLevel: RequirementLevel;
};

type CompetencyRequirementsResponse = {
  success: true;
  message: string;
  data: CompetencyRequirementRecord[];
};

type CompetencyListResponse = {
  success: true;
  data: RequirementCompetency[];
  pagination: {
    totalPages: number;
  };
};

type RowErrors = Record<
  string,
  Partial<Record<CompetencyRequirementField, string>>
>;

type CompetencyRequirementField =
  | "competencyId"
  | "requiredLevelId"
  | "importance"
  | "description";

const competencyRequirementFields: CompetencyRequirementField[] = [
  "competencyId",
  "requiredLevelId",
  "importance",
  "description",
];

function isCompetencyRequirementField(
  field: string | undefined,
): field is CompetencyRequirementField {
  return (
    field !== undefined &&
    competencyRequirementFields.some((allowedField) => allowedField === field)
  );
}

let nextDraftId = 0;

function createDraftId() {
  nextDraftId += 1;
  return `new-requirement-${nextDraftId}`;
}

function toDraft(
  record: CompetencyRequirementRecord,
): CompetencyRequirementDraft {
  return {
    rowId: record.id,
    competencyId: record.competencyId,
    requiredLevelId: record.requiredLevelId,
    importance: record.importance,
    description: record.description ?? "",
    selectedCompetency: {
      id: record.competency.id,
      name: record.competency.name,
      status: record.competency.status,
    },
    fallbackLevel: record.requiredLevel,
  };
}

function toPayload(
  row: CompetencyRequirementDraft,
): CompetencyRequirementPayloadItem {
  const description = row.description.trim();

  return {
    competencyId: row.competencyId,
    requiredLevelId: row.requiredLevelId,
    importance: row.importance,
    description: description || null,
  };
}

async function loadActiveCompetencies(companyId: string) {
  const endpoint = `/companies/${encodeURIComponent(companyId)}/competencies`;
  const firstPage = await api.get<CompetencyListResponse>(endpoint, {
    params: { status: "ACTIVE", page: 1, limit: 100 },
  });
  const competencies = [...firstPage.data.data];
  const totalPages = firstPage.data.pagination.totalPages;

  if (totalPages > 1) {
    const remainingPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        api.get<CompetencyListResponse>(endpoint, {
          params: { status: "ACTIVE", page: index + 2, limit: 100 },
        }),
      ),
    );
    for (const response of remainingPages) {
      competencies.push(...response.data.data);
    }
  }

  return competencies;
}

export function CompetencyRequirementsPanel({
  companyId,
  resourceType,
  resourceId,
  resourceTitle,
  resourceNoun,
}: {
  companyId: string;
  resourceType: "jobs" | "positions";
  resourceId: string;
  resourceTitle: string;
  resourceNoun: string;
}) {
  const [rows, setRows] = useState<CompetencyRequirementDraft[]>([]);
  const [activeCompetencies, setActiveCompetencies] = useState<
    RequirementCompetency[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [requirementsLoaded, setRequirementsLoaded] = useState(false);
  const [requirementsError, setRequirementsError] = useState("");
  const [competencyLoadError, setCompetencyLoadError] = useState("");
  const [rowErrors, setRowErrors] = useState<RowErrors>({});
  const [operationError, setOperationError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;
    const competenciesRequest = loadActiveCompetencies(companyId);
    const requirementsRequest = api.get<CompetencyRequirementsResponse>(
      `/company/${resourceType}/${encodeURIComponent(resourceId)}/competencies`,
      { signal: controller.signal },
    );

    Promise.allSettled([competenciesRequest, requirementsRequest]).then(
      ([competenciesResult, requirementsResult]) => {
        if (!isMounted) {
          return;
        }

        if (competenciesResult.status === "fulfilled") {
          setActiveCompetencies(competenciesResult.value);
          setCompetencyLoadError("");
        } else {
          setCompetencyLoadError(
            getApiErrorMessage(
              competenciesResult.reason,
              "دریافت بانک شایستگی انجام نشد.",
            ),
          );
        }

        if (requirementsResult.status === "fulfilled") {
          setRows(requirementsResult.value.data.data.map(toDraft));
          setRequirementsLoaded(true);
          setRequirementsError("");
        } else {
          setRequirementsLoaded(false);
          setRequirementsError(
            getApiErrorMessage(
              requirementsResult.reason,
              `دریافت شایستگی‌های موردنیاز ${resourceNoun} انجام نشد.`,
            ),
          );
        }

        setIsLoading(false);
      },
    );

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [companyId, resourceId, resourceType]);

  const updateRow = (
    rowId: string,
    changes: Partial<CompetencyRequirementDraft>,
  ) => {
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.rowId === rowId ? { ...row, ...changes } : row,
      ),
    );
    setRowErrors((current) => ({ ...current, [rowId]: {} }));
    setOperationError("");
  };

  const addRow = () => {
    setRows((currentRows) => [
      ...currentRows,
      {
        rowId: createDraftId(),
        competencyId: "",
        requiredLevelId: "",
        importance: "IMPORTANT",
        description: "",
        selectedCompetency: null,
        fallbackLevel: null,
      },
    ]);
    setOperationError("");
  };

  const removeRow = (rowId: string) => {
    setRows((currentRows) =>
      currentRows.filter((row) => row.rowId !== rowId),
    );
    setRowErrors((current) => {
      const next = { ...current };
      delete next[rowId];
      return next;
    });
    setOperationError("");
  };

  const saveRequirements = async () => {
    if (!requirementsLoaded) {
      return;
    }

    setRowErrors({});
    setOperationError("");
    setIsSaving(true);

    try {
      const nextErrors: RowErrors = {};
      await Promise.all(
        rows.map(async (row) => {
          try {
            await competencyRequirementItemSchema.validate(row, {
              abortEarly: false,
            });
          } catch (error) {
            if (error instanceof yup.ValidationError) {
              for (const itemError of error.inner) {
                const field = itemError.path;
                if (!isCompetencyRequirementField(field)) {
                  continue;
                }
                nextErrors[row.rowId] ??= {};
                if (!nextErrors[row.rowId][field]) {
                  nextErrors[row.rowId][field] = itemError.message;
                }
              }
            } else {
              throw error;
            }
          }
        }),
      );

      const seenCompetencyIds = new Set<string>();
      for (const row of rows) {
        if (
          row.competencyId &&
          seenCompetencyIds.has(row.competencyId)
        ) {
          nextErrors[row.rowId] ??= {};
          nextErrors[row.rowId].competencyId =
            `هر شایستگی را فقط یک‌بار برای این ${resourceNoun} انتخاب کنید.`;
        }
        if (row.competencyId) {
          seenCompetencyIds.add(row.competencyId);
        }
        if (row.selectedCompetency?.status === "INACTIVE") {
          nextErrors[row.rowId] ??= {};
          nextErrors[row.rowId].competencyId =
            `شایستگی غیرفعال است؛ آن را از مجموعهٔ ${resourceNoun} حذف کنید.`;
        }
      }

      if (Object.keys(nextErrors).length > 0) {
        setRowErrors(nextErrors);
        return;
      }

      const { data } = await api.put<CompetencyRequirementsResponse>(
        `/company/${resourceType}/${encodeURIComponent(resourceId)}/competencies`,
        { competencies: rows.map(toPayload) },
      );
      setRows(data.data.map(toDraft));
      toast.success(
        `مجموعهٔ شایستگی‌های موردنیاز ${resourceNoun} با موفقیت جایگزین شد.`,
      );
    } catch (error) {
      setOperationError(
        getApiErrorMessage(
          error,
          `ذخیرهٔ شایستگی‌های موردنیاز ${resourceNoun} انجام نشد.`,
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="mt-4 space-y-4 rounded-2xl border border-primary/20 bg-primary-light/10 p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-text-primary">
            شایستگی‌های موردنیاز {resourceNoun}: {resourceTitle}
          </h4>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            ذخیره، کل مجموعه را جایگزین می‌کند. برای پاک‌کردن همهٔ موارد، همهٔ
            ردیف‌ها را حذف و ذخیره کنید.
          </p>
        </div>
        <Button
          type="button"
          onClick={addRow}
          disabled={
            isLoading ||
            isSaving ||
            Boolean(competencyLoadError) ||
            activeCompetencies.length === 0
          }
          className="flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن شایستگی
        </Button>
      </header>

      {competencyLoadError && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3"
          role="alert"
        >
          <p className="text-sm leading-6 text-text-secondary">
            بانک شایستگی‌های فعال بارگیری نشد؛ {competencyLoadError}
          </p>
        </div>
      )}

      {requirementsError && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3"
          role="alert"
        >
          <p className="text-sm leading-6 text-danger">
            {requirementsError}
          </p>
        </div>
      )}

      {operationError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger"
          role="alert"
        >
          {operationError}
        </p>
      )}

      {isLoading ? (
        <div
          className="flex items-center justify-center gap-2 rounded-xl bg-surface p-6 text-sm text-text-secondary"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال دریافت شایستگی‌های {resourceNoun}...
        </div>
      ) : requirementsLoaded ? (
        <>
          {rows.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border bg-surface p-5 text-center text-sm text-text-secondary">
              شایستگی‌ای برای این {resourceNoun} ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-3">
              {rows.map((row) => (
                <CompetencyRequirementRow
                  key={row.rowId}
                  row={row}
                  rows={rows}
                  competencies={activeCompetencies}
                  errors={rowErrors[row.rowId]}
                  resourceNoun={resourceNoun}
                  disabled={isSaving}
                  onChange={updateRow}
                  onRemove={removeRow}
                />
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => void saveRequirements()}
              disabled={isSaving}
              className="flex h-10 min-w-44 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              {isSaving ? "در حال ذخیره..." : "ذخیرهٔ کل مجموعه"}
            </Button>
          </div>
        </>
      ) : null}
    </section>
  );
}
