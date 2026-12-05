import type { InputHTMLAttributes } from "react";
import {
  toFarsiNumber,
  toWesternDigits,
} from "../../utils/TofarsiNumber";
import { Input } from "./Input";

type PersianDigitInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "type" | "value"
> & {
  decimal?: boolean;
  onValueChange: (value: string) => void;
  value: number | string;
};

export function PersianDigitInput({
  decimal = false,
  onValueChange,
  value,
  ...props
}: PersianDigitInputProps) {
  return (
    <Input
      {...props}
      type="text"
      inputMode={props.inputMode ?? (decimal ? "decimal" : "numeric")}
      value={toFarsiNumber(value)}
      onChange={(event) => {
        const digits = toWesternDigits(event.currentTarget.value);
        const normalized = decimal
          ? digits.replace(/[٬,]/g, "").replace(/٫/g, ".")
          : digits;
        onValueChange(normalized.replace(/[-−]/g, ""));
      }}
    />
  );
}

export function PersianNumberInput({
  decimal = false,
  ...props
}: PersianDigitInputProps) {
  return (
    <PersianDigitInput
      {...props}
      decimal={decimal}
      inputMode={decimal ? "decimal" : "numeric"}
    />
  );
}
