import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LoaderCircle, Plus, Save } from "lucide-react";
import * as yup from "yup";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { ExpectedCompetencySelfAssessmentRow } from "./ExpectedCompetencySelfAssessmentRow";
import { PersonCompetencyRow } from "./PersonCompetencyRow";
import { selfProfileResolutionQueryOptions } from "./profileInsightsQuery";
import {
  buildExpectedSelfAssessmentRows,
  supplementaryEntries,
  type ExpectedSelfAssessmentRow,
} from "./profileExpectedCompetencies";
import {
  effectiveCompetenciesForJobCatalog,
  jobCompetencyEntryToPersonShape,
  jobCompetencyOptionsToAvailable,
} from "./jobCompetencyUtils";
import { personCompetencySchema } from "./personCompetencySchema";
import { toDraft, toPayload } from "./personCompetencyDraftUtils";
import type { PersonCompetencyDraft } from "./personCompetencySchema";
import type {
  JobAssignment,
  JobAssignmentResponse,
} from "./jobProfileSchema";

const supplementarySchema = personCompetencySchema;

type RowErrors = Record<
  string,
  Partial<Record<"competencyId" | "selfLevelId" | "evidence", string>>
>;

let nextRowId = 0;

function createRowId() {
  nextRowId += 1;
  return `job-supplementary-${nextRowId}`;
}

function SubBlock({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <header>
        <h4 className="text-base font-bold text-text-primary">{title}</h4>
        {subtitle ? (
          <p className="mt-1 text-sm leading-6 text-text-secondary">{subtitle}</p>
        ) : null}
      </header>
      {children}
    </section>
  );
}

