import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LoaderCircle, Plus, Save } from "lucide-react";
import * as yup from "yup";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { PersonCompetencyRow } from "./PersonCompetencyRow";
import { ExpectedCompetencySelfAssessmentRow } from "./ExpectedCompetencySelfAssessmentRow";
import {
  personCompetencySchema,
  type PersonCompetencyDraft,
  type PersonCompetencyProfile,
} from "./personCompetencySchema";
import {
  personProfileCollectionsQueryKey,
  personProfileCollectionsQueryOptions,
  type PersonProfileCollectionsResponse,
} from "./personProfileQuery";
import { selfProfileResolutionQueryOptions } from "./profileInsightsQuery";
import {
  buildExpectedSelfAssessmentRows,
  effectiveCompetencyIds,
  supplementaryEntries,
  type ExpectedSelfAssessmentRow,
} from "./profileExpectedCompetencies";
import { toDraft, toPayload } from "./personCompetencyDraftUtils";

type CompetencyField = "competencyId" | "selfLevelId" | "evidence";
type RowErrors = Record<string, Partial<Record<CompetencyField, string>>>;
type ExpectedErrors = Record<
  string,
  Partial<{ selfLevelId: string; evidence: string }>
>;

let nextRowId = 0;

function createRowId() {
  nextRowId += 1;
  return `person-competency-${nextRowId}`;
}

const supplementarySchema = personCompetencySchema;

