import { Target } from "lucide-react";
import { DepartmentExpectationWorkflow } from "./DepartmentExpectationWorkflow";

type ScopeCard = {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  badge?: string;
};

const scopes: ScopeCard[] = [
  {
    id: "COMPANY",
    title: "شرکت",
    description: "اهداف و شایستگی در سطح کل سازمان",
    enabled: false,
    badge: "فاز بعد",
  },
  {
    id: "DEPARTMENT",
    title: "واحد سازمانی",
    description: "انتظار شایستگی برای واحد — فعال در فاز ۱",
    enabled: true,
  },
  {
    id: "POSITION",
    title: "پست",
    description: "انتظار در سطح پست سازمانی",
    enabled: false,
    badge: "فاز بعد",
  },
  {
    id: "JOB",
    title: "شغل",
    description: "انتظار در سطح شغل",
    enabled: false,
    badge: "فاز بعد",
  },
  {
    id: "EMPLOYEE",
    title: "کارمند",
    description: "نسخهٔ اختصاصی + پیشنهاد AI",
    enabled: false,
    badge: "بعد از بک‌اند AI",
  },
];

export function ExpectationScopeHub({ companyId }: { companyId: string }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {scopes.map((scope) => (
          <div
            key={scope.id}
            className={`rounded-xl border px-3 py-3 ${
              scope.enabled
                ? "border-primary bg-primary-light/20"
                : "border-border bg-surface opacity-80"
            }`}
          >
            <div className="flex items-center gap-2">
              <Target className="size-4 text-primary" aria-hidden="true" />
              <span className="text-sm font-bold text-text-primary">{scope.title}</span>
            </div>
            <p className="mt-2 text-[11px] leading-4 text-text-secondary">
              {scope.description}
            </p>
            {scope.badge ? (
              <span className="mt-2 inline-block rounded-md bg-background px-2 py-0.5 text-[10px] text-text-secondary">
                {scope.badge}
              </span>
            ) : null}
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-primary/25 bg-surface p-5">
        <h2 className="text-sm font-bold text-text-primary">
          تعریف انتظار شایستگی — واحد سازمانی
        </h2>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          اهداف عملکرد در همین بخش و در فاز بعد به‌صورت کارت‌های بالا باز
          می‌شوند. الان فقط workflow شایستگی واحد فعال است.
        </p>
        <div className="mt-4">
          <DepartmentExpectationWorkflow companyId={companyId} />
        </div>
      </section>
    </div>
  );
}