import { Button } from "../ui/Button";
import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  employeeOrgPlacementQueryOptions,
  selfOrgPlacementQueryOptions,
} from "./profileInsightsQuery";
import { OrgDepartmentFlow } from "./org-placement/OrgDepartmentFlow";
import { OrgMyPlacementFlow } from "./org-placement/OrgMyPlacementFlow";
import { OrgReportingFlow } from "./org-placement/OrgReportingFlow";
import { defaultCollapsedSubordinateIds } from "./org-placement/reportingFlowDefaults";

type ViewId = "placement" | "reporting" | "department";

const views: { id: ViewId; title: string; description: string }[] = [
  {
    id: "placement",
    title: "جایگاه من",
    description: "شرکت، واحد، پست، شما و شغل مرتبط",
  },
  {
    id: "reporting",
    title: "ساختار مدیریتی",
    description: "مدیران بالادستی و زیرمجموعه‌ها",
  },
  {
    id: "department",
    title: "ساختار واحدهای سازمانی",
    description: "مسیر واحد، هم‌سطح‌ها و زیرواحدها",
  },
];

export function ProfileOrgPlacementSection({
  mode = { type: "self" },
}: {
  mode?:
    | { type: "self" }
    | { type: "employee"; companyId: string; employeeId: string };
}) {
  const selfQuery = useQuery({
    ...selfOrgPlacementQueryOptions(),
    enabled: mode.type === "self",
  });
  const employeeQuery = useQuery({
    ...employeeOrgPlacementQueryOptions(
      mode.type === "employee" ? mode.companyId : "",
      mode.type === "employee" ? mode.employeeId : "",
    ),
    enabled: mode.type === "employee",
  });

  const query = mode.type === "self" ? selfQuery : employeeQuery;
  const [openViews, setOpenViews] = useState<Set<ViewId>>(
    () => new Set<ViewId>(["placement", "reporting"]),
  );

  const adminEmployeeLinks = mode.type === "employee";

  const reportingInitialCollapsed = useMemo(
    () =>
      query.data
        ? defaultCollapsedSubordinateIds(query.data.subordinateTree)
        : new Set<string>(),
    [query.data],
  );

  if (query.isLoading) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary">
        <LoaderCircle className="mx-auto mb-2 size-5 animate-spin" />
        در حال بارگذاری جایگاه سازمانی…
      </section>
    );
  }

  if (query.isError || !query.data) {
    return (
      <section className="rounded-2xl border border-danger/30 bg-surface p-6">
        <p className="text-sm text-danger" role="alert">
          {getApiErrorMessage(
            query.error,
            "بارگذاری جایگاه سازمانی انجام نشد.",
          )}
        </p>
      </section>
    );
  }

  const data = query.data;

  return (
    <section className="space-y-4" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">
          جایگاه من در سازمان
        </p>
        <h2 className="mt-1 text-lg font-bold text-text-primary">
          {data.company?.name ?? "سازمان"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          نمای گرافیکی فقط‌خواندنی بر اساس انتساب‌های فعال و روابط رسمی در تاریخ{" "}
          {toFarsiNumber(data.asOfDate)}.
        </p>
      </header>

      <div className="space-y-2">
        {views.map((view) => (
          <CollapsiblePanel
            key={view.id}
            title={view.title}
            description={view.description}
            isOpen={openViews.has(view.id)}
            onOpenChange={(open) => {
              setOpenViews((current) => {
                const next = new Set(current);
                if (open) {
                  next.add(view.id);
                } else {
                  next.delete(view.id);
                }
                return next;
              });
            }}
          >
            {view.id === "placement" ? (
              <OrgMyPlacementFlow data={data} />
            ) : null}
            {view.id === "reporting" ? (
              <OrgReportingFlow
                key={data.employee?.id ?? "reporting"}
                data={data}
                adminEmployeeLinks={adminEmployeeLinks}
                initialCollapsed={reportingInitialCollapsed}
              />
            ) : null}
            {view.id === "department" ? (
              <OrgDepartmentFlow data={data} />
            ) : null}
          </CollapsiblePanel>
        ))}
      </div>
    </section>
  );
}

function CollapsiblePanel({
  title,
  description,
  children,
  isOpen,
  onOpenChange,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface shadow-sm">
      <Button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right sm:px-5"
        aria-expanded={isOpen}
        onClick={() => onOpenChange(!isOpen)}
      >
        <span className="min-w-0">
          <span className="block text-sm font-bold text-text-primary">
            {title}
          </span>
          {description ? (
            <span className="mt-0.5 block text-xs text-text-secondary">
              {description}
            </span>
          ) : null}
        </span>
        <ChevronDown
          className={`size-5 shrink-0 text-text-secondary transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </Button>
      {isOpen ? (
        <div className="border-t border-border px-2 py-4 sm:px-4">
          {children}
        </div>
      ) : null}
    </div>
  );
}
