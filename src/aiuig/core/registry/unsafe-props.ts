function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** True if parsed props contain functions or non-JSON runtime values. */
export function hasUnsafeProps(value: unknown, depth = 0): boolean {
  if (depth > 20) return true;
  if (value === undefined) return false;
  if (typeof value === "function") return true;
  if (typeof value === "symbol" || typeof value === "bigint") return true;
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeProps(item, depth + 1));
  }
  if (value !== null && typeof value === "object") {
    if (!isPlainObject(value)) return true;
    return Object.values(value).some((item) => hasUnsafeProps(item, depth + 1));
  }
  return false;
}
