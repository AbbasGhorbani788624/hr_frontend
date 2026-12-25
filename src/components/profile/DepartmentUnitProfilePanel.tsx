import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../lib/api";
import { selfAssignedProfileContentQueryOptions } from "./profileInsightsQuery";
import { AssignedProfileContentPanel } from "./AssignedProfileContentPanel";

export function DepartmentUnitProfilePanel({
  showPerformanceAndCompetencies = true,
}: {
  showPerformanceAndCompetencies?: boolean;
}) {
  const query = useQuery(selfAssignedProfileContentQueryOptions());
  const department = query.data?.department;

  if (query.isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-text-secondary">
        <LoaderCircle className="mx-auto mb-2 size-5 animate-spin" />
        در حال بارگذاری اطلاعات واحد سازمانی…
      </div>
    );
  }

  if (query.isError) {
    return (
      <p className="rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger" role="alert">
        {getApiErrorMessage(query.error, "دریافت اطلاعات واحد سازمانی انجام نشد.")}
      </p>
    );
  }

  if (!department) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-sm text-text-secondary">
        برای انتساب فعال شما واحد سازمانی مشخصی ثبت نشده است.
      </p>
    );
  }

  return (
    <section className="space-y-5">
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <header>
          <p className="text-sm font-semibold text-primary">واحد سازمانی من</p>
          <h2 className="mt-1 text-lg font-bold text-text-primary">{department.name}</h2>
        </header>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <ReadOnlyField label="کد واحد" value={department.code} />
          <ReadOnlyField label="شرح" value={department.description} />
          <ReadOnlyField label="ماموریت" value={department.mission} />
          <ReadOnlyField label="فرایند" value={department.process} />
          <ReadOnlyField
            label="توضیحات تکمیلی"
            value={department.supplementaryDescription}
          />
        </dl>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <RelatedItems title="پست‌های سازمانی واحد">
          {department.positions.length === 0 ? (
            <EmptyMessage>پست فعالی برای این واحد ثبت نشده است.</EmptyMessage>
          ) : (
            <ul className="space-y-2">
              {department.positions.map((position) => (
                <li key={position.id} className="rounded-lg border border-border px-3 py-2 text-sm">
                  <span className="font-semibold text-text-primary">{position.title}</span>
                  <span className="mr-2 text-xs text-text-secondary">{position.positionCode}</span>
                </li>
              ))}
            </ul>
          )}
        </RelatedItems>
        <RelatedItems title="افراد و جایگاه‌های فعال در واحد">
          {department.people.length === 0 ? (
            <EmptyMessage>فردی با انتساب فعال به این واحد ثبت نشده است.</EmptyMessage>
          ) : (
            <ul className="space-y-2">
              {department.people.map((person, index) => (
                <li
                  key={`${person.employeeId}-${person.position.id}-${index}`}
                  className="rounded-lg border border-border px-3 py-2"
                >
                  <p className="text-sm font-semibold text-text-primary">{person.name}</p>
                  <p className="mt-1 text-xs text-text-secondary">
                    {person.position.title} · {person.position.positionCode}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </RelatedItems>
      </section>

      {department.positionRelations.length > 0 ? (
        <RelatedItems title="روابط پست‌ها در واحد">
          <ul className="space-y-2">
            {department.positionRelations.map((relation) => {
              const parent = department.positions.find(
                (position) => position.id === relation.parentPositionId,
              );
              const child = department.positions.find(
                (position) => position.id === relation.childPositionId,
              );
              return (
                <li key={relation.id} className="rounded-lg border border-border px-3 py-2 text-sm">
                  <span className="font-semibold text-text-primary">{parent?.title ?? "—"}</span>
                  <span className="mx-2 text-text-secondary">←</span>
                  <span className="font-semibold text-text-primary">{child?.title ?? "—"}</span>
                  <span className="mr-2 text-xs text-text-secondary">({relation.relationType})</span>
                  {relation.description ? (
                    <p className="mt-1 text-xs text-text-secondary">{relation.description}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </RelatedItems>
      ) : null}

      {showPerformanceAndCompetencies ? (
        <>
          <AssignedProfileContentPanel
            kind="performance"
            scope="DEPARTMENT"
            title={`اهداف عملکردی واحد ${department.name}`}
          />
          <AssignedProfileContentPanel
            kind="competencies"
            scope="DEPARTMENT"
            title={`شایستگی‌های واحد ${department.name}`}
          />
        </>
      ) : null}
    </section>
  );
}

function ReadOnlyField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <dt className="text-xs font-medium text-text-secondary">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap text-sm text-text-primary">{value || "ثبت نشده"}</dd>
    </div>
  );
}

function RelatedItems({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-bold text-text-primary">{title}</h3>
      {children}
    </section>
  );
}

function EmptyMessage({ children }: { children: ReactNode }) {
  return <p className="text-sm text-text-secondary">{children}</p>;
}
