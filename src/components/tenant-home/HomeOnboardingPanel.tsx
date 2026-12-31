import { Link } from "react-router";
import { ChevronLeft, Compass } from "lucide-react";
import type { TenantHomeOnboardingFocusItem } from "../../tenant-home/types";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type HomeOnboardingPanelProps = {
  items: TenantHomeOnboardingFocusItem[];
};

export function HomeOnboardingPanel({ items }: HomeOnboardingPanelProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-onboarding-title"
      className="rounded-2xl border border-primary/25 bg-primary-light/20 p-5"
    >
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
          <Compass className="size-5" aria-hidden />
        </span>
        <div>
          <h2 id="home-onboarding-title" className="text-base font-semibold text-text-primary">
            راه‌اندازی سازمان
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            قبل از تمرکز روی چرخه عملکرد، این موارد را تکمیل کنید.
          </p>
        </div>
      </div>
      <ul className="space-y-2">
        {items.slice(0, 5).map((item) => (
          <li key={item.id}>
            <Link
              to={item.to}
              className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-surface px-4 py-3 transition hover:border-primary/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary">{item.titleFa}</p>
                <p className="mt-0.5 text-xs text-text-secondary">{item.descriptionFa}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {item.count != null ? (
                  <span className="rounded-lg bg-warning-subtle px-2 py-0.5 text-sm font-bold tabular-nums text-warning">
                    {toFarsiNumber(String(item.count))}
                  </span>
                ) : null}
                <ChevronLeft className="size-4 text-primary" aria-hidden />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}