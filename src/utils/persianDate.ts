import DateObject from "react-date-object";
import gregorian from "react-date-object/calendars/gregorian";
import persian from "react-date-object/calendars/persian";
import gregorianEn from "react-date-object/locales/gregorian_en";
import persianFa from "react-date-object/locales/persian_fa";
import { toFarsiNumber } from "./TofarsiNumber";

export function formatPersianDate(value: string | null | undefined) {
  if (!value) {
    return "";
  }

  if (/[T ]\d{2}:\d{2}/.test(value)) {
    const timestamp = new Date(value);
    if (Number.isNaN(timestamp.getTime())) {
      return toFarsiNumber(value);
    }

    return new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext", {
      dateStyle: "short",
      timeStyle: "short",
      hourCycle: "h23",
    }).format(timestamp);
  }

  const isoDate = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return toFarsiNumber(value);
  }

  const date = new DateObject({
    date: isoDate,
    format: "YYYY-MM-DD",
    calendar: gregorian,
    locale: gregorianEn,
  });

  if (!date.isValid || date.format("YYYY-MM-DD") !== isoDate) {
    return toFarsiNumber(value);
  }

  return date.convert(persian, persianFa).format("YYYY/MM/DD");
}

export function formatPersianDateRange(
  start: string | null | undefined,
  end: string | null | undefined,
) {
  return [formatPersianDate(start), formatPersianDate(end)]
    .filter(Boolean)
    .join(" تا ");
}
