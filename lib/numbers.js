const NUMBER = /(?:\d{1,3}(?:[   ]\d{3})+|\d+)(?:[.,]\d+)?/g;

export function canonicalNumber(token) {
  const compact = String(token).replace(/[   ]/g, "").replace(",", ".");
  const value = Number(compact);
  return Number.isFinite(value) ? String(value) : compact;
}

export function extractNumbers(text) {
  return (String(text ?? "").match(NUMBER) ?? []).map(canonicalNumber);
}

export function numberSet(...texts) {
  return new Set(texts.flatMap((text) => extractNumbers(text)));
}
