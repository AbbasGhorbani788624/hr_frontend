import type { InputHTMLAttributes } from "react";
import { appControlClassName } from "./fieldControlStyles";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  className?: string;
};

export function Input({ className = "", ...props }: InputProps) {
  return (
    <input
      className={`${appControlClassName} h-10 w-full px-3 ${className}`.trim()}
      {...props}
    />
  );
}