import { useCountUp } from "../../hooks/useCountUp";
import { useInViewOnce } from "../../hooks/useInViewOnce";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { ManagementIndicatorValue } from "../../tenant-home/types";

type AlignmentGaugeProps = {
  label: string;
  indicator: ManagementIndicatorValue;
};

const CX = 60;
const CY = 60;
const RADIUS = 48;
const HALF_ARC = Math.PI * RADIUS;

function arcPoint(percent: number) {
  const t = Math.min(100, Math.max(0, percent)) / 100;
  const angle = Math.PI * (1 - t);
  return {
    x: CX + RADIUS * Math.cos(angle),
    y: CY - RADIUS * Math.sin(angle),
  };
}

export function AlignmentGauge({ label, indicator }: AlignmentGaugeProps) {
  const { ref, visible } = useInViewOnce<HTMLElement>({ threshold: 1 });
  const configured = indicator.configured && indicator.percent !== null;
  const target = configured
    ? Math.min(100, Math.max(0, indicator.percent ?? 0))
    : 0;
  const animated = useCountUp(target, visible);
  const progress = (animated / 100) * HALF_ARC;
  const dot = arcPoint(animated);

  const ariaLabel = configured
    ? `${label}: ${target} درصد`
    : `${label}: هنوز تنظیم نشده، مقدار نمایشی ۰ درصد`;

  return (
    <figure ref={ref} className="flex flex-col items-center py-2">
      <svg
        viewBox="0 0 120 72"
        className="mx-auto w-full max-w-[9.5rem]"
        role="img"
        aria-label={ariaLabel}
      >
        <path
          d="M 12 60 A 48 48 0 0 1 108 60"
          fill="none"
          className="stroke-border"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {animated > 0 ? (
          <path
            d="M 12 60 A 48 48 0 0 1 108 60"
            fill="none"
            className="stroke-primary transition-[stroke-dasharray] duration-75 ease-out"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${progress} ${HALF_ARC}`}
          />
        ) : null}
        <circle
          cx={dot.x}
          cy={dot.y}
          r="5"
          className="fill-warning stroke-surface"
          strokeWidth="2"
        />
        <text
          x="60"
          y="54"
          textAnchor="middle"
          className="fill-primary text-[1.2rem] font-bold"
        >
          {toFarsiNumber(String(Math.round(animated)))}٪
        </text>
      </svg>
      <figcaption className="mt-1 text-center text-xs font-semibold text-text-secondary">
        {label}
      </figcaption>
    </figure>
  );
}