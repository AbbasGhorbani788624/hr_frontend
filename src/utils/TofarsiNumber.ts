const FARSI_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function toFarsiNumber(
  number: number | string | null | undefined,
): string {
  return String(number ?? "").replace(
    /[0-9٠-٩]/g,
    (digit) =>
      FARSI_DIGITS[
        digit >= "٠" && digit <= "٩"
          ? "٠١٢٣٤٥٦٧٨٩".indexOf(digit)
          : Number(digit)
      ],
  );
}

/** Western (0-9) digits for API / internal state from Persian or Arabic-Indic input. */
export function toWesternDigits(value: string | number | null | undefined) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => String(FARSI_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

/** Parse integer from Western or Persian/Arabic-Indic digit strings. */
export function parseLocalizedDigits(
  value: string | number | null | undefined,
) {
  if (value == null || value === "") return NaN;

  const normalized = String(value)
    .trim()
    .replace(/[۰-۹]/g, (digit) => String(FARSI_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

  const parsed = Number(normalized);
  return Number.isNaN(parsed) ? NaN : parsed;
}

export function formatPrice(price: string | number | null | undefined) {
  const num = typeof price === "string" ? parseFloat(price) : price;

  if (isNaN(num as number) || num === null || num === undefined) {
    return "۰";
  }

  return new Intl.NumberFormat("fa-IR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}
