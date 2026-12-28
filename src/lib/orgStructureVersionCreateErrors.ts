import axios from "axios";
import { getApiErrorMessage } from "./api";

/**
 * User-facing create errors for org structure versions (from-blank / from-live).
 * Does not invent API codes — only augments known migration-related messages.
 */
export function getOrgStructureVersionCreateErrorMessage(
  error: unknown,
  fallback: string,
): string {
  const base = getApiErrorMessage(error, fallback);
  if (!axios.isAxiosError(error)) {
    return base;
  }
  const payload = error.response?.data as { message?: unknown; code?: unknown } | undefined;
  const message = typeof payload?.message === "string" ? payload.message : "";
  const combined = `${message} ${base}`.toUpperCase();
  if (combined.includes("BLANK") || combined.includes("INVALID ENUM")) {
    return `${base} (ایجاد نسخه خالی نیاز به به‌روزرسانی پایگاه داده دارد؛ مهاجرت enum مقدار BLANK را اعمال کنید.)`;
  }
  return base;
}