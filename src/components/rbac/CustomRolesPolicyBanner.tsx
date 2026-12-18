import { ShieldAlert } from "lucide-react";
import type { PermissionCatalogItem } from "../../rbac/permissionCatalog";

type CustomRolesPolicyBannerProps = {
  systemManaged: PermissionCatalogItem[];
};

export function CustomRolesPolicyBanner({
  systemManaged,
}: CustomRolesPolicyBannerProps) {
  const evaluationManaged = systemManaged.filter(
    (item) => item.module === "evaluation",
  );

  if (evaluationManaged.length === 0) {
    return null;
  }

  return (
    <aside
      className="rounded-2xl border border-warning/30 bg-warning/5 p-4 sm:p-5"
      aria-labelledby="custom-roles-policy-title"
    >
      <div className="flex gap-3">
        <ShieldAlert
          className="mt-0.5 size-5 shrink-0 text-warning"
          aria-hidden="true"
        />
        <div>
          <h2
            id="custom-roles-policy-title"
            className="text-sm font-bold text-text-primary"
          >
            محدودیت نقش سفارشی
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            مدیریت ارزیابی ۳۶° (دوره، تخصیص، قالب، انتشار نتیجه) فقط با نقش{" "}
            <strong className="font-semibold text-text-primary">مدیر شرکت</strong>{" "}
            انجام می‌شود و در نقش سفارشی قابل انتساب نیست.
          </p>
          <ul className="mt-3 list-inside list-disc space-y-1 text-xs leading-5 text-text-secondary">
            {evaluationManaged.slice(0, 4).map((item) => (
              <li key={item.code}>{item.description}</li>
            ))}
            {evaluationManaged.length > 4 ? (
              <li>و {evaluationManaged.length - 4} مجوز سیستمی دیگر…</li>
            ) : null}
          </ul>
        </div>
      </div>
    </aside>
  );
}