import { LoaderCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../lib/api";
import { positionProfileQueryOptions } from "./personProfileQuery";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import { PositionAssignmentStatusBadge } from "./PositionAssignmentStatusBadge";
import {
  formatAssignmentEndDate,
  formatPersianDate,
} from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { PositionAssignment, PositionProfileData } from "./positionProfileSchema";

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

const positionAssignmentTableColumns: ProfileTableColumn<PositionAssignment>[] =
  [
    {
      id: "position",
      header: "پست سازمانی",
      render: (assignment) => assignment.position.title,
    },
    {
      id: "positionCode",
      header: "کد پست",
      render: (assignment) => assignment.position.positionCode ?? "—",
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
      render: (assignment) => (
        <PositionAssignmentStatusBadge assignment={assignment} />
      ),
    },
  ];

export function PositionProfileSection() {
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const profileQuery = useQuery(positionProfileQueryOptions());
  const profile: PositionProfileData | null = profileQuery.data?.data ?? null;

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
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary">
        <LoaderCircle className="mx-auto mb-3 size-5 animate-spin text-primary" />
        در حال دریافت اطلاعات پست…
      </div>
    );
  }

  if (profileQuery.error && !profileQuery.data) {
    return (
      <div className="rounded-2xl border border-danger/30 bg-surface p-6">
        <p className="text-sm text-danger" role="alert">
          {getApiErrorMessage(
            profileQuery.error,
            "دریافت اطلاعات پست انجام نشد.",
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
          <p className="text-xs font-semibold text-primary">پست فعلی سازمانی</p>
          <p className="mt-1 text-lg font-bold text-text-primary">
            {activeAssignment.position.title}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            از {formatPersianDate(activeAssignment.startDate)} · ادامه دارد
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-5 text-sm text-text-secondary">
          پست فعالی برای شما ثبت نشده است.
        </div>
      )}

      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-text-primary">
          تاریخچهٔ پست سازمانی
        </h3>
        <p className="text-sm leading-6 text-text-secondary">
          انتقال بین پست‌ها با ثبت پایان تصدی قبلی و شروع تصدی جدید انجام
          می‌شود؛ از این صفحه فقط مشاهده می‌کنید.
        </p>
        <ProfileItemsTable
          columns={positionAssignmentTableColumns}
          data={sortedAssignments}
          emptyMessage="هنوز سابقهٔ پست سازمانی ثبت نشده است."
          getRowId={(assignment) => assignment.id}
          selectedRowId={resolvedAssignmentId}
          rowSelection
          onSelect={(assignment) => setSelectedAssignmentId(assignment.id)}
        />
      </div>

      {!selectedAssignment ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-text-secondary">
          برای جزئیات پست، یک سابقه را از جدول انتخاب کنید.
        </p>
      ) : (
        <PositionBasicPanel assignment={selectedAssignment} />
      )}
    </section>
  );
}

function PositionBasicPanel({ assignment }: { assignment: PositionAssignment }) {
  const pos = assignment.position;
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-bold text-text-primary">{pos.title}</h3>
      <dl className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <ReadOnlyValue label="کد پست" value={pos.positionCode ?? ""} />
        <ReadOnlyValue label="شرح پست" value={pos.description ?? ""} />
        <ReadOnlyValue
          label="واحد سازمانی"
          value={pos.department?.name ?? ""}
        />
        <ReadOnlyValue label="نوع پست" value={pos.positionType ?? ""} />
        <ReadOnlyValue
          label="شروع تصدی"
          value={formatPersianDate(assignment.startDate)}
        />
        <ReadOnlyValue
          label="پایان تصدی"
          value={formatAssignmentEndDate(assignment.endDate)}
        />
        <ReadOnlyValue label="وضعیت" value={assignment.status} />
      </dl>
    </section>
  );
}