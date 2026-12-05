import { useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../lib/api";
import { jobProfileQueryOptions } from "./personProfileQuery";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import { ProfileOrgExpectationsScopedPanel } from "./ProfileOrgExpectationsScopedPanel";
import { formatPersianDate } from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { JobAssignment, JobProfileData, JobProficiencyLevel } from "./jobProfileSchema";

type JobTab = "basic" | "performance" | "competencies";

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
    render: (assignment) => (assignment.isPrimary ? "بله" : "خیر"),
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
  const profileQuery = useQuery(jobProfileQueryOptions());
  const profile: JobProfileData | null = profileQuery.data?.data ?? null;
  const resolvedAssignmentId =
    profile?.assignments.some((item) => item.id === selectedAssignmentId)
      ? selectedAssignmentId
      : (profile?.assignments[0]?.id ?? "");

  const selectedAssignment = profile?.assignments.find(
    (item) => item.id === resolvedAssignmentId,
  );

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
        در حال دریافت اطلاعات شغل…
      </div>
    );
  }

  if (profileQuery.error && !profileQuery.data) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-surface p-6">
        <p className="text-sm leading-6 text-danger" role="alert">
          {getApiErrorMessage(
            profileQuery.error,
            "دریافت اطلاعات شغل انجام نشد.",
          )}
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
        <p className="text-sm font-semibold text-primary">شغل سازمان (فقط مشاهده)</p>
        <h2 className="mt-1 text-lg font-bold text-text-primary">
          شغل تخصیص‌یافته در شرکت
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          تعریف شغل، اهداف عملکردی و انتظارات شایستگی متعلق به سازمان است و در
          اینجا فقط نمایش داده می‌شود. سوابق بیرون از شرکت و خودارزیابی را در
          تب «پروفایل شخص» ثبت کنید. انتساب شغل توسط واحد منابع انسانی / مجوز
          «ویرایش کارمند» مدیریت می‌شود.
        </p>
      </header>

      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-text-primary">
          سوابق شغلی در شرکت
        </h3>
        <ProfileItemsTable
          columns={jobAssignmentTableColumns}
          data={profile.assignments}
          emptyMessage="هنوز شغلی از طرف سازمان به شما تخصیص داده نشده است."
          getRowId={(assignment) => assignment.id}
          selectedRowId={resolvedAssignmentId}
          onSelect={(assignment) => setSelectedAssignmentId(assignment.id)}
        />
      </div>

      <div
        className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-2"
        role="tablist"
        aria-label="بخش‌های شغل سازمان"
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

      {!selectedAssignment ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-text-secondary">
          برای مشاهدهٔ جزئیات، یک سابقهٔ شغلی در شرکت انتخاب کنید.
        </p>
      ) : null}

      {selectedAssignment && activeTab === "basic" ? (
        <JobBasicPanel assignment={selectedAssignment} />
      ) : null}

      {selectedAssignment && activeTab === "performance" ? (
        <TabPanel id="job-profile-performance-panel">
          <ProfileOrgExpectationsScopedPanel
            kind="performance"
            scope={{
              kind: "job",
              entityId: selectedAssignment.jobId,
              entityTitle: selectedAssignment.job.title,
            }}
          />
        </TabPanel>
      ) : null}

      {selectedAssignment && activeTab === "competencies" ? (
        <TabPanel id="job-profile-competencies-panel" className="space-y-5">
          <ProfileOrgExpectationsScopedPanel
            kind="competencies"
            scope={{
              kind: "job",
              entityId: selectedAssignment.jobId,
              entityTitle: selectedAssignment.job.title,
            }}
          />
          <JobCatalogCompetencies assignment={selectedAssignment} />
        </TabPanel>
      ) : null}
    </section>
  );
}

function TabPanel({
  id,
  className = "",
  children,
}: {
  id: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div id={id} role="tabpanel" className={className}>
      {children}
    </div>
  );
}

function JobBasicPanel({ assignment }: { assignment: JobAssignment }) {
  return (
    <div id="job-profile-basic-panel" role="tabpanel" className="space-y-5">
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-text-primary">
          {assignment.job.title}
        </h3>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          مشخصات کاتالوگ شغل و جزئیات انتساب شما در شرکت (بدون امکان ویرایش).
        </p>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <ReadOnlyValue label="کد شغل" value={assignment.job.code ?? ""} />
          <ReadOnlyValue
            label="شرح شغل"
            value={assignment.job.description ?? ""}
          />
          <ReadOnlyValue label="هدف شغل" value={assignment.job.purpose ?? ""} />
          <ReadOnlyValue
            label="دستهٔ استخدام"
            value={assignment.job.employmentCategory ?? ""}
          />
          <ReadOnlyValue
            label="میزان سابقه در این شغل (شرکت)"
            value={`${toFarsiNumber(assignment.experienceYears)} سال`}
          />
          <ReadOnlyValue
            label="شغل اصلی در شرکت"
            value={assignment.isPrimary ? "بله" : "خیر"}
          />
          <ReadOnlyValue
            label="سطح تسلط ثبت‌شده"
            value={proficiencyLabel(assignment.proficiencyLevel)}
          />
          <ReadOnlyValue
            label="تاریخ شروع انتساب"
            value={formatPersianDate(assignment.startDate)}
          />
          <ReadOnlyValue
            label="تاریخ پایان"
            value={formatPersianDate(assignment.endDate)}
          />
          <ReadOnlyValue
            label="وضعیت"
            value={statusLabel(assignment.status)}
          />
          <ReadOnlyValue
            label="توضیح انتساب"
            value={assignment.description ?? ""}
          />
        </dl>
      </section>
    </div>
  );
}

function JobCatalogCompetencies({ assignment }: { assignment: JobAssignment }) {
  const items = assignment.job.competencies;
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <h4 className="text-base font-bold text-text-primary">
        شایستگی‌های تعریف‌شده در کاتالوگ این شغل
      </h4>
      <p className="mt-1 text-sm text-text-secondary">
        الزامات مستقیم شغل در سامانه (غیرقابل ویرایش توسط کارمند).
      </p>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li
            key={item.competencyId}
            className="rounded-xl border border-border bg-background px-4 py-3 text-sm"
          >
            <p className="font-semibold text-text-primary">{item.name}</p>
            <p className="mt-1 text-xs text-text-secondary">
              سطح مورد نیاز شغل: {item.requiredLevel.title} (
              {toFarsiNumber(String(item.requiredLevel.level))})
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}