export function normalizeApostrophes(value) {
  return String(value ?? "").replace(/[‘’ʼ]/g, "'");
}

export function lower(value) {
  return normalizeApostrophes(value).toLowerCase();
}

export function fold(value) {
  return lower(value).normalize("NFD").replace(/[\u0300-\u036F]/g, "");
}

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsTerm(text, term) {
  if (!term) return false;
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(term)}(?=$|[^\\p{L}\\p{N}])`, "u").test(String(text));
}

export function startsWithTerm(text, term) {
  const trimmed = String(text).trimStart();
  return trimmed.startsWith(term) && !/^[\p{L}\p{N}]/u.test(trimmed.slice(term.length));
}

export function sentences(value) {
  return String(value ?? "").split(/(?<=[.!?…])\s+|\s*\n+\s*/).map((part) => part.trim()).filter(Boolean);
}

export function wordCount(value) {
  return (String(value ?? "").match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).length;
}

export function compact(value) {
  return fold(value).replace(/[^\p{L}\p{N}]+/gu, "");
}

export function squeeze(value) {
  return lower(value).replace(/\s+/g, " ").trim();
}
