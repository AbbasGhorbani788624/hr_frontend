import { Link } from "react-router";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { SetupStepList } from "../components/onboarding/SetupStepList";
import { useSetupProgress } from "../hooks/useSetupProgress";

const quickLinks = [
  {
    title: "واحدهای سازمانی",
    body: "ساخت واحد سازمانی و مشاهده اطلاعات مرتبط با آن.",
    to: "/organization",
  },
  {
    title: "نیروی انسانی",
    body: "پست، شغل و ارتباط آن‌ها.",
    to: "/workforce",
  },
  {
    title: "عملکرد و شایستگی",
    body: "مدیریت اهداف و شایستگی‌های هر مالک سازمانی.",
    to: "/expectations",
  },
  {
    title: "کارکنان",
    body: "فهرست کارمندان و انتساب پست با واحد سازمانی.",
    to: "/users",
  },
];

export function CompanyAdminDashboardPage() {
  const { companyId, companyName } = useCompany();
  const progressQuery = useSetupProgress(companyId);

  return (
    <CompanyAdminPage
      title="راه‌اندازی و داشبورد مدیر شرکت"
      subtitle={`برای شرکت «${companyName}» اطلاعات پایه و ساختار را ثبت کنید، سپس اهداف عملکرد و شایستگی‌های هر مالک را مدیریت کنید.`}
      guide="مدیریت عملکرد و شایستگی برای شرکت، واحد، پست، شغل و کارمند در یک صفحه انجام می‌شود."
    >
      <div className="grid gap-5 lg:grid-cols-5">
        <section className="space-y-4 lg:col-span-3">
          <h2 className="text-sm font-bold text-text-primary">
            چک‌لیست راه‌اندازی
          </h2>
          <SetupStepList
            steps={progressQuery.data ?? []}
            isLoading={progressQuery.isLoading}
          />
        </section>
        <section className="space-y-3 lg:col-span-2">
          <h2 className="text-sm font-bold text-text-primary">میانبرها</h2>
          <ul className="space-y-2">
            {quickLinks.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="block rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:border-primary/30 hover:bg-primary-light/10"
                >
                  <span className="text-sm font-semibold text-text-primary">
                    {item.title}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-text-secondary">
                    {item.body}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="rounded-xl border border-border bg-background px-4 py-3 text-xs leading-6 text-text-secondary">
            <strong className="font-semibold text-text-primary">
              سه مسیر داده:
            </strong>
            <br />
            اهداف عملکرد · شایستگی مدیر · شایستگی AI (مجزا)
          </div>
        </section>
      </div>
    </CompanyAdminPage>
  );
}
