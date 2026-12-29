import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export function DevelopmentPlanActionsStickyBar({
  unsavedCount,
  saving,
  confirming,
  confirmArmed,
  onRequestConfirm,
  onCancelConfirm,
  onConfirmFinal,
}: {
  unsavedCount: number;
  saving: boolean;
  confirming: boolean;
  confirmArmed: boolean;
  onRequestConfirm: () => void;
  onCancelConfirm: () => void;
  onConfirmFinal: () => void;
}) {
  const busy = saving || confirming;

  return (
    <div
      className="sticky bottom-0 z-20 -mx-3 border-t border-border bg-surface/95 px-3 py-3 backdrop-blur sm:-mx-0 sm:rounded-xl sm:border sm:shadow-lg"
      role="region"
      aria-label="تأیید برنامه"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 text-sm text-text-secondary">
          {busy ? (
            <span>در حال ثبت برنامه…</span>
          ) : unsavedCount > 0 ? (
            <span>
              {toFarsiNumber(String(unsavedCount))} تغییر ذخیره‌نشده — با تأیید نهایی
              ذخیره می‌شود.
            </span>
          ) : (
            <span>
              در صورت نیاز، هم‌ترازی پیش‌نیاز و افق هنگام تأیید خودکار اعمال می‌شود.
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {confirmArmed ? (
            <>
              <p className="w-full text-sm font-semibold text-text-primary sm:w-auto">
                تاریخ‌ها ذخیره و برنامه قفل می‌شود. ادامه؟
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={onCancelConfirm}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onConfirmFinal}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                {confirming ? "در حال تأیید…" : "بله، تأیید نهایی"}
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={onRequestConfirm}
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
            >
              تأیید نهایی برنامه
            </button>
          )}
        </div>
      </div>
    </div>
  );
}