export function JobCompetenciesEditor({
  assignment,
  onUpdated,
}: {
  assignment: JobAssignment;
  onUpdated: (assignment: JobAssignment) => void;
}) {
  const resolutionQuery = useQuery(selfProfileResolutionQueryOptions());

  const catalogOptions = assignment.job.competencies;
  const catalogIds = useMemo(
    () => new Set(catalogOptions.map((item) => item.competencyId)),
    [catalogOptions],
  );
  const availableCompetencies = useMemo(
    () => jobCompetencyOptionsToAvailable(catalogOptions),
    [catalogOptions],
  );

  const savedAsPerson = useMemo(
    () => assignment.competencies.competencies.map(jobCompetencyEntryToPersonShape),
    [assignment.competencies.competencies],
  );

  const effectiveForAssignment = useMemo(() => {
    return effectiveCompetenciesForJobCatalog(
      resolutionQuery.data?.competencies ?? [],
      assignment.jobId,
      catalogIds,
    );
  }, [resolutionQuery.data?.competencies, assignment.jobId, catalogIds]);

  const expectedIds = useMemo(
    () => new Set(effectiveForAssignment.map((row) => row.data.competencyId)),
    [effectiveForAssignment],
  );

  const baselineExpected = useMemo(() => {
    if (resolutionQuery.isLoading) {
      return [];
    }
    return buildExpectedSelfAssessmentRows(
      effectiveForAssignment,
      availableCompetencies,
      savedAsPerson,
    );
  }, [
    effectiveForAssignment,
    availableCompetencies,
    savedAsPerson,
    resolutionQuery.isLoading,
  ]);

  const baselineSupplementary = useMemo(
    () =>
      supplementaryEntries(savedAsPerson, expectedIds).map((entry) =>
        toDraft(entry, availableCompetencies),
      ),
    [savedAsPerson, expectedIds, availableCompetencies],
  );

  const [description, setDescription] = useState(
    assignment.competencies.description ?? "",
  );
  const [expectedDraft, setExpectedDraft] = useState<
    ExpectedSelfAssessmentRow[] | null
  >(null);
  const [supplementaryDraft, setSupplementaryDraft] = useState<
    PersonCompetencyDraft[] | null
  >(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [supplementaryErrors, setSupplementaryErrors] = useState<RowErrors>({});
  const [editingSupplementaryId, setEditingSupplementaryId] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (resolutionQuery.isFetching) {
      return;
    }
    setExpectedDraft(baselineExpected);
    setSupplementaryDraft(baselineSupplementary);
  }, [
    baselineExpected,
    baselineSupplementary,
    resolutionQuery.isFetching,
    assignment.id,
  ]);

  const expectedRows = expectedDraft ?? baselineExpected;
  const supplementaryRows = supplementaryDraft ?? baselineSupplementary;

  const supplementaryOptions = useMemo(() => {
    const used = new Set([
      ...expectedIds,
      ...supplementaryRows.map((row) => row.competencyId).filter(Boolean),
    ]);
    return availableCompetencies.filter((item) => !used.has(item.competencyId));
  }, [availableCompetencies, expectedIds, supplementaryRows]);

  const clearFeedback = () => setSaveError("");

  const handleSave = async () => {
    clearFeedback();
    setSupplementaryErrors({});

    const nextSupplementaryErrors: RowErrors = {};
    await Promise.all(
      supplementaryRows.map(async (row) => {
        try {
          await supplementarySchema.validate(row, { abortEarly: false });
        } catch (error) {
          if (!(error instanceof yup.ValidationError)) {
            throw error;
          }
          for (const validationError of error.inner) {
            if (
              validationError.path !== "competencyId" &&
              validationError.path !== "selfLevelId" &&
              validationError.path !== "evidence"
            ) {
              continue;
            }
            nextSupplementaryErrors[row.rowId] ??= {};
            nextSupplementaryErrors[row.rowId][validationError.path] ??=
              validationError.message;
          }
        }
      }),
    );

    if (Object.keys(nextSupplementaryErrors).length > 0) {
      setSupplementaryErrors(nextSupplementaryErrors);
      setEditingSupplementaryId(Object.keys(nextSupplementaryErrors)[0]);
      return;
    }

    setIsSaving(true);
    try {
      const expectedPayload = expectedRows
        .filter((row) => row.selfLevelId)
        .map((row) => ({
          competencyId: row.competencyId,
          selfLevelId: row.selfLevelId,
          evidence: row.evidence.trim() || null,
        }));

      const supplementaryPayload = supplementaryRows.map(toPayload);
      const competencies = [...expectedPayload, ...supplementaryPayload];

      const { data } = await api.patch<JobAssignmentResponse>(
        `/me/profile/person/jobs/${encodeURIComponent(assignment.id)}/profile`,
        {
          competencies: {
            description: description.trim() || null,
            competencies,
          },
        },
      );
      setDescription(data.data.competencies.description ?? "");
      onUpdated(data.data);
      const nextSaved = data.data.competencies.competencies.map(
        jobCompetencyEntryToPersonShape,
      );
      const nextExpectedIds = new Set(
        effectiveForAssignment.map((row) => row.data.competencyId),
      );
      setExpectedDraft(
        buildExpectedSelfAssessmentRows(
          effectiveForAssignment,
          availableCompetencies,
          nextSaved,
        ),
      );
      setSupplementaryDraft(
        supplementaryEntries(nextSaved, nextExpectedIds).map((entry) =>
          toDraft(entry, availableCompetencies),
        ),
      );
      setEditingSupplementaryId(null);
      toast.success("شایستگی‌های این سابقه شغلی ذخیره شدند.");
    } catch (error) {
      setSaveError(
        getApiErrorMessage(error, "ذخیره شایستگی‌های این شغل انجام نشد."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (resolutionQuery.isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary">
        در حال بارگذاری انتظارات شایستگی…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-text-primary">
          خودارزیابی شایستگی: {assignment.job.title}
        </h3>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          شایستگی‌های مورد انتظار از برآیند سطح شغل و شرکت برای همین عنوان شغلی
          نمایش داده می‌شوند (فقط مواردی که در الزامات این شغل در کاتالوگ ثبت شده‌اند).
          تکمیلی‌ها فقط از همان فهرست شایستگی‌های شغل انتخاب می‌شوند.
        </p>
        <label className="mt-5 block text-sm font-medium text-text-primary">
          توضیح تکمیلی بخش شغل
          <textarea
            maxLength={10000}
            rows={3}
            value={description}
            onChange={(event) => {
              setDescription(event.currentTarget.value);
              clearFeedback();
            }}
            disabled={isSaving}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60"
          />
        </label>
      </section>

      {catalogOptions.length === 0 && (
        <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6 text-text-primary">
          برای این شغل شایستگی موردنیازی در کاتالوگ تعریف نشده است؛ تا تعریف
          الزامات شغل، امکان ثبت خودارزیابی شایستگی وجود ندارد.
        </p>
      )}

      <SubBlock title="شایستگی‌های مورد انتظار (برآیند سازمان)">
        {expectedRows.length === 0 ? (
          <p className="text-sm leading-6 text-text-secondary">
            برای این سابقه، شایستگی مؤثر در برآیند (متناسب با شغل و شرکت) که در
            کاتالوگ این شغل هم تعریف شده باشد یافت نشد. در صورت نیاز از بخش
            تکمیلی استفاده کنید یا انتظارات را در بالای پروفایل ببینید.
          </p>
        ) : (
          <div className="space-y-4">
            {expectedRows.map((row) => (
              <ExpectedCompetencySelfAssessmentRow
                key={row.competencyId}
                row={row}
                disabled={isSaving}
                expectationHint="از انتظارات شغل و شرکت برای همین عنوان شغلی (سطح خودتان را وارد کنید)"
                onChange={(changes) => {
                  setExpectedDraft((current) => {
                    const base = current ?? expectedRows;
                    return base.map((item) =>
                      item.competencyId === row.competencyId
                        ? { ...item, ...changes }
                        : item,
                    );
                  });
                  clearFeedback();
                }}
              />
            ))}
          </div>
        )}
      </SubBlock>

      <SubBlock
        title="شایستگی‌های تکمیلی (اختیاری)"
        subtitle="از فهرست الزامات همین شغل؛ در برآیند انتظارات مؤثر لحاظ نمی‌شوند."
      >
        {supplementaryRows.length === 0 ? (
          <p className="text-sm text-text-secondary">
            مورد تکمیلی ثبت نشده — در صورت نیاز اضافه کنید.
          </p>
        ) : null}
        <div className="space-y-4">
          {supplementaryRows.map((row) =>
            row.rowId === editingSupplementaryId ? (
              <PersonCompetencyRow
                key={row.rowId}
                row={row}
                rows={supplementaryRows}
                availableCompetencies={availableCompetencies.filter(
                  (item) =>
                    !expectedIds.has(item.competencyId) ||
                    item.competencyId === row.competencyId,
                )}
                errors={supplementaryErrors[row.rowId]}
                disabled={isSaving}
                variant="supplementary"
                onChange={(rowId, changes) => {
                  setSupplementaryDraft((current) => {
                    const base = current ?? supplementaryRows;
                    return base.map((item) =>
                      item.rowId === rowId ? { ...item, ...changes } : item,
                    );
                  });
                  clearFeedback();
                }}
                onRemove={(rowId) => {
                  setSupplementaryDraft((current) => {
                    const base = current ?? supplementaryRows;
                    return base.filter((item) => item.rowId !== rowId);
                  });
                  setEditingSupplementaryId((current) =>
                    current === rowId ? null : current,
                  );
                }}
              />
            ) : (
              <div
                key={row.rowId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3"
              >
                <span className="text-sm font-medium text-text-primary">
                  {row.competencyName || "شایستگی تکمیلی"}
                </span>
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setEditingSupplementaryId(row.rowId)}
                  className="text-sm font-semibold text-primary hover:underline disabled:opacity-60"
                >
                  ویرایش
                </Button>
              </div>
            ),
          )}
        </div>
        <Button
          type="button"
          disabled={isSaving || supplementaryOptions.length === 0}
          onClick={() => {
            const rowId = createRowId();
            setSupplementaryDraft((current) => [
              ...(current ?? supplementaryRows),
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
            setEditingSupplementaryId(rowId);
            clearFeedback();
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-light/60 disabled:opacity-60"
        >
          <Plus aria-hidden="true" className="size-4" />
          افزودن شایستگی تکمیلی
        </Button>
      </SubBlock>

      {saveError ? (
        <p className="text-sm leading-6 text-danger" role="alert">
          {saveError}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button
          type="button"
          disabled={isSaving || catalogOptions.length === 0}
          onClick={() => void handleSave()}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Save aria-hidden="true" className="size-4" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره شایستگی‌ها"}
        </Button>
      </div>
    </div>
  );
}