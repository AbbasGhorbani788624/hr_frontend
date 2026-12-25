import { LoaderCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../lib/api";
import { jobProfileQueryOptions } from "./personProfileQuery";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import {
  formatAssignmentEndDate,
  formatPersianDate,
} from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { JobAssignment, JobProfileData } from "./jobProfileSchema";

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
  return status === "ACTIVE" ? "فعال" : "پایان‌یافته";
}

const jobAssignmentTableColumns: ProfileTableColumn<JobAssignment>[] = [
  {
    id: "job",
    header: "عنوان شغل",
    render: (assignment) => assignment.job.title,
  },
  {
    id: "jobCode",
    header: "کد شغل",
    render: (assignment) => assignment.job.code ?? "—",
  },
  {
    id: "start",
    header: "شروع",
    render: (assignment) => formatPersianDate(assignment.startDate),
  },
  {
    id: "end",
    header: "پایان",
    render: (assignment) => formatAssignmentEndDate(assignment.endDate),
  },
  {
    id: "status",
    header: "وضعیت",
    render: (assignment) => statusLabel(assignment.status),
  },
];

export function JobProfileSection() {
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const profileQuery = useQuery(jobProfileQueryOptions());
  const profile: JobProfileData | null = profileQuery.data?.data ?? null;

  const sortedAssignments = useMemo(() => {
    if (!profile?.assignments) {
      return [];
    }
    return [...profile.assignments].sort((a, b) =>
      b.startDate.localeCompare(a.startDate),
    );
  }, [profile?.assignments]);

  const resolvedAssignmentId =
    sortedAssignments.some((item) => item.id === selectedAssignmentId)
      ? selectedAssignmentId
      : (sortedAssignments[0]?.id ?? "");

  const selectedAssignment = sortedAssignments.find(
    (item) => item.id === resolvedAssignmentId,
  );

  const activeAssignment =
    sortedAssignments.find((item) => item.status === "ACTIVE" && !item.endDate) ??
    sortedAssignments.find((item) => item.status === "ACTIVE");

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
      {activeAssignment ? (
        <div className="rounded-2xl border border-primary/30 bg-primary-light/20 p-5">
          <p className="text-xs font-semibold text-primary">شغل فعلی در شرکت</p>
          <p className="mt-1 text-lg font-bold text-text-primary">
            {activeAssignment.job.title}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            از {formatPersianDate(activeAssignment.startDate)} · ادامه دارد
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-5 text-sm text-text-secondary">
          شغل فعالی برای شما ثبت نشده است.
        </div>
      )}

      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-text-primary">
          تاریخچهٔ شغل در شرکت
        </h3>
        <p className="text-sm leading-6 text-text-secondary">
          هر سابقهٔ شغلی بازهٔ مستقل دارد؛ تغییر پست سازمانی لزوماً با تغییر شغل
          هم‌زمان نیست.
        </p>
        <ProfileItemsTable
          columns={jobAssignmentTableColumns}
          data={sortedAssignments}
          emptyMessage="هنوز سابقهٔ شغلی در شرکت ثبت نشده است."
          getRowId={(assignment) => assignment.id}
          selectedRowId={resolvedAssignmentId}
          rowSelection
          onSelect={(assignment) => setSelectedAssignmentId(assignment.id)}
        />
      </div>

      {!selectedAssignment ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-text-secondary">
          برای جزئیات کاتالوگ، یک سابقه را از جدول انتخاب کنید.
        </p>
      ) : (
        <JobBasicPanel assignment={selectedAssignment} />
      )}
    </section>
  );
}

function JobBasicPanel({ assignment }: { assignment: JobAssignment }) {
  const job = assignment.job;
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-bold text-text-primary">{job.title}</h3>
      <p className="mt-2 text-sm leading-6 text-text-secondary">
        تعریف شغل در کاتالوگ سازمان (فقط مشاهده). ویرایش انتساب از مسیر واحد
        منابع انسانی / ساختار انجام می‌شود.
      </p>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <ReadOnlyValue label="کد شغل" value={job.code ?? ""} />
        <ReadOnlyValue
          label="دستهٔ استخدام"
          value={job.employmentCategory ?? ""}
        />
        <ReadOnlyValue
          label="شروع انتساب"
          value={formatPersianDate(assignment.startDate)}
        />
        <ReadOnlyValue
          label="پایان انتساب"
          value={formatAssignmentEndDate(assignment.endDate)}
        />
        <ReadOnlyValue label="وضعیت" value={statusLabel(assignment.status)} />
        <ReadOnlyValue
          label="توضیح تکمیلی"
          value={job.supplementaryDescription ?? ""}
        />
        {assignment.description ? (
          <ReadOnlyValue label="یادداشت انتساب" value={assignment.description} />
        ) : null}
      </dl>
    </section>
  );
}