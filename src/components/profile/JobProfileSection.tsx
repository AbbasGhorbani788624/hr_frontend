import { useState } from "react";
import { toast } from "sonner";
import { LoaderCircle, Plus, Replace, SquarePen } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../lib/api";
import {
  jobProfileQueryKey,
  jobProfileQueryOptions,
} from "./personProfileQuery";
import { Button } from "../ui/Button";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import { JobAssignmentForm } from "./JobAssignmentForm";
import { JobChangeForm } from "./JobChangeForm";
import { JobCompetenciesEditor } from "./JobCompetenciesEditor";
import { JobPerformanceEditor } from "./JobPerformanceEditor";
import { formatPersianDate } from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type {
  JobAssignment,
  JobChangeResponse,
  JobProfileData,
  JobProfileResponse,
} from "./jobProfileSchema";
import type { JobProficiencyLevel } from "./jobProfileSchema";

type JobTab = "basic" | "performance" | "competencies";
type AssignmentFormMode = "create" | "edit" | null;

const tabClassName =
  "rounded-xl px-4 py-2 text-sm font-semibold transition-colors";

function ReadOnlyValue({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <dt className="text-xs font-medium text-text-secondary">{label}</dt>
      <dd className="mt-2 break-words text-sm font-semibold text-text-primary">
        {toFarsiNumber(value) || "ثبت نشده"}
      </dd>
    </div>
  );
}

function statusLabel(status: JobAssignment["status"]) {
  return status === "ACTIVE" ? "فعال" : "غیرفعال";
}

function proficiencyLabel(level: JobProficiencyLevel | null) {
  const labels: Record<JobProficiencyLevel, string> = {
    BEGINNER: "مبتدی",
    BASIC: "پایه",
    INTERMEDIATE: "متوسط",
    ADVANCED: "پیشرفته",
    EXPERT: "متخصص",
  };

  return level ? labels[level] : "";
}

const jobAssignmentTableColumns: ProfileTableColumn<JobAssignment>[] = [
  {
    id: "job",
    header: "عنوان شغل",
    render: (assignment) => assignment.job.title,
  },
  {
    id: "start",
    header: "شروع",
    render: (assignment) => formatPersianDate(assignment.startDate),
  },
  {
    id: "end",
    header: "پایان",
    render: (assignment) => formatPersianDate(assignment.endDate) || "—",
  },
  {
    id: "primary",
    header: "شغل اصلی",
    render: (assignment) => assignment.isPrimary ? "بله" : "خیر",
  },
  {
    id: "status",
    header: "وضعیت",
    render: (assignment) => statusLabel(assignment.status),
  },
];

