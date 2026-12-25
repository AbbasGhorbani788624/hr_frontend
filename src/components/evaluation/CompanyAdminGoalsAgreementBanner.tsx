import { ShieldCheck } from "lucide-react";

export function CompanyAdminGoalsAgreementBanner() {
  return (
    <section
      className="rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/5 to-surface p-4 shadow-sm sm:p-5"
      aria-labelledby="company-admin-goals-agreement-heading"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <ShieldCheck className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2
            id="company-admin-goals-agreement-heading"
            className="font-bold text-text-primary"
          >
            توافق سه‌طرفهٔ اهداف (مدیر شرکت)
          </h2>
          <p className="mt-1 text-xs leading-6 text-text-secondary">
            پس از ارسال اهداف توسط ارزیاب، بازبینی و تأیید شما همراه با تأیید
            ارزیاب لازم است؛ سپس ارزیابی‌شونده می‌تواند تأیید نهایی کند. هر
            ویرایش محتوا، تأییدهای ثبت‌شده را دوباره از ابتدا می‌خواهد.
          </p>
        </div>
      </div>
    </section>
  );
}