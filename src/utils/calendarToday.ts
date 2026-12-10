/** تاریخ تقویم امروز — هم‌تراز با بک‌اند (Asia/Tehran). */
export function calendarTodayIso(timeZone = "Asia/Tehran") {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}