export function PersonCompetenciesSection() {
  const queryClient = useQueryClient();
  const [descriptionDraft, setDescriptionDraft] = useState<string | null>(null);
  const [expectedDraft, setExpectedDraft] = useState<
    ExpectedSelfAssessmentRow[] | null
  >(null);
  const [supplementaryDraft, setSupplementaryDraft] = useState<
    PersonCompetencyDraft[] | null
  >(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [supplementaryErrors, setSupplementaryErrors] = useState<RowErrors>({});
  const [expectedErrors, setExpectedErrors] = useState<ExpectedErrors>({});
  const [editingSupplementaryId, setEditingSupplementaryId] = useState<
    string | null
  >(null);

  const profileQuery = useQuery(personProfileCollectionsQueryOptions());
  const resolutionQuery = useQuery(selfProfileResolutionQueryOptions());

  const profile: PersonCompetencyProfile | null =
    profileQuery.data?.data ?? null;

  const expectedIds = useMemo(
    () =>
      effectiveCompetencyIds(resolutionQuery.data?.competencies ?? []),
    [resolutionQuery.data?.competencies],
  );

  const baselineExpected = useMemo(() => {
    if (!profile || resolutionQuery.isLoading) {
      return [];
    }
    return buildExpectedSelfAssessmentRows(
      resolutionQuery.data?.competencies ?? [],
      profile.availableCompetencies,
      profile.competencies,
    );
  }, [profile, resolutionQuery.data?.competencies, resolutionQuery.isLoading]);

  const baselineSupplementary = useMemo(() => {
    if (!profile) {
      return [];
    }
    return supplementaryEntries(profile.competencies, expectedIds).map(
      (entry) => toDraft(entry, profile.availableCompetencies),
    );
  }, [profile, expectedIds]);

  useEffect(() => {
    if (!profile || resolutionQuery.isFetching) {
      return;
    }
    setExpectedDraft(baselineExpected);
    setSupplementaryDraft(baselineSupplementary);
  }, [baselineExpected, baselineSupplementary, profile, resolutionQuery.isFetching]);

  const description =
    descriptionDraft ?? profile?.competencyDescription ?? "";
  const expectedRows = expectedDraft ?? baselineExpected;
  const supplementaryRows = supplementaryDraft ?? baselineSupplementary;

  const supplementaryOptions = useMemo(() => {
    if (!profile) {
      return [];
    }
    const used = new Set([
      ...expectedIds,
      ...supplementaryRows.map((row) => row.competencyId).filter(Boolean),
    ]);
    return profile.availableCompetencies.filter(
      (item) => !used.has(item.competencyId),
    );
  }, [profile, expectedIds, supplementaryRows]);

  const clearFeedback = () => {
    setSaveError("");
  };

  const handleSave = async () => {
    if (!profile) {
      return;
    }

    clearFeedback();
    setSupplementaryErrors({});
    setExpectedErrors({});
    setIsSaving(true);

    try {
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

      const expectedPayload = expectedRows
        .filter((row) => row.selfLevelId)
        .map((row) => ({
          competencyId: row.competencyId,
          selfLevelId: row.selfLevelId,
          evidence: row.evidence.trim() || null,
        }));

      const supplementaryPayload = supplementaryRows.map(toPayload);
      const competencies = [...expectedPayload, ...supplementaryPayload];

      const { data } = await api.patch<PersonProfileCollectionsResponse>(
        "/me/profile/person/competencies",
        {
          competencyDescription: description.trim() || null,
          competencies,
        },
      );
      queryClient.setQueryData(personProfileCollectionsQueryKey, data);
      void queryClient.invalidateQueries({
        queryKey: selfProfileResolutionQueryOptions().queryKey,
      });

      const nextProfile = data.data;
      setDescriptionDraft(nextProfile.competencyDescription ?? "");
      const nextExpectedIds = effectiveCompetencyIds(
        resolutionQuery.data?.competencies ?? [],
      );
      setExpectedDraft(
        buildExpectedSelfAssessmentRows(
          resolutionQuery.data?.competencies ?? [],
          nextProfile.availableCompetencies,
          nextProfile.competencies,
        ),
      );
      setSupplementaryDraft(
        supplementaryEntries(nextProfile.competencies, nextExpectedIds).map(
          (entry) => toDraft(entry, nextProfile.availableCompetencies),
        ),
      );
      setEditingSupplementaryId(null);
      toast.success("خودارزیابی شایستگی ذخیره شد.");
    } catch (error) {
      setSaveError(
        getApiErrorMessage(error, "ذخیرهٔ خودارزیابی شایستگی انجام نشد."),
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (profileQuery.isLoading || resolutionQuery.isLoading) {
    return (
      <div
        className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary"
        role="status"
      >
        در حال بارگذاری خودارزیابی شایستگی…
      </div>
    );
  }

  if ((profileQuery.error && !profileQuery.data) || resolutionQuery.isError) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-surface p-6">
        <p className="text-sm leading-6 text-danger" role="alert">
          {getApiErrorMessage(
            profileQuery.error ?? resolutionQuery.error,
            "بارگذاری شایستگی‌ها انجام نشد.",
          )}
        </p>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <section className="space-y-6">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-text-primary">
          خودارزیابی شایستگی‌های من
        </h2>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          شایستگی‌های مورد انتظار سازمان از برآیند پست، شغل، واحد و شرکت شما
          پیش‌نمایش داده می‌شوند. فقط سطح خودتان و شواهد را وارد کنید — این
          خودارزیابی است، نه ارزیابی رسمی مدیر.
        </p>
      </header>

      <motionExpectedBlock title="شایستگی‌های مورد انتظار سازمان">
        {expectedRows.length === 0 ? (
          <p className="text-sm leading-6 text-text-secondary">
            هنوز انتظار شایستگی فعالی برای انتساب‌های فعلی شما محاسبه نشده
            است. پس از تکمیل انتساب پست و شغل، یا تعریف انتظارات در سازمان،
            ردیف‌ها اینجا ظاهر می‌شوند. جزئیات در بخش «انتظارات تعریف‌شده توسط
            سازمان» در بالای صفحه.
          </p>
        ) : (
          <div className="space-y-4">
            {expectedRows.map((row) => (
              <ExpectedCompetencySelfAssessmentRow
                key={row.competencyId}
                row={row}
                disabled={isSaving}
                errors={expectedErrors[row.competencyId]}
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
      </motionExpectedBlock>

      <motionExpectedBlock
        title="شایستگی‌های تکمیلی (اختیاری)"
        subtitle="خارج از انتظارات رسمی سازمان؛ در محاسبهٔ انتظارات مؤثر لحاظ نمی‌شوند."
      >
        {supplementaryRows.length === 0 ? (
          <p className="text-sm text-text-secondary">
            مهارت یا شایستگی تکمیلی ندارید — در صورت نیاز با دکمهٔ زیر اضافه کنید.
          </p>
        ) : null}
        <div className="space-y-4">
          {supplementaryRows.map((row) =>
            row.rowId === editingSupplementaryId ? (
              <PersonCompetencyRow
                key={row.rowId}
                row={row}
                rows={supplementaryRows}
                availableCompetencies={profile.availableCompetencies.filter(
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
                  setSupplementaryDraft((current) =>
                    (current ?? supplementaryRows).filter(
                      (item) => item.rowId !== rowId,
                    ),
                  );
                  setEditingSupplementaryId((current) =>
                    current === rowId ? null : current,
                  );
                }}
              />
            ) : (
              <div
                key={row.rowId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
              >
                <span className="font-medium text-text-primary">
                  {row.competencyName || "شایستگی تکمیلی"}
                </span>
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setEditingSupplementaryId(row.rowId)}
                  className="rounded-lg border border-primary px-3 py-1 text-xs font-semibold text-primary"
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
          className="mt-3 inline-flex items-center gap-2 rounded-xl border border-dashed border-primary/60 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-light/40 disabled:opacity-60 mb-5"
        >
          <Plus className="size-4" aria-hidden />
          افزودن شایستگی تکمیلی
        </Button>
      </motionExpectedBlock>

      {saveError ? (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {saveError}
        </p>
      ) : null}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <label className="block text-sm font-medium text-text-primary">
          توضیحات کلی (اختیاری)
          <textarea
            maxLength={10000}
            rows={3}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary"
            value={description}
            disabled={isSaving}
            onChange={(event) => {
              setDescriptionDraft(event.target.value);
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
          className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {isSaving ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
          ) : (
            <Save className="size-4" aria-hidden />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیره خودارزیابی"}
        </Button>
      </div>
    </section>
  );
}

function motionExpectedBlock({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface/80 p-5">
      <div>
        <h3 className="text-sm font-bold text-text-primary">{title}</h3>
        {subtitle ? (
          <p className="mt-1 text-xs leading-5 text-text-secondary">{subtitle}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}