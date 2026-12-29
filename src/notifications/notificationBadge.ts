import { toFarsiNumber } from "../utils/TofarsiNumber";

/** Formats unread badge label (1–99 literal, 100+ as 99+). */
export function formatNotificationUnreadBadge(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  if (count > 99) {
    return toFarsiNumber("99+");
  }
  return toFarsiNumber(String(count));
}