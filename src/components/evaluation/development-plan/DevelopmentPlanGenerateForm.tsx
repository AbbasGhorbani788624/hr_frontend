import {
  DEVELOPMENT_HORIZON_OPTIONS,
  type DevelopmentHorizon,
} from "../../../evaluation/developmentPlanApi";

export function DevelopmentPlanGenerateForm({
  contextNotes,
  horizon,
  busy,
  onContextNotesChange,
  onHorizonChange,
  onSubmit,
}: {
  contextNotes: string;
  horizon: DevelopmentHorizon;
  busy?: boolean;
  onContextNotesChange: (value: string) => void;
  onHorizonChange: (value: DevelopmentHorizon) => void;
  onSubmit: () => void;
}) {
  return (
    <section
      aria-labelledby="dev-plan-generate-title"
      className="space-y-4 rounded-xl border border-warning/25 bg-warning/5 p-4 sm:p-5"
    >
      <div>
        <h2 id="dev-plan-generate-title" className="text-base font-bold text-text-primary">
          تولید اقدامات اجرایی
        </h2>
        <p className="mt-1 text-sm leading-7 text-text-secondary">
          افق زمانی را انتخاب کنید؛ در صورت نیاز زمینه اجرا را هم بنویسید تا اقدامات
          دقیق‌تر تولید شوند.
        </p>
      </div>
      <label className="block text-sm font-semibold text-text-primary">
        توضیحات (اختیاری؛ زمینه اجرا، محدودیت‌ها، اولویت‌ها)
        <textarea
          value={contextNotes}
          onChange={(event) => onContextNotesChange(event.currentTarget.value)}
          rows={4}
          className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm leading-7"
          placeholder="مثلاً تمرکز روی مهارت‌های ارتباطی، دسترسی به آموزش خارج از ساعت کاری، …"
        />
      </label>
      <label className="block max-w-md text-sm font-semibold text-text-primary">
        افق زمانی اقدامات
        <select
          value={horizon}
          onChange={(event) =>
            onHorizonChange(event.currentTarget.value as DevelopmentHorizon)
          }
          className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
        >
          {DEVELOPMENT_HORIZON_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={busy}
        onClick={onSubmit}
        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
      >
        {busy ? "در حال تولید…" : "تولید اقدامات اجرایی"}
      </button>
    </section>
  );
}