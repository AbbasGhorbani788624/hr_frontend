type Variant = "initial_expired" | "assignment_closed";

type Props = {
  variant: Variant;
  /** Extra line for closed assignments (from API). */
  closeDetail?: string | null;
  failedPhaseLabel?: string | null;
};

export function EvaluationAssignmentReadOnlyNotice({
  variant,
  closeDetail,
  failedPhaseLabel,
}: Props) {
  if (variant === "assignment_closed") {
    return (
      <section
        className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm leading-6"
        role="alert"
      >
        <p className="font-bold text-danger">این ارزیابی بسته شده است — فقط مشاهده</p>
        {failedPhaseLabel ? (
          <p className="mt-2 text-text-primary">
            مرحلهٔ انجام‌نشده: {failedPhaseLabel}
          </p>
        ) : null}
        {closeDetail ? (
          <p className="mt-1 text-text-secondary">علت: {closeDetail}</p>
        ) : null}
        <p className="mt-2 text-xs text-text-secondary">
          ثبت هدف، خودارزیابی یا پیام جدید ممکن نیست. با تب‌های بالا سوابق هر فاز
          را مرور کنید.
        </p>
      </section>
    );
  }

  return (
    <section
      className="rounded-2xl border border-warning/35 bg-warning/5 p-4 text-sm leading-6"
      role="status"
    >
      <p className="font-semibold text-text-primary">
        مهلت «آغاز دوره» گذشته — حالت مشاهدهٔ سوابق
      </p>
      <p className="mt-2 text-text-secondary">
        اهداف قفل‌شده، وضعیت توافق و تاریخچهٔ گفتگو را می‌بینید؛ ویرایش هدف،
        خودارزیابی جدید یا ارسال پیام ممکن نیست. پس از پردازش سیستم، فاز «حین
        دوره» در تب مربوط فعال می‌شود.
      </p>
    </section>
  );
}