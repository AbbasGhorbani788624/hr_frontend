import { X } from "lucide-react";
import DatePickerModule from "react-multi-date-picker";
import DateObject from "react-date-object";
import gregorian from "react-date-object/calendars/gregorian";
import persian from "react-date-object/calendars/persian";
import gregorian_en from "react-date-object/locales/gregorian_en";
import persian_fa from "react-date-object/locales/persian_fa";
import TimePickerModule from "react-multi-date-picker/plugins/time_picker";

const resolveDefaultExport = <T,>(moduleValue: T | { default: T }): T => {
  if (
    moduleValue &&
    typeof moduleValue === "object" &&
    "default" in moduleValue &&
    (moduleValue as { default: T }).default
  ) {
    return (moduleValue as { default: T }).default;
  }
  return moduleValue as T;
};

const DatePicker = resolveDefaultExport(DatePickerModule);
const TimePicker = resolveDefaultExport(TimePickerModule);

type PersianDatePickerProps = {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  clearable?: boolean;
  includeTime?: boolean;
  portal?: boolean;
  zIndex?: number;
  /** When false, calendar opens only on click (not focus). Helps avoid focus traps in dense forms. */
  openOnFocus?: boolean;
  /** Upper bound (Gregorian ISO date YYYY-MM-DD, or datetime when includeTime). */
  maxGregorianDate?: string;
};

function toPersianDate(value: string, includeTime: boolean) {
  const isoDate = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return null;
  }

  const dateValue = includeTime ? value.slice(0, 16) : isoDate;
  const dateFormat = includeTime ? "YYYY-MM-DDTHH:mm" : "YYYY-MM-DD";
  const date = new DateObject({
    date: dateValue,
    format: dateFormat,
    calendar: gregorian,
    locale: gregorian_en,
  });

  if (!date.isValid || date.format(dateFormat) !== dateValue) {
    return null;
  }

  return date.convert(persian, persian_fa);
}

function toGregorianDate(date: DateObject, includeTime: boolean) {
  const dateFormat = includeTime ? "YYYY-MM-DDTHH:mm" : "YYYY-MM-DD";
  return new DateObject(date)
    .convert(gregorian, gregorian_en)
    .setDigits(gregorian_en.digits)
    .format(dateFormat);
}

export function PersianDatePicker({
  id,
  name,
  value,
  onChange,
  className = "",
  disabled = false,
  required = false,
  invalid = false,
  describedBy,
  placeholder = "انتخاب تاریخ",
  clearable,
  includeTime = false,
  portal = true,
  zIndex = portal ? 200 : 2,
  openOnFocus = true,
  maxGregorianDate,
}: PersianDatePickerProps) {
  const canClear = clearable ?? !required;
  const displayFormat = includeTime ? "YYYY/MM/DD HH:mm" : "YYYY/MM/DD";
  const maxDate = maxGregorianDate
    ? (toPersianDate(maxGregorianDate, includeTime) ?? undefined)
    : undefined;

  return (
    <div className="relative w-full" dir="rtl">
      <DatePicker
        value={toPersianDate(value, includeTime)}
        onChange={(date) =>
          onChange(date ? toGregorianDate(date, includeTime) : "")
        }
        maxDate={maxDate}
        calendar={persian}
        locale={persian_fa}
        format={displayFormat}
        plugins={
          includeTime
            ? [<TimePicker key="time-picker" position="bottom" hideSeconds />]
            : undefined
        }
        calendarPosition="bottom-right"
        className="font-[Dana]"
        containerClassName="w-full"
        portal={portal}
        zIndex={zIndex}
        editable={false}
        inputMode="none"
        render={(displayValue, openCalendar) => (
          <input
            id={id}
            name={name}
            type="text"
            value={displayValue}
            placeholder={placeholder}
            readOnly
            required={required}
            disabled={disabled}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            onFocus={openOnFocus ? openCalendar : undefined}
            onClick={openCalendar}
            className={`app-control w-full cursor-pointer ${
              canClear && value ? "pe-9" : ""
            } ${className}`.trim()}
          />
        )}
      />
      {canClear && value && !disabled && (
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChange("")}
          aria-label="پاک کردن تاریخ"
          className="absolute end-2 top-1/2 z-10 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-text-secondary hover:bg-surface-hover hover:text-text-primary"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
