import type { TextareaHTMLAttributes } from "react";
import { appControlClassName } from "./fieldControlStyles";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  className?: string;
};

export function Textarea({ className = "", ...props }: TextareaProps) {
  return (
    <textarea
      className={`${appControlClassName} w-full px-3 py-2 leading-6 ${className}`.trim()}
      {...props}
    />
  );
}