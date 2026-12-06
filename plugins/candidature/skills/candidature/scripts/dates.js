import { fold } from "./text.js";

const FRENCH_MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const ENGLISH_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_NAMES = {
  janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  janv: 1, jan: 1, fev: 2, feb: 2, avr: 4, apr: 4, juil: 7, jul: 7, aug: 8, sept: 9, sep: 9, oct: 10, nov: 11, dec: 12
};
const NAME_PATTERN = Object.keys(MONTH_NAMES).sort((a, b) => b.length - a.length).join("|");
const NAMED_MONTH = new RegExp(`(?<![\\p{L}])(${NAME_PATTERN})\\.?\\s+(?:de\\s+)?(\\d{4})(?!\\d)`, "u");
const DAY_MS = 24 * 60 * 60 * 1000;
const PARIS = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" });

const pad = (value) => String(value).padStart(2, "0");
const validMonth = (year, month) => (year >= 1990 && year <= 2100 && month >= 1 && month <= 12 ? { year, month } : null);

export function parseMonth(value) {
  const text = fold(value);
  let match = /(?<!\d)(\d{4})-(\d{2})(?!\d)/.exec(text);
  if (match) return validMonth(Number(match[1]), Number(match[2]));
  match = /(?<!\d)\d{1,2}\/(\d{1,2})\/(\d{4})(?!\d)/.exec(text);
  if (match) return validMonth(Number(match[2]), Number(match[1]));
  match = /(?<![\d/])(\d{1,2})\/(\d{4})(?!\d)/.exec(text);
  if (match) return validMonth(Number(match[2]), Number(match[1]));
  match = NAMED_MONTH.exec(text);
  if (match) return validMonth(Number(match[2]), MONTH_NAMES[match[1]]);
  match = /rentree\s+(?:de\s+)?(?:septembre\s+)?(\d{4})(?!\d)/.exec(text);
  if (match) return validMonth(Number(match[1]), 9);
  return null;
}

export function monthKey(month) {
  return month ? `${month.year}-${pad(month.month)}` : "";
}

export function monthLabel(month, language = "fr") {
  if (!month) return "";
  return language === "en" ? `${ENGLISH_MONTHS[month.month - 1]} ${month.year}` : `${FRENCH_MONTHS[month.month - 1]} ${month.year}`;
}

export function monthsBetween(from, to) {
  return to.year * 12 + to.month - (from.year * 12 + from.month);
}

export function parseDuration(value) {
  if (Number.isInteger(value) && value > 0) return { min: value, max: value };
  const text = fold(value);
  let match = /(\d+)\s*(?:a|ou|-|to)\s*(\d+)\s*(mois|months?|ans?|annees?|years?)/.exec(text);
  if (match) {
    const factor = /^(mois|month)/.test(match[3]) ? 1 : 12;
    return { min: Number(match[1]) * factor, max: Number(match[2]) * factor };
  }
  match = /(\d+)\s*(mois|months?|ans?|annees?|years?)(?![\p{L}])/u.exec(text);
  if (!match) return null;
  const months = Number(match[1]) * (/^(mois|month)/.test(match[2]) ? 1 : 12);
  return { min: months, max: months };
}

export function parisParts(date) {
  const [year, month, day] = PARIS.format(date).split("-").map(Number);
  return { year, month, day };
}

export function currentMonth(date) {
  const { year, month } = parisParts(date);
  return { year, month };
}

export function frenchDate(date) {
  const { year, month, day } = parisParts(date);
  return `${pad(day)}/${pad(month)}/${year}`;
}

export function longDate(date, language = "fr") {
  const { year, month, day } = parisParts(date);
  if (language === "en") return `${day} ${ENGLISH_MONTHS[month - 1]} ${year}`;
  return `${day === 1 ? "1er" : day} ${FRENCH_MONTHS[month - 1]} ${year}`;
}

export function parseDay(value) {
  const text = String(value ?? "").trim();
  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) {
    const french = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
    if (french) match = [text, french[3], pad(french[2]), pad(french[1])];
  }
  if (!match) return null;
  const date = new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00Z`);
  return Number.isNaN(date.getTime()) || date.getUTCDate() !== Number(match[3]) ? null : date;
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

export function daysBetween(from, to) {
  const a = parisParts(from);
  const b = parisParts(to);
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / DAY_MS);
}

const FIXED_HOLIDAYS = new Set(["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"]);

function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(year, month - 1, day);
}

export function isFrenchHoliday(date) {
  const { year, month, day } = parisParts(date);
  if (FIXED_HOLIDAYS.has(`${pad(month)}-${pad(day)}`)) return true;
  const easter = easterSunday(year);
  const current = Date.UTC(year, month - 1, day);
  return [1, 39, 50].some((offset) => easter + offset * DAY_MS === current);
}

export function nextBusinessDay(date) {
  let current = date;
  for (let guard = 0; guard < 10; guard += 1) {
    const { year, month, day } = parisParts(current);
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    if (weekday !== 0 && weekday !== 6 && !isFrenchHoliday(current)) return current;
    current = addDays(current, 1);
  }
  return current;
}

export function isoDay(date) {
  const { year, month, day } = parisParts(date);
  return `${year}-${pad(month)}-${pad(day)}`;
}
