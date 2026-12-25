import { formatPersianDate } from "../../utils/persianDate";

export { formatPersianDate, formatPersianDateRange } from "../../utils/persianDate";

export function formatAssignmentEndDate(iso: string | null | undefined) {
  return formatPersianDate(iso) || "ادامه دارد";
}