import { fold } from "./text.js";

const NUMBER = /(?:\d{1,3}(?:[ \u00A0\u202F]\d{3})+|\d+)(?:[.,]\d+)?/g;
const SUFFIX = /^[\p{L}µΩ°%‰€$]+/u;

export const UNITS = new Set([
  "%", "‰", "°", "°C", "€", "k€", "K€", "M€", "$", "x", "X",
  "ns", "µs", "us", "ms", "s", "min", "h", "j",
  "k", "K", "M", "ko", "Ko", "Mo", "Go", "To", "kb", "Mb", "Gb",
  "Hz", "kHz", "MHz", "GHz", "V", "mV", "kV", "A", "mA", "µA", "W", "mW", "kW", "MW", "Wh", "kWh",
  "m", "cm", "mm", "km", "µm", "nm", "kg", "g", "mg", "L", "l", "ml",
  "fps", "dB", "dBm", "bit", "bits", "bps", "kbps", "Mbps", "Gbps", "px", "ppm", "rpm",
  "Ω", "kΩ", "F", "µF", "nF", "pF", "N", "Pa", "bar"
]);
const ORDINALS = new Set(["er", "ere", "re", "e", "eme", "nd", "nde", "st", "rd", "th"]);

const FRENCH_WORDS = {
  deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16,
  vingt: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60, cent: 100, mille: 1000,
  dizaine: 10, douzaine: 12, quinzaine: 15, vingtaine: 20, trentaine: 30, quarantaine: 40, cinquantaine: 50, centaine: 100, millier: 1000
};
const FRENCH_PARTS = { ...FRENCH_WORDS, un: 1, une: 1, neuf: 9, vingts: 20, cents: 100, et: 0 };
const ENGLISH_WORDS = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100, thousand: 1000, dozen: 12
};

export function canonicalNumber(token) {
  const compact = String(token).replace(/[ \u00A0\u202F]/g, "").replace(",", ".");
  const value = Number(compact);
  return Number.isFinite(value) ? String(value) : compact;
}

function gluedBefore(text, index) {
  const previous = text[index - 1];
  if (previous === undefined) return false;
  if (/[\p{L}_]/u.test(previous)) {
    const multiplier = /[xX]/.test(previous) && !/[\p{L}\p{N}]/u.test(text[index - 2] ?? " ");
    return !multiplier;
  }
  let cursor = index - 1;
  while (cursor >= 0 && /[+#./-]/.test(text[cursor])) cursor -= 1;
  return cursor < index - 1 && cursor >= 0 && /\p{L}/u.test(text[cursor]);
}

function gluedAfter(text, end) {
  const suffix = SUFFIX.exec(text.slice(end))?.[0] ?? "";
  return Boolean(suffix) && !UNITS.has(suffix) && !ORDINALS.has(fold(suffix));
}

export function extractNumbers(text) {
  const source = String(text ?? "");
  const found = [];
  for (const match of source.matchAll(NUMBER)) {
    if (gluedBefore(source, match.index) || gluedAfter(source, match.index + match[0].length)) continue;
    found.push(canonicalNumber(match[0]));
  }
  return found;
}

export function numberSet(...texts) {
  return new Set(texts.flatMap((text) => extractNumbers(text)));
}

function compound(parts) {
  if (!parts.every((part) => Object.hasOwn(FRENCH_PARTS, part))) return null;
  if (parts.length === 1) return Object.hasOwn(FRENCH_WORDS, parts[0]) ? FRENCH_WORDS[parts[0]] : null;
  let total = 0;
  let index = 0;
  if (parts[0] === "quatre" && /^vingts?$/.test(parts[1] ?? "")) {
    total = 80;
    index = 2;
  }
  for (; index < parts.length; index += 1) {
    const value = FRENCH_PARTS[parts[index]];
    total = value === 100 && total > 1 && total < 10 ? total * 100 : total + value;
  }
  return total;
}

export function numberWords(text, language = "fr") {
  const words = fold(text).match(/[\p{L}]+(?:-[\p{L}]+)*/gu) ?? [];
  const found = [];
  for (const word of words) {
    const value = language === "en" ? ENGLISH_WORDS[word] ?? null : compound(word.split("-"));
    if (value) found.push({ word, value: String(value) });
  }
  return found;
}
