import { useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../lib/api";
import { positionProfileQueryOptions } from "./personProfileQuery";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import { ProfileOrgExpectationsScopedPanel } from "./ProfileOrgExpectationsScopedPanel";
import { PositionAssignmentStatusBadge } from "./PositionAssignmentStatusBadge";
import { formatPersianDate } from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type {
  PositionAssignment,
  PositionAssignmentType,
  PositionProfileData,
} from "./positionProfileSchema";

type PositionTab = "basic" | "performance" | "competencies";

const tabClassName =
  "rounded-xl px-4 py-2 text-sm font-semibold transition-colors";

const assignmentTypeLabels: Record<PositionAssignmentType, string> = {
  PRIMARY: "اصلی",
  TEMPORARY: "موقت",
  PROJECT: "پروژه‌ای",
};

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
      id: "type",
      header: "نوع انتساب",
      render: (assignment) => assignmentTypeLabels[assignment.assignmentType],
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
      id: "status",
      header: "وضعیت",
      render: (assignment) => (
        <PositionAssignmentStatusBadge assignment={assignment} />
      ),
    },
  ];

export function PositionProfileSection({
  activeTab,
  onTabChange,
}: {
  activeTab: PositionTab;
  onTabChange: (tab: PositionTab) => void;
}) {
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const profileQuery = useQuery(positionProfileQueryOptions());
  const profile: PositionProfileData | null = profileQuery.data?.data ?? null;
  const resolvedAssignmentId =
    profile?.assignments.some((item) => item.id === selectedAssignmentId)
      ? selectedAssignmentId
      : (profile?.assignments[0]?.id ?? "");

  const selectedAssignment = profile?.assignments.find(
    (item) => item.id === resolvedAssignmentId,
  );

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
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">
          پست سازمانی (فقط مشاهده)
        </p>
        <h2 className="mt-1 text-lg font-bold text-text-primary">
          جایگاه تخصیص‌یافته در ساختار
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          پست جایگاه مشخص در سازمان است و جدا از «شغل» تعریف می‌شود. تعریف پست و
          انتظارات آن متعلق به سازمان است. خودارزیابی و دستاوردها در تب «پروفایل
          شخص» ثبت می‌شوند. انتساب پست با مجوز «انتساب پست» مدیریت می‌شود.
        </p>
      </header>

      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-text-primary">
          انتساب‌های فعال
        </h3>
        <ProfileItemsTable
          columns={positionAssignmentTableColumns}
          data={profile.assignments}
          emptyMessage="هنوز پستی از طرف سازمان به شما تخصیص داده نشده است."
          getRowId={(assignment) => assignment.id}
          selectedRowId={resolvedAssignmentId}
          onSelect={(assignment) => setSelectedAssignmentId(assignment.id)}
        />
      </div>

      <TabBar activeTab={activeTab} onTabChange={onTabChange} />

      {!selectedAssignment ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-text-secondary">
          برای مشاهدهٔ جزئیات، یک انتساب انتخاب کنید.
        </p>
      ) : null}

      {selectedAssignment && activeTab === "basic" ? (
        <PositionBasicPanel assignment={selectedAssignment} />
      ) : null}

      {selectedAssignment && activeTab === "performance" ? (
        <TabPanel id="position-profile-performance-panel">
          <ProfileOrgExpectationsScopedPanel
            kind="performance"
            scope={{
              kind: "position",
              entityId: selectedAssignment.positionId,
              entityTitle: selectedAssignment.position.title,
            }}
          />
        </TabPanel>
      ) : null}

      {selectedAssignment && activeTab === "competencies" ? (
        <TabPanel id="position-profile-competencies-panel" className="space-y-5">
          <ProfileOrgExpectationsScopedPanel
            kind="competencies"
            scope={{
              kind: "position",
              entityId: selectedAssignment.positionId,
              entityTitle: selectedAssignment.position.title,
            }}
          />
          <PositionCatalogCompetencies assignment={selectedAssignment} />
        </TabPanel>
      ) : null}

      {activeTab === "basic" && profile.deletedAssignments.length > 0 ? (
        <DeletedAssignmentsArchive items={profile.deletedAssignments} />
      ) : null}
    </section>
  );
}

function TabBar({
  activeTab,
  onTabChange,
}: {
  activeTab: PositionTab;
  onTabChange: (tab: PositionTab) => void;
}) {
  return (
    <div
      className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-2"
      role="tablist"
      aria-label="بخش‌های پست سازمانی"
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
          aria-controls={`position-profile-${tab}-panel`}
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

function PositionBasicPanel({ assignment }: { assignment: PositionAssignment }) {
  const pos = assignment.position;
  return (
    <div id="position-profile-basic-panel" role="tabpanel" className="space-y-5">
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
            label="سطح مدیریت"
            value={pos.managementLevel ?? ""}
          />
          <ReadOnlyValue
            label="نوع انتساب"
            value={assignmentTypeLabels[assignment.assignmentType]}
          />
          <ReadOnlyValue
            label="پست اصلی"
            value={assignment.isPrimary ? "بله" : "خیر"}
          />
          <ReadOnlyValue
            label="درصد تخصیص"
            value={
              assignment.allocationPercentage != null
                ? `${toFarsiNumber(String(assignment.allocationPercentage))}٪`
                : ""
            }
          />
          <ReadOnlyValue
            label="تاریخ شروع"
            value={formatPersianDate(assignment.startDate)}
          />
          <ReadOnlyValue
            label="تاریخ پایان"
            value={formatPersianDate(assignment.endDate)}
          />
          <ReadOnlyValue
            label="وضعیت"
            value={assignment.status}
          />
        </dl>
      </section>
    </div>
  );
}

function PositionCatalogCompetencies({
  assignment,
}: {
  assignment: PositionAssignment;
}) {
  const items = assignment.position.competencies;
  if (items.length === 0) {
    return null;
  }
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <h4 className="text-base font-bold text-text-primary">
        شایستگی‌های تعریف‌شده برای این پست
      </h4>
      <ul className="mt-4 space-y-3">
        {items.map((item) => (
          <li
            key={item.competencyId}
            className="rounded-xl border border-border bg-background px-4 py-3 text-sm"
          >
            <p className="font-semibold">{item.name}</p>
            <p className="mt-1 text-xs text-text-secondary">
              سطح مورد نیاز: {item.requiredLevel.title}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DeletedAssignmentsArchive({
  items,
}: {
  items: PositionProfileData["deletedAssignments"];
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <h3 className="font-bold text-text-primary">انتساب‌های حذف‌شده (آرشیو)</h3>
      <p className="mt-1 text-sm text-text-secondary">
        فقط برای مراجعه — غیرقابل ویرایش.
      </p>
      <ul className="mt-4 space-y-3">
        {items.map((assignment) => (
          <li
            key={assignment.id}
            className="rounded-xl border border-border bg-background p-4 text-sm"
          >
            <span className="font-semibold">{assignment.position.title}</span>
            <p className="mt-1 text-text-secondary">
              {formatPersianDate(assignment.startDate)}
              {assignment.endDate
                ? ` — ${formatPersianDate(assignment.endDate)}`
                : ""}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}