export function VersionLifecycleExplainer({
  phase,
}: {
  phase: "approval" | "publication" | "activation";
}) {
  if (phase === "approval") {
    return (
      <p className="text-xs leading-5 text-text-secondary">
        <span className="font-semibold text-text-primary">تأیید: </span>
        مصوبه نسخه ثبت می‌شود و نسخه تأییدشده دیگر قابل ویرایش پیش‌نویس نیست.
      </p>
    );
  }
  if (phase === "publication") {
    return (
      <p className="text-xs leading-5 text-text-secondary">
        <span className="font-semibold text-text-primary">انتشار: </span>
        نسخه به‌صورت رسمی ثبت می‌شود. انتشار به‌تنهایی ساختار عملیاتی شرکت را تغییر
        نمی‌دهد.
      </p>
    );
  }
  return (
    <p className="text-xs leading-5 text-text-secondary">
      <span className="font-semibold text-text-primary">عملیاتی‌سازی: </span>
      ساختار منتشرشده روی ساختار عملیاتی شرکت اعمال می‌شود.
    </p>
  );
}