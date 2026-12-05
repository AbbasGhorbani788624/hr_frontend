import { X } from "lucide-react";
import DatePickerModule from "react-multi-date-picker";
import DateObject from "react-date-object";
import gregorian from "react-date-object/calendars/gregorian";
import persian from "react-date-object/calendars/persian";
import gregorian_en from "react-date-object/locales/gregorian_en";
import persian_fa from "react-date-object/locales/persian_fa";

const DatePicker = (
  DatePickerModule as typeof DatePickerModule & {
    default: typeof DatePickerModule;
  }
).default;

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
};

function toPersianDate(value: string) {
  const isoDate = value.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return null;
  }

  const date = new DateObject({
    date: isoDate,
    format: "YYYY-MM-DD",
    calendar: gregorian,
    locale: gregorian_en,
  });

  if (!date.isValid || date.format("YYYY-MM-DD") !== isoDate) {
    return null;
  }

  return date.convert(persian, persian_fa);
}

function toGregorianDate(date: DateObject) {
  return new DateObject(date)
    .convert(gregorian, gregorian_en)
    .format("YYYY-MM-DD");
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
}: PersianDatePickerProps) {
  const canClear = clearable ?? !required;

  return (
    <div className="relative w-full" dir="rtl">
      <DatePicker
        value={toPersianDate(value)}
        onChange={(date) => onChange(date ? toGregorianDate(date) : "")}
        calendar={persian}
        locale={persian_fa}
        format="YYYY/MM/DD"
        calendarPosition="bottom-right"
        className="font-[Dana]"
        containerClassName="w-full"
        portal
        zIndex={200}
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
            onFocus={openCalendar}
            onClick={openCalendar}
            className={`${className} w-full cursor-pointer ${
              canClear && value ? "pe-9" : ""
            }`}
          />
        )}
      />
      {canClear && value && !disabled && (
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChange("")}
          aria-label="پاک کردن تاریخ"
          className="absolute end-2 top-1/2 z-10 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-text-secondary hover:bg-background hover:text-text-primary"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
