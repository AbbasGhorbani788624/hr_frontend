import { useState } from "react";
import { toast } from "sonner";
import { LoaderCircle, Plus } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../lib/api";
import {
  positionProfileQueryKey,
  positionProfileQueryOptions,
} from "./personProfileQuery";
import { Button } from "../ui/Button";
import {
  ProfileItemsTable,
  type ProfileTableColumn,
} from "./ProfileItemsTable";
import { PositionAssignmentForm } from "./PositionAssignmentForm";
import { PositionAssignmentActions } from "./PositionAssignmentActions";
import { PositionAssignmentStatusBadge } from "./PositionAssignmentStatusBadge";
import { PositionCompetenciesEditor } from "./PositionCompetenciesEditor";
import { PositionPerformanceEditor } from "./PositionPerformanceEditor";
import { formatPersianDate } from "./profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type {
  PositionAssignment,
  PositionAssignmentType,
  PositionProfileData,
  PositionProfileResponse,
} from "./positionProfileSchema";

type PositionTab = "basic" | "performance" | "competencies";
type AssignmentFormMode = "create" | "edit" | null;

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
      render: (assignment) =>
        formatPersianDate(assignment.endDate) || "—",
    },
    {
      id: "primary",
      header: "پست اصلی",
      render: (assignment) => assignment.isPrimary ? "بله" : "خیر",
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
  const [formMode, setFormMode] = useState<AssignmentFormMode>(null);
  const queryClient = useQueryClient();
  const profileQuery = useQuery(positionProfileQueryOptions());
  const profile: PositionProfileData | null = profileQuery.data?.data ?? null;
  const resolvedAssignmentId =
    profile?.assignments.some((item) => item.id === selectedAssignmentId)
      ? selectedAssignmentId
      : (profile?.assignments[0]?.id ?? "");

  const selectedAssignment = profile?.assignments.find(
    (item) => item.id === resolvedAssignmentId,
  );

  const updateAssignment = (updated: PositionAssignment) => {
    queryClient.setQueryData<PositionProfileResponse>(
      positionProfileQueryKey,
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

  const handleAssignmentSaved = (saved: PositionAssignment) => {
    setFormMode(null);
    setSelectedAssignmentId(saved.id);
    toast.success("انتساب پست ذخیره شد.");
    queryClient.setQueryData<PositionProfileResponse>(
      positionProfileQueryKey,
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
        در حال دریافت سوابق پست سازمانی...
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
                "دریافت سوابق پست سازمانی انجام نشد. دوباره تلاش کنید.",
              )
            : "اطلاعات پروفایل پست سازمانی در دسترس نیست."}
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
        <p className="text-sm font-semibold text-primary">پروفایل پست سازمانی</p>
        <h2 className="mt-1 text-lg font-bold text-text-primary">
          سوابق، عملکرد و شایستگی پستی
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          اطلاعات پایه، عملکرد و شایستگی‌ها برای هر انتساب پست به‌صورت مستقل
          مدیریت می‌شوند.
        </p>
      </header>

      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-text-primary">
          انتساب‌های ثبت‌شده
        </h3>
        <ProfileItemsTable
          columns={positionAssignmentTableColumns}
          data={profile.assignments}
          emptyMessage="هنوز انتسابی ثبت نشده است."
          getRowId={(assignment) => assignment.id}
          selectedRowId={resolvedAssignmentId}
          disabled={formMode !== null}
          canEdit={(assignment) =>
            assignment.status !== "CANCELLED" &&
            assignment.status !== "ENDED"
          }
          onSelect={(assignment) =>
            setSelectedAssignmentId(assignment.id)
          }
          onEdit={(assignment) => {
            setSelectedAssignmentId(assignment.id);
            setFormMode("edit");
          }}
        />
      </div>

      <div
        className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-2"
        role="tablist"
        aria-label="بخش‌های پروفایل پست سازمانی"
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

      {activeTab === "basic" ? (
      <div
        id="position-profile-basic-panel"
        role="tabpanel"
        className="space-y-5"
      >
        {formMode ? (
          <PositionAssignmentForm
            key={
              formMode === "edit"
                ? `edit-${selectedAssignment?.id ?? ""}`
                : "create"
            }
            assignment={
              formMode === "edit" ? selectedAssignment : undefined
            }
            availablePositions={profile.availablePositions}
            onCancel={() => setFormMode(null)}
            onSaved={handleAssignmentSaved}
          />
        ) : selectedAssignment ? (
          <>
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-text-primary">
                    {selectedAssignment.position.title}
                  </h3>
                  <p className="mt-1 text-sm text-text-secondary">
                    {toFarsiNumber(selectedAssignment.position.positionCode)}
                  </p>
                </div>
              </div>

              <PositionAssignmentActions
                key={`actions-${selectedAssignment.id}`}
                assignment={selectedAssignment}
                availablePositions={profile.availablePositions}
                onCompleted={() => void profileQuery.refetch()}
                onEditAssignment={() => setFormMode("edit")}
              />

              <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <ReadOnlyValue
                  label="پست سازمانی"
                  value={selectedAssignment.position.title}
                />
                <ReadOnlyValue
                  label="نوع انتساب"
                  value={assignmentTypeLabels[selectedAssignment.assignmentType]}
                />
                <ReadOnlyValue
                  label="پست اصلی فرد"
                  value={selectedAssignment.isPrimary ? "بله" : "خیر"}
                />
                <ReadOnlyValue
                  label="تاریخ شروع تصدی"
                  value={formatPersianDate(selectedAssignment.startDate)}
                />
                <ReadOnlyValue
                  label="تاریخ پایان تصدی"
                  value={formatPersianDate(selectedAssignment.endDate)}
                />
                <ReadOnlyValue
                  label="درصد تخصیص زمان"
                  value={
                    selectedAssignment.allocationPercentage == null
                      ? ""
                      : `${selectedAssignment.allocationPercentage}%`
                  }
                />
                <div className="rounded-xl border border-border bg-background p-4 sm:col-span-2">
                  <dt className="text-xs font-medium text-text-secondary">
                    وضعیت انتساب
                  </dt>
                  <dd className="mt-2">
                    <PositionAssignmentStatusBadge
                      assignment={selectedAssignment}
                    />
                  </dd>
                </div>
              </dl>
            </section>
            {selectedAssignment.status === "CANCELLED" && (
              <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6 text-text-primary">
                این انتساب لغو شده و دیگر قابل ویرایش، فعال‌سازی یا ثبت عملکرد و
                شایستگی نیست.
              </p>
            )}
            {selectedAssignment.status !== "CANCELLED" && (
              <Button
                type="button"
                onClick={() => setFormMode("create")}
                disabled={profile.availablePositions.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus aria-hidden="true" className="size-4" />
                ثبت انتساب پست دیگر
              </Button>
            )}
            <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
              <div>
                <h3 className="font-bold text-text-primary">
                  تاریخچهٔ مدیریتی انتساب
                </h3>
                <p className="mt-1 text-sm leading-6 text-text-secondary">
                  سوابق زیر فقط‌خواندنی هستند و از تاریخچهٔ حسابرسی دریافت
                  می‌شوند.
                </p>
              </div>
              {selectedAssignment.history.length === 0 ? (
                <p className="text-sm text-text-secondary">
                  هنوز اصلاح یا لغوی برای این انتساب ثبت نشده است.
                </p>
              ) : (
                <ol className="space-y-3">
                  {selectedAssignment.history.map((item) => {
                    const isCorrection =
                      item.action === "POSITION_ASSIGNMENT_CORRECTED";
                    const previousPosition = item.previousPosition;
                    const newPosition = item.newPosition;

                    return (
                      <li
                        key={item.id}
                        className="rounded-xl border border-border bg-background p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h4 className="font-semibold text-text-primary">
                            {isCorrection
                              ? "اصلاح پست ثبت‌شده"
                              : item.action ===
                                  "POSITION_ASSIGNMENT_CANCELLED"
                                ? "لغو انتساب"
                                : "حذف از فهرست"}
                          </h4>
                          <time
                            className="text-xs text-text-secondary"
                            dateTime={item.createdAt}
                          >
                            {formatPersianDate(item.createdAt)}
                          </time>
                        </div>
                        {isCorrection && (
                          <p className="mt-2 text-sm leading-6 text-text-secondary">
                            {previousPosition?.title ?? "پست قبلی ثبت نشده"}{" "}
                            ← {newPosition?.title ?? "پست جدید ثبت نشده"}
                          </p>
                        )}
                        {item.action ===
                          "POSITION_ASSIGNMENT_CANCELLED" && (
                          <p className="mt-2 text-sm leading-6 text-text-secondary">
                            پست لغوشده:{" "}
                            {previousPosition?.title ??
                              selectedAssignment.position.title}
                          </p>
                        )}
                        {item.action === "POSITION_ASSIGNMENT_DELETED" && (
                          <p className="mt-2 text-sm leading-6 text-text-secondary">
                            انتساب از پروفایل فعال حذف نرم‌افزاری شد؛ سوابق
                            وابسته حفظ شده‌اند.
                          </p>
                        )}
                        <p className="mt-2 text-sm leading-6 text-text-primary">
                          دلیل: {item.reason || "ثبت نشده"}
                        </p>
                        <p className="mt-2 text-xs text-text-secondary">
                          انجام‌دهنده: {item.actor.displayName}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </>
        ) : (
          <section className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center">
            <p className="font-semibold text-text-primary">
              هنوز انتساب پستی ثبت نشده است
            </p>
            {profile.availablePositions.length > 0 ? (
              <Button
                type="button"
                onClick={() => setFormMode("create")}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90"
              >
                <Plus aria-hidden="true" className="size-4" />
                ثبت انتساب پست
              </Button>
            ) : (
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                در حال حاضر پست فعالی برای انتخاب از شرکت دریافت نشد.
              </p>
            )}
          </section>
        )}
        {profile.deletedAssignments.length > 0 && (
          <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
            <div>
              <h3 className="font-bold text-text-primary">
                تاریخچهٔ انتساب‌های حذف‌شده
              </h3>
              <p className="mt-1 text-sm leading-6 text-text-secondary">
                این انتساب‌ها از فهرست فعال کنار گذاشته شده‌اند؛ سوابق و
                ارزیابی‌های وابسته فقط‌خواندنی باقی مانده‌اند.
              </p>
            </div>
            <ol className="space-y-3">
              {profile.deletedAssignments.map((assignment) => {
                const deletionEvent = assignment.history.find(
                  (item) => item.action === "POSITION_ASSIGNMENT_DELETED",
                );

                return (
                  <li
                    key={assignment.id}
                    className="rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-semibold text-text-primary">
                        {assignment.position.title}
                      </h4>
                      <PositionAssignmentStatusBadge
                        assignment={assignment}
                        archived
                      />
                    </div>
                    <p className="mt-1 text-sm text-text-secondary">
                      بازهٔ انتساب: {formatPersianDate(assignment.startDate)}
                      {assignment.endDate
                        ? ` تا ${formatPersianDate(assignment.endDate)}`
                        : " به بعد"}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-text-primary">
                      دلیل حذف: {assignment.deletionReason || "ثبت نشده"}
                    </p>
                    <p className="mt-1 text-xs text-text-secondary">
                      حذف توسط:{" "}
                      {deletionEvent?.actor.displayName ??
                        assignment.deletedById ??
                        "کاربر نامشخص"}
                      {" — "}
                      {assignment.deletedAt
                        ? formatPersianDate(assignment.deletedAt)
                        : deletionEvent
                          ? formatPersianDate(deletionEvent.createdAt)
                          : "زمان ثبت نشده"}
                    </p>
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm font-medium text-primary">
                        مشاهدهٔ سوابق حفظ‌شده (
                        {assignment.performance.performances.length} عملکرد،{" "}
                        {assignment.competencies.competencies.length} شایستگی)
                      </summary>
                      <div className="mt-3 space-y-3">
                        {assignment.performance.performances.length > 0 && (
                          <div>
                            <h5 className="text-sm font-semibold text-text-primary">
                              عملکرد
                            </h5>
                            <ul className="mt-1 list-inside list-disc space-y-1 text-sm text-text-secondary">
                              {assignment.performance.performances.map(
                                (performance) => (
                                  <li key={performance.id}>
                                    {performance.title}
                                    {performance.actualResult
                                      ? ` — ${performance.actualResult}`
                                      : ""}
                                  </li>
                                ),
                              )}
                            </ul>
                          </div>
                        )}
                        {assignment.competencies.competencies.length > 0 && (
                          <div>
                            <h5 className="text-sm font-semibold text-text-primary">
                              شایستگی
                            </h5>
                            <ul className="mt-1 list-inside list-disc space-y-1 text-sm text-text-secondary">
                              {assignment.competencies.competencies.map(
                                (competency) => (
                                  <li key={competency.id}>
                                    {competency.competencyName} —{" "}
                                    {competency.selfLevelTitle}
                                    {competency.evidence
                                      ? ` — ${competency.evidence}`
                                      : ""}
                                  </li>
                                ),
                              )}
                            </ul>
                          </div>
                        )}
                        {assignment.performance.performances.length === 0 &&
                          assignment.competencies.competencies.length ===
                            0 && (
                            <p className="text-sm text-text-secondary">
                              سابقهٔ عملکرد یا شایستگی برای این انتساب ثبت نشده
                              است.
                            </p>
                          )}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>
      ) : null}

      {activeTab === "performance" ? (
      <div
        id="position-profile-performance-panel"
        role="tabpanel"
      >
        {selectedAssignment?.status === "CANCELLED" ? (
          <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6 text-text-primary">
            عملکرد انتساب لغوشده فقط‌خواندنی است و امکان ویرایش ندارد.
          </p>
        ) : selectedAssignment ? (
          <PositionPerformanceEditor
            key={`performance-${selectedAssignment.id}-${selectedAssignment.positionId}`}
            assignment={selectedAssignment}
            onUpdated={updateAssignment}
          />
        ) : (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-text-secondary">
            برای ثبت عملکرد، ابتدا یک انتساب پست ایجاد یا انتخاب کنید.
          </p>
        )}
      </div>
      ) : null}

      {activeTab === "competencies" ? (
      <div
        id="position-profile-competencies-panel"
        role="tabpanel"
      >
        {selectedAssignment?.status === "CANCELLED" ? (
          <p className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6 text-text-primary">
            شایستگی‌های انتساب لغوشده فقط‌خواندنی هستند و امکان ویرایش ندارند.
          </p>
        ) : selectedAssignment ? (
          <PositionCompetenciesEditor
            key={`competencies-${selectedAssignment.id}-${selectedAssignment.positionId}`}
            assignment={selectedAssignment}
            onUpdated={updateAssignment}
          />
        ) : (
          <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-text-secondary">
            برای ثبت شایستگی، ابتدا یک انتساب پست ایجاد یا انتخاب کنید.
          </p>
        )}
      </div>
      ) : null}
    </section>
  );
}
