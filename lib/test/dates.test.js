import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseMonth, monthKey, monthLabel, monthsBetween, currentMonth, parseDuration, frenchDate, longDate, isoDay,
  parseDay, addDays, daysBetween, nextBusinessDay, isFrenchHoliday
} from "../dates.js";

test("parseMonth reads the usual ways of writing a month", () => {
  const read = (value) => monthKey(parseMonth(value));
  assert.equal(read("2027-09"), "2027-09");
  assert.equal(read("septembre 2027"), "2027-09");
  assert.equal(read("Je suis disponible dès Février 2027"), "2027-02");
  assert.equal(read("01/09/2027"), "2027-09");
  assert.equal(read("09/2027"), "2027-09");
  assert.equal(read("sept. 2027"), "2027-09");
  assert.equal(read("September 2027"), "2027-09");
  assert.equal(read("rentrée 2027"), "2027-09");
  assert.equal(read("août de 2026"), "2026-08");
  assert.equal(read("dès que possible"), "");
  assert.equal(read("mars"), "");
  assert.equal(read("13/2027"), "");
});

test("month helpers", () => {
  assert.equal(monthLabel({ year: 2027, month: 9 }), "septembre 2027");
  assert.equal(monthLabel({ year: 2027, month: 9 }, "en"), "September 2027");
  assert.equal(monthLabel(null), "");
  assert.equal(monthsBetween({ year: 2026, month: 12 }, { year: 2027, month: 9 }), 9);
  assert.deepEqual(currentMonth(new Date("2026-12-31T23:30:00Z")), { year: 2027, month: 1 });
});

test("parseDuration reads a single duration or a range, in months or years", () => {
  assert.deepEqual(parseDuration(12), { min: 12, max: 12 });
  assert.deepEqual(parseDuration("Je suis disponible dès septembre 2027 pour 12 mois"), { min: 12, max: 12 });
  assert.deepEqual(parseDuration("12 à 24 mois"), { min: 12, max: 24 });
  assert.deepEqual(parseDuration("4-6 mois"), { min: 4, max: 6 });
  assert.deepEqual(parseDuration("2 ans"), { min: 24, max: 24 });
  assert.deepEqual(parseDuration("1 an"), { min: 12, max: 12 });
  assert.deepEqual(parseDuration("6 months"), { min: 6, max: 6 });
  assert.equal(parseDuration("longtemps"), null);
  assert.equal(parseDuration(0), null);
});

test("dates are read and printed in Paris time", () => {
  const lateEvening = new Date("2026-01-05T23:30:00Z");
  assert.equal(frenchDate(lateEvening), "06/01/2026");
  assert.equal(isoDay(lateEvening), "2026-01-06");
  assert.equal(longDate(new Date("2026-12-07T12:00:00Z")), "7 décembre 2026");
  assert.equal(longDate(new Date("2026-12-01T12:00:00Z")), "1er décembre 2026");
  assert.equal(longDate(new Date("2026-12-07T12:00:00Z"), "en"), "7 December 2026");
});

test("parseDay accepts ISO and French dates and rejects the rest", () => {
  assert.equal(parseDay("2026-12-07").toISOString(), "2026-12-07T12:00:00.000Z");
  assert.equal(parseDay("07/12/2026").toISOString(), "2026-12-07T12:00:00.000Z");
  assert.equal(parseDay("7/1/2027").toISOString(), "2027-01-07T12:00:00.000Z");
  for (const bad of ["demain", "2026-02-30", "2026-13-01", "", null, "2026-12-07T10:00"]) assert.equal(parseDay(bad), null, String(bad));
});

test("follow-up dates land on a business day and skip French public holidays", () => {
  const next = (value) => isoDay(nextBusinessDay(parseDay(value)));
  assert.equal(next("2026-12-17"), "2026-12-17");
  assert.equal(next("2026-10-17"), "2026-10-19");
  assert.equal(next("2026-12-25"), "2026-12-28");
  assert.equal(next("2027-01-01"), "2027-01-04");
  assert.equal(next("2027-03-29"), "2027-03-30");
  assert.equal(next("2027-05-06"), "2027-05-07");
  assert.equal(next("2027-05-17"), "2027-05-18");
  assert.equal(isFrenchHoliday(parseDay("2026-07-14")), true);
  assert.equal(isFrenchHoliday(parseDay("2026-07-15")), false);
  assert.equal(isoDay(addDays(parseDay("2026-12-07"), 10)), "2026-12-17");
  assert.equal(daysBetween(parseDay("2026-12-07"), parseDay("2026-12-18")), 11);
  assert.equal(daysBetween(parseDay("2026-12-18"), parseDay("2026-12-07")), -11);
});
