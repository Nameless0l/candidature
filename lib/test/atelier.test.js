import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { run } from "../atelier.mjs";
import { pdflatexAvailable } from "../latex.js";

const skip = !pdflatexAvailable() && "pdflatex absent";
const PROFILE = fileURLToPath(new URL("./fixtures/profile.json", import.meta.url));
const DRAFT = fileURLToPath(new URL("./fixtures/brouillon.json", import.meta.url));
const temp = () => mkdtempSync(join(tmpdir(), "atelier-cli-"));

function badDraft() {
  const raw = JSON.parse(readFileSync(DRAFT, "utf8"));
  raw.messages.linkedinNote = "Profil motivé \u2014 à votre écoute.";
  const path = join(temp(), "brouillon.json");
  writeFileSync(path, JSON.stringify(raw));
  return path;
}

test("profil validates, numbers and writes the profile", () => {
  const out = join(temp(), "profil.json");
  const { code, body } = run(["profil", PROFILE, "--write", out]);
  assert.equal(code, 0);
  assert.equal(body.ok, true);
  assert.deepEqual(body.warnings, []);
  assert.equal(body.counts.experiences, 4);
  const written = JSON.parse(readFileSync(out, "utf8"));
  assert.equal(written.experiences[0].id, "exp-1");
  assert.equal("applications" in written, false);
});

test("an unreadable file is a usage error", () => {
  const { code, body } = run(["profil", join(temp(), "absent.json")]);
  assert.equal(code, 2);
  assert.ok(body.error.startsWith("Impossible de lire le profil"));
});

test("regles prints both rule sets", () => {
  const { code, body } = run(["regles"]);
  assert.equal(code, 0);
  assert.ok(body.cv.startsWith("Règles de rédaction"));
  assert.ok(body.lettre.startsWith("Règles propres à la lettre"));
});

test("lecons falls back to the general domain", () => {
  const { code, body } = run(["lecons", PROFILE, "spatial"]);
  assert.equal(code, 0);
  assert.equal(body.domain, "general");
  assert.equal(typeof body.text, "string");
});

test("verifier accepts the fixture draft and rejects a bad one", () => {
  assert.deepEqual(run(["verifier", PROFILE, DRAFT]), { code: 0, body: { errors: [], warnings: [] } });
  const { code, body } = run(["verifier", PROFILE, badDraft()]);
  assert.equal(code, 1);
  assert.deepEqual(body.errors.map((item) => item.rule).sort(), ["R1", "R2"]);
});

test("generer refuses a draft with errors", () => {
  const { code, body } = run(["generer", PROFILE, badDraft(), temp()]);
  assert.equal(code, 1);
  assert.equal(body.refused, true);
  assert.equal(body.errors.length, 2);
});

test("generer builds both documents", { skip }, () => {
  const { code, body } = run(["generer", PROFILE, DRAFT, temp(), "--date", "2026-10-07"]);
  assert.equal(code, 0);
  assert.equal(body.cv.pages, 1);
  assert.equal(body.letter.pages, 1);
});

test("ligne prints the row, the header row, and rejects a bad date", () => {
  assert.equal(run(["ligne", PROFILE, DRAFT, "--date", "2026-10-07"]).body.values[5], "07/10/2026");
  assert.equal(run(["ligne", "--entetes"]).body.values[0], "Entreprise");
  assert.equal(run(["ligne", PROFILE, DRAFT, "--date", "07/10/2026"]).code, 2);
});

test("diagnostic compiles the sample documents", { skip }, () => {
  const { code, body } = run(["diagnostic", temp()]);
  assert.equal(code, 0);
  assert.ok(body.report.includes("CV : compilé, 1 page(s)"));
  assert.ok(body.report.includes("Lettre : compilée, 1 page(s)"));
});

test("an unknown command lists the commands", () => {
  const { code, body } = run(["inconnue"]);
  assert.equal(code, 2);
  assert.ok(body.commands.includes("generer"));
});

test("the entry point prints JSON and sets the exit code", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("../atelier.mjs", import.meta.url)), "ligne", "--entetes"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout).values.length, 12);
});
