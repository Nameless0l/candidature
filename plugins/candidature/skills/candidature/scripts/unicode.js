import { UNITS } from "./numbers.js";
import { escapeRegExp } from "./text.js";

const NBSP = String.fromCodePoint(0xA0);
const UNIT_NAMES = [...UNITS].sort((a, b) => b.length - a.length).map(escapeRegExp).join("|");
const NUMBER_UNIT = new RegExp(`(\\d) (?=(?:${UNIT_NAMES})(?![\\p{L}\\p{N}]))`, "gu");

const REPLACEMENTS = new Map([
  [0x202F, NBSP], [0x2009, NBSP], [0x2007, NBSP], [0x2008, NBSP],
  [0x2002, " "], [0x2003, " "], [0x2004, " "], [0x2005, " "], [0x2006, " "], [0x200A, " "], [0x205F, " "], [0x3000, " "],
  [0x200B, ""], [0x200C, ""], [0x200D, ""], [0x2060, ""], [0xFEFF, ""], [0x00AD, ""], [0xFE0F, ""],
  [0x2010, "-"], [0x2011, "-"], [0x2212, "-"], [0x2043, "-"],
  [0x2023, "-"], [0x25E6, "-"], [0x25AA, "-"], [0x25A0, "-"], [0x25CF, "-"], [0x25CB, "-"], [0x25BA, "-"], [0x25B6, "-"], [0x27A4, "-"],
  [0x2103, "°C"], [0x2126, String.fromCodePoint(0x3A9)], [0x00B5, String.fromCodePoint(0xB5)]
]);
const SILENT = new Set([0x202F, 0x2009, 0x2007, 0x2008, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x200A, 0x205F, 0x3000, 0x200B, 0x200C, 0x200D, 0x2060, 0xFEFF, 0x00AD, 0xFE0F, 0x2010, 0x2011, 0x2212]);

export const MATH_SYMBOLS = new Map([
  [0x2264, "\\leq"], [0x2265, "\\geq"], [0x2248, "\\approx"], [0x2260, "\\neq"], [0x221E, "\\infty"],
  [0x2190, "\\leftarrow"], [0x2192, "\\rightarrow"], [0x2194, "\\leftrightarrow"], [0x21D2, "\\Rightarrow"], [0x21D0, "\\Leftarrow"],
  [0x3B1, "\\alpha"], [0x3B2, "\\beta"], [0x3B3, "\\gamma"], [0x3B4, "\\delta"], [0x3B5, "\\varepsilon"], [0x3B8, "\\theta"],
  [0x3BB, "\\lambda"], [0x3BC, "\\mu"], [0x3C0, "\\pi"], [0x3C1, "\\rho"], [0x3C3, "\\sigma"], [0x3C4, "\\tau"], [0x3C6, "\\varphi"], [0x3C9, "\\omega"],
  [0x393, "\\Gamma"], [0x394, "\\Delta"], [0x398, "\\Theta"], [0x39B, "\\Lambda"], [0x3A3, "\\Sigma"], [0x3A6, "\\Phi"], [0x3A9, "\\Omega"]
]);

const label = (char) => `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
const PICTOGRAPH = /[\p{Emoji_Presentation}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}]/u;
const LATIN_BEYOND = /[\p{Script=Latin}]/u;

export function normalizeText(value) {
  const changes = [];
  let text = "";
  for (const char of String(value ?? "").normalize("NFC")) {
    const code = char.codePointAt(0);
    if (REPLACEMENTS.has(code)) {
      const by = REPLACEMENTS.get(code);
      text += by;
      if (!SILENT.has(code) && by !== char) changes.push({ char, code: label(char), action: by ? "remplacé" : "retiré", by });
    } else if (PICTOGRAPH.test(char) || (code >= 0x2713 && code <= 0x2718) || code === 0x2705) {
      changes.push({ char, code: label(char), action: "retiré", by: "" });
    } else {
      text += char;
    }
  }
  return { text: text.replace(/[ \t]{2,}/g, " "), changes };
}

export function typography(value, language = "fr") {
  const tied = String(value ?? "").replace(NUMBER_UNIT, `$1${NBSP}`);
  if (language !== "fr") return tied;
  return tied.replace(/« /g, `«${NBSP}`).replace(/ »/g, `${NBSP}»`);
}

export function needsUnicodeEngine(text) {
  for (const char of String(text ?? "")) {
    const code = char.codePointAt(0);
    if (code > 0x17F && LATIN_BEYOND.test(char) && !(code >= 0x218 && code <= 0x21B)) return true;
  }
  return false;
}

function plain(char) {
  const special = { "đ": "d", "Đ": "D", "ı": "i", "ł": "l", "Ł": "L", "ø": "o", "Ø": "O" };
  if (special[char]) return special[char];
  const base = char.normalize("NFD").replace(/\p{M}+/gu, "");
  return /^[\x20-\x7E]+$/.test(base) ? base : "";
}

export function downgrade(value, codePoints) {
  const refused = new Set(codePoints);
  const changes = [];
  let text = "";
  for (const char of String(value ?? "")) {
    if (!refused.has(char.codePointAt(0))) {
      text += char;
      continue;
    }
    const by = plain(char);
    text += by;
    changes.push({ char, code: label(char), action: by ? "remplacé" : "retiré", by });
  }
  return { text, changes };
}

export function uniqueChanges(changes) {
  const seen = new Set();
  return changes.filter((item) => !seen.has(item.code) && seen.add(item.code));
}

export function describeChanges(changes) {
  return uniqueChanges(changes).map((item) => (item.by
    ? `Caractère « ${item.char} » (${item.code}) remplacé par « ${item.by} ».`
    : `Caractère « ${item.char} » (${item.code}) retiré : il ne s'imprime pas.`));
}
