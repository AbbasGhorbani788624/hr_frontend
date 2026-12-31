import { useCountUp } from "../../hooks/useCountUp";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type AnimatedStatValueProps = {
  value: number;
  active: boolean;
  className?: string;
  suffix?: string;
};

export function AnimatedStatValue({
  value,
  active,
  className = "",
  suffix = "",
}: AnimatedStatValueProps) {
  const displayed = useCountUp(value, active);
  return (
    <span className={className}>
      {toFarsiNumber(String(displayed))}
      {suffix}
    </span>
  );
}