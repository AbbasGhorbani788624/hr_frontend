import { useEffect, useState } from "react";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export function DevelopmentPlanActionProgressControl({
  progressPercent,
  disabled,
  onCommit,
}: {
  progressPercent: number;
  disabled?: boolean;
  onCommit: (value: number) => void;
}) {
  const [value, setValue] = useState(progressPercent);

  useEffect(() => {
    setValue(progressPercent);
  }, [progressPercent]);

  const commit = (next: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(next)));
    setValue(clamped);
    onCommit(clamped);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-semibold text-text-primary">پیشرفت</span>
        <span className="tabular-nums text-text-secondary">
          {toFarsiNumber(String(value))}٪
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        disabled={disabled}
        value={value}
        onChange={(event) => setValue(Number(event.currentTarget.value))}
        onMouseUp={() => commit(value)}
        onTouchEnd={() => commit(value)}
        className="h-2 w-full accent-primary"
        aria-label="درصد پیشرفت"
      />
      <label className="flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
        <input
          type="checkbox"
          checked={value >= 100}
          disabled={disabled}
          onChange={(event) => {
            commit(event.currentTarget.checked ? 100 : Math.min(value, 90));
          }}
          className="size-4 rounded border-border"
        />
        انجام شد
      </label>
    </div>
  );
}