export function JobProfileSection({
  activeTab,
  onTabChange,
}: {
  activeTab: JobTab;
  onTabChange: (tab: JobTab) => void;
}) {
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [formMode, setFormMode] = useState<AssignmentFormMode>(null);
  const [jobChangeOpen, setJobChangeOpen] = useState(false);
  const queryClient = useQueryClient();
  const profileQuery = useQuery(jobProfileQueryOptions());
  const profile: JobProfileData | null = profileQuery.data?.data ?? null;
  const resolvedAssignmentId =
    profile?.assignments.some((item) => item.id === selectedAssignmentId)
      ? selectedAssignmentId
      : (profile?.assignments[0]?.id ?? "");

  const selectedAssignment = profile?.assignments.find(
    (item) => item.id === resolvedAssignmentId,
  );

  const updateAssignment = (updated: JobAssignment) => {
    queryClient.setQueryData<JobProfileResponse>(
      jobProfileQueryKey,
      (current) =>
        current
          ? {
              ...current,
              data: {
                ...current.data,
                assignments: current.data.assignments.map((item) =>
                  item.id === updated.id ? updated : item,
                ),
              },
            }
          : current,
    );
  };

  const handleAssignmentSaved = (saved: JobAssignment) => {
    setFormMode(null);
    setSelectedAssignmentId(saved.id);
    toast.success("سابقهٔ شغلی ذخیره شد.");
    queryClient.setQueryData<JobProfileResponse>(
      jobProfileQueryKey,
      (current) =>
        current
          ? {
              ...current,
              data: {
                ...current.data,
                assignments: current.data.assignments.some(
                  (item) => item.id === saved.id,
                )
                  ? current.data.assignments.map((item) =>
                      item.id === saved.id ? saved : item,
                    )
                  : [saved, ...current.data.assignments],
              },
            }
          : current,
    );
    void profileQuery.refetch();
  };

  const handleJobChanged = (result: JobChangeResponse["data"]) => {
    setJobChangeOpen(false);
    setSelectedAssignmentId(result.assignment.id);
    toast.success("تغییر شغل ثبت شد.");
    void profileQuery.refetch();
  };

  if (profileQuery.isLoading) {
    return (
      <div
        className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary"
        role="status"
      >
        <LoaderCircle
          aria-hidden="true"
          className="mx-auto mb-3 size-5 animate-spin text-primary"
        />
        در حال دریافت سوابق شغلی...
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
                "دریافت سوابق شغلی انجام نشد. دوباره تلاش کنید.",
              )
            : "اطلاعات پروفایل شغلی در دسترس نیست."}
        </p>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <section className="space-y-5" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">پروفایل شغلی</p>
        <h2 className="mt-1 text-lg font-bold text-text-primary">
          سوابق، عملکرد و شایستگی شغلی
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          عملکرد و شایستگی‌ها برای هر سابقهٔ شغلی به‌صورت مستقل ذخیره می‌شوند.
        </p>
      </header>

      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-text-primary">
          سوابق شغلی ثبت‌شده
        </h3>
        <ProfileItemsTable
          columns={jobAssignmentTableColumns}
          data={profile.assignments}
          emptyMessage="هنوز سابقه‌ای ثبت نشده است."
          getRowId={(assignment) => assignment.id}
          selectedRowId={resolvedAssignmentId}
          disabled={formMode !== null}
          onSelect={(assignment) => setSelectedAssignmentId(assignment.id)}
          onEdit={(assignment) => {
            setSelectedAssignmentId(assignment.id);
            setFormMode("edit");
          }}
        />
      </div>

      <div
        className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-2"
        role="tablist"
        aria-label="بخش‌های پروفایل شغلی"
      >
        {(
          [
            ["basic", "اطلاعات پایه"],
            ["performance", "عملکرد"],
            ["competencies", "شایستگی"],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls={`job-profile-${tab}-panel`}
            onClick={() => onTabChange(tab)}
            className={`${tabClassName} ${
              activeTab === tab
                ? "bg-primary text-white"
                : "text-text-secondary hover:bg-primary-light/60"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "basic" ? (
      <div
        id="job-profile-basic-panel"
        role="tabpanel"
        className="space-y-5"
      >
        {formMode ? (
          <JobAssignmentForm
            key={
              formMode === "edit"
                ? `edit-${selectedAssignment?.id ?? ""}`
                : "create"
            }
            assignment={
              formMode === "edit" ? selectedAssignment : undefined
            }
            availableJobs={profile.availableJobs}
            onCancel={() => setFormMode(null)}
            onSaved={handleAssignmentSaved}
          />
        ) : selectedAssignment ? (
          <>
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-text-primary">
                    {selectedAssignment.job.title}
                  </h3>
                  <p className="mt-1 text-sm text-text-secondary">
                    {toFarsiNumber(selectedAssignment.job.code)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedAssignment.status === "ACTIVE" &&
                  profile.availableJobs.some(
                    (job) => job.id !== selectedAssignment.jobId,
                  ) ? (
                    <Button
                      type="button"
                      onClick={() => setJobChangeOpen(true)}
                      className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-text-primary hover:bg-background"
                    >
                      <Replace aria-hidden="true" className="size-4" />
                      تغییر شغل
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    onClick={() => setFormMode("edit")}
                    className="inline-flex items-center gap-2 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-light/60"
                  >
                    <SquarePen aria-hidden="true" className="size-4" />
                    ویرایش اطلاعات پایه
                  </Button>
                </div>
              </div>

              <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <ReadOnlyValue
                  label="میزان سابقه در این شغل"
                  value={`${toFarsiNumber(selectedAssignment.experienceYears)} سال`}
                />
                <ReadOnlyValue
                  label="مجموع سابقه در این شغل"
                  value={`${toFarsiNumber(selectedAssignment.totalExperienceYears)} سال`}
                />
                <ReadOnlyValue
                  label="این شغل، شغل اصلی فرد است"
                  value={selectedAssignment.isPrimary ? "بله" : "خیر"}
                />
                <ReadOnlyValue
                  label="سطح تسلط به شغل"
                  value={proficiencyLabel(selectedAssignment.proficiencyLevel)}
                />
                <ReadOnlyValue
                  label="تاریخ شروع"
                  value={formatPersianDate(selectedAssignment.startDate)}
                />
                <ReadOnlyValue
                  label="تاریخ پایان"
                  value={formatPersianDate(selectedAssignment.endDate)}
                />
                <ReadOnlyValue
                  label="وضعیت"
                  value={statusLabel(selectedAssignment.status)}
                />
                <ReadOnlyValue
                  label="توضیحات"
                  value={selectedAssignment.description ?? ""}
                />
              </dl>
            </section>
            <Button
              type="button"
              onClick={() => setFormMode("create")}
              disabled={profile.availableJobs.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus aria-hidden="true" className="size-4" />
              ثبت سابقه شغلی دیگر
            </Button>
          </>
        ) : (
          <section className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center">
            <p className="font-semibold text-text-primary">
              هنوز سابقه شغلی ثبت نشده است
            </p>
            {profile.availableJobs.length > 0 ? (
              <Button
                type="button"
                onClick={() => setFormMode("create")}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90"
              >
                <Plus aria-hidden="true" className="size-4" />
                ثبت سابقه شغلی
              </Button>
            ) : (
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                در حال حاضر شغل فعالی برای انتخاب از شرکت دریافت نشد.
              </p>
            )}
          </section>
        )}
      </div>
      ) : null}

      {selectedAssignment ? (
        <JobChangeForm
          open={jobChangeOpen}
          assignment={selectedAssignment}
          availableJobs={profile.availableJobs}
          onClose={() => setJobChangeOpen(false)}
          onCompleted={handleJobChanged}
        />
      ) : null}

      {activeTab === "performance" ? (
      <div
        id="job-profile-performance-panel"
        role="tabpanel"
      >
        {selectedAssignment ? (
          <JobPerformanceEditor
            key={`performance-${selectedAssignment.id}-${selectedAssignment.jobId}`}
            assignment={selectedAssignment}
            onUpdated={updateAssignment}
          />
        ) : (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-text-secondary">
            برای ثبت عملکرد، ابتدا یک سابقه شغلی ایجاد یا انتخاب کنید.
          </p>
        )}
      </div>
      ) : null}

      {activeTab === "competencies" ? (
      <div
        id="job-profile-competencies-panel"
        role="tabpanel"
      >
        {selectedAssignment ? (
          <JobCompetenciesEditor
            key={`competencies-${selectedAssignment.id}-${selectedAssignment.jobId}`}
            assignment={selectedAssignment}
            onUpdated={updateAssignment}
          />
        ) : (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-text-secondary">
            برای ثبت شایستگی، ابتدا یک سابقه شغلی ایجاد یا انتخاب کنید.
          </p>
        )}
      </div>
      ) : null}
    </section>
  );
}
