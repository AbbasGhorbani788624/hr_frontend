export function readProfileTab<T extends string>(
  key: string,
  allowedValues: readonly T[],
  fallback: T,
): T {
  if (typeof window === "undefined") {
    return fallback;
  }

  const storedValue = window.sessionStorage.getItem(key);
  return allowedValues.find((value) => value === storedValue) ?? fallback;
}

export function writeProfileTab(key: string, value: string) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(key, value);
  }
}
