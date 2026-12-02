export function ToenglishNumber(str: string): string {
  if (!str) return "";

  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  const englishDigits = "0123456789";

  return str
    .replace(/[۰-۹]/g, (d) => englishDigits[persianDigits.indexOf(d)])
    .replace(/[٠-٩]/g, (d) => englishDigits[arabicDigits.indexOf(d)])
    .replace(/[^0-9+]/g, "");
}
