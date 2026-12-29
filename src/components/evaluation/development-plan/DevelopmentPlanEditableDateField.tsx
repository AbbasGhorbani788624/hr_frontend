import { PersianDatePicker } from "../../ui/PersianDatePicker";

export function DevelopmentPlanEditableDateField({
  label,
  value,
  onChange,
  invalid,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}) {
  return (
    <label className="block text-xs font-semibold text-text-primary">
      {label}
      <span className="mt-1 mb-1.5 block text-[11px] font-normal text-primary">
        برای تغییر روی تاریخ کلیک کنید
      </span>
      <PersianDatePicker
        value={value}
        onChange={onChange}
        invalid={invalid}
        clearable={false}
        className={`h-10 rounded-xl border-2 bg-background px-3 text-sm font-medium shadow-sm transition-colors ${
          invalid
            ? "border-danger"
            : "border-primary/35 hover:border-primary/60 focus:border-primary"
        }`}
      />
    </label>
  );
}