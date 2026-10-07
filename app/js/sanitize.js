export function sanitizeText(value) {
  return String(value ?? "")
    .replace(/(\d)\s*\u2013\s*(\d)/g, "$1 à $2")
    .replace(/\s*\u2014\s*/g, ", ")
    .replace(/\u2013/g, "-")
    .replace(/^,\s*/, "")
    .replace(/,\s*$/, "");
}

export function sanitizeDeep(value) {
  if (typeof value === "string") return sanitizeText(value);
  if (Array.isArray(value)) return value.map(sanitizeDeep);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sanitizeDeep(item)]));
  }
  return value;
}
