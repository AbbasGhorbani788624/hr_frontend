import type { ReactNode } from "react";
import type { OrgStructureRestoreConflict } from "../../../lib/orgStructureVersionTypes";

const levelTitle: Record<string, string> = {
  BLOCKING: "توقف — قبل از ایجاد نسخه باید رفع شود",
  WARNING: "هشدار — می‌توانید ادامه دهید",
  INFORMATION: "اطلاع‌رسانی",
};

const levelClass: Record<string, string> = {
  BLOCKING: "border-danger/40 bg-danger/5",
  WARNING: "border-warning/40 bg-warning/5",
  INFORMATION: "border-border bg-background/50",
};

export function RestorePreviewConflicts({
  blocking,
  warnings,
  information,
}: {
  blocking: OrgStructureRestoreConflict[];
  warnings: OrgStructureRestoreConflict[];
  information: OrgStructureRestoreConflict[];
}) {
  const sections = [
    { level: "BLOCKING", items: blocking },
    { level: "WARNING", items: warnings },
    { level: "INFORMATION", items: information },
  ].filter((section) => section.items.length > 0);

  if (sections.length === 0) {
    return (
      <p className="rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-sm text-success">
        تعارض مسدودکننده‌ای گزارش نشد؛ می‌توانید نسخه پیشنهادی بسازید.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {sections.map((section) => (
        <Section key={section.level} className={levelClass[section.level] ?? ""}>
          <h4 className="text-sm font-bold text-text-primary">{levelTitle[section.level]}</h4>
          <ul className="mt-2 space-y-2">
            {section.items.map((item, index) => (
              <li key={`${item.kind}-${index}`} className="text-sm text-text-secondary">
                <p>{item.message}</p>
                {item.remediation ? (
                  <p className="mt-1 text-xs text-text-primary">
                    <span className="font-semibold">مسیر اصلاح: </span>
                    {item.remediation}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </div>
  );
}

function Section({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-xl border p-3 ${className ?? ""}`}>{children}</div>;
}