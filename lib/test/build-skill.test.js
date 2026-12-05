import { test } from "node:test";
import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { zipEntries } from "../../scripts/zip.mjs";
import { skillEntries, skillVersion, buildSkill } from "../../scripts/build-skill.mjs";
import { run } from "../candidature.mjs";
import { CHECKS, DOMAINS, TEMPLATES, MAX_BULLET_LENGTH, LINKEDIN_NOTE_MAX, LETTER_PARAGRAPHS, LETTER_WORDS, MESSAGE_LIMITS, MESSAGE_FIELDS } from "../rules.js";
import { STATUSES } from "../tracking.js";
import { SHEET_COLUMNS } from "../sheet.js";
import { normalizeProfile, assignIds, validateProfile, ignoredKeys } from "../profile.js";
import { normalizeDraft } from "../draft.js";

const SKILL = fileURLToPath(new URL("../../skill/candidature/", import.meta.url));
const lf = (text) => text.replace(/\r\n/g, "\n");
const skillText = lf(readFileSync(join(SKILL, "SKILL.md"), "utf8"));
const references = readdirSync(join(SKILL, "references")).filter((name) => name.endsWith(".md")).sort();
const reference = (name) => lf(readFileSync(join(SKILL, "references", name), "utf8"));
const everything = [skillText, ...references.map(reference)].join("\n");
const jsonBlocks = (text) => [...text.matchAll(/```json\n([\s\S]*?)```/g)].map((match) => match[1]);
const fixtureProfile = () => assignIds(normalizeProfile(JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"))));

function listZip(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buffer.readUInt16LE(end + 10);
  let offset = buffer.readUInt32LE(end + 16);
  const entries = [];
  for (let index = 0; index < count; index += 1) {
    const size = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const local = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString("utf8", offset + 46, offset + 46 + nameLength);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    entries.push({ name, data: inflateRawSync(buffer.subarray(start, start + size)) });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

test("zipEntries round-trips names and contents", () => {
  const listed = listZip(zipEntries([
    { name: "dossier/a.txt", data: Buffer.from("Bonjour é") },
    { name: "dossier/b/c.json", data: Buffer.from("{}") }
  ]));
  assert.deepEqual(listed.map((item) => item.name), ["dossier/a.txt", "dossier/b/c.json"]);
  assert.equal(listed[0].data.toString("utf8"), "Bonjour é");
});

test("skillEntries lays out the skill folder for claude.ai", () => {
  const entries = skillEntries();
  const names = entries.map((item) => item.name);
  for (const expected of [
    "candidature/SKILL.md",
    "candidature/references/candidature.md",
    "candidature/scripts/candidature.mjs",
    "candidature/scripts/checker.js",
    "candidature/scripts/corpus-data.js",
    "candidature/scripts/tracking.js",
    "candidature/scripts/unicode.js",
    "candidature/scripts/exemple/exemple-profil.json",
    "candidature/scripts/exemple/exemple-brouillon.json"
  ]) assert.ok(names.includes(expected), expected);
  assert.ok(names.every((name) => name.startsWith("candidature/") && !name.includes("\\")));
  assert.ok(!names.some((name) => name.includes("/test/")));
  assert.ok(entries.every((item) => !item.data.includes("\r\n")));
});

test("buildSkill writes one zip, candidature.zip", () => {
  assert.match(skillVersion(), /^\d+\.\d+\.\d+$/);
  const { file, count } = buildSkill(mkdtempSync(join(tmpdir(), "candidature-zip-")));
  assert.ok(file.endsWith("candidature.zip"));
  assert.equal(listZip(readFileSync(file)).length, count);
});

test("the front matter fits claude.ai and puts the trigger words first", () => {
  const [, frontMatter] = /^---\n([\s\S]*?)\n---\n/.exec(skillText);
  const keys = frontMatter.split("\n").filter((line) => /^[a-z]/.test(line)).map((line) => line.split(":")[0]);
  assert.deepEqual(keys, ["name", "description", "metadata"]);
  assert.match(frontMatter, /^name: candidature$/m);
  const description = /^description: (.*)$/m.exec(frontMatter)[1];
  assert.ok(description.length <= 1024, `description: ${description.length} characters`);
  assert.equal(description.includes(": "), false);
  assert.equal(description.includes(" #"), false);
  assert.equal(/^["'>|&*!%@`[{]/.test(description), false);
  const head = description.slice(0, 200);
  for (const word of ["CV", "lettre de motivation", "stage", "alternance", "contacts RH", "mail", "LinkedIn", "relance", "suivi", "entretien", "refus"]) {
    assert.ok(head.includes(word), `« ${word} » must be in the first 200 characters`);
  }
});

test("SKILL.md names every reference, and references only point to files that exist", () => {
  const named = new Set([...skillText.matchAll(/references\/([a-z]+\.md)/g)].map((match) => match[1]));
  assert.deepEqual([...named].sort(), references);
  for (const name of references) {
    for (const [, other] of reference(name).matchAll(/references\/([a-z]+\.md)/g)) assert.ok(references.includes(other), `${name} points to ${other}`);
  }
  assert.ok(skillText.split("\n").length < 300);
  for (const name of references) assert.ok(reference(name).split("\n").length < 250, name);
});

test("the documented commands and options are those of the CLI", () => {
  const commands = run(["inconnue"]).body.commands;
  const documented = [...skillText.matchAll(/^\| `([a-z]+)[ `]/gm)].map((match) => match[1]);
  assert.deepEqual([...new Set(documented)].sort(), [...commands].sort());
  for (const [, command] of everything.matchAll(/`([a-z]+) (?:[a-z]+ )?\.\/candidature\//g)) assert.ok(commands.includes(command), command);
  const options = new Set([...everything.matchAll(/`[^`\n]*?--([a-z]+)[^`\n]*`/g)].map((match) => match[1]));
  for (const option of options) assert.ok(["date", "write", "gabarit", "note", "relance", "messages", "entetes"].includes(option), option);
  for (const option of ["write", "gabarit", "relance", "messages", "entetes", "note", "date"]) assert.ok(options.has(option), option);
  for (const action of ["ajouter", "statut", "liste"]) assert.ok(everything.includes(`suivi ${action}`), action);
});

test("rule codes, domains, templates, statuses and limits in the docs match the code", () => {
  for (const [code] of everything.matchAll(/\bR\d+\b/g)) assert.ok(Object.hasOwn(CHECKS, code), code);
  for (const domain of DOMAINS) {
    assert.ok(reference("candidature.md").includes(`\`${domain}\``), `candidature.md: ${domain}`);
    assert.ok(reference("profil.md").includes(`\`${domain}\``), `profil.md: ${domain}`);
  }
  for (const template of TEMPLATES) assert.ok(reference("candidature.md").includes(`\`${template}\``), template);
  for (const status of STATUSES) assert.ok(reference("suivi.md").includes(status), status);
  for (const column of SHEET_COLUMNS) assert.ok(reference("suivi.md").includes(column), column);
  for (const field of MESSAGE_FIELDS) assert.ok(reference("contacts.md").includes(`\`${field}\``), field);
  const contacts = reference("contacts.md");
  for (const key of ["emailBody", "followUp", "followUp2", "thankYou"]) assert.ok(contacts.includes(`${MESSAGE_LIMITS[key].words} words`), key);
  assert.ok(contacts.includes(`${LINKEDIN_NOTE_MAX} characters`));
  assert.ok(contacts.includes(`${MESSAGE_LIMITS.linkedinMessage.chars} characters`));
  const application = reference("candidature.md");
  assert.ok(application.includes(`${MAX_BULLET_LENGTH} characters`));
  assert.ok(application.includes(`${LETTER_PARAGRAPHS.min} to ${LETTER_PARAGRAPHS.max} paragraphs`));
  assert.ok(application.includes(`over ${LETTER_WORDS.max} words`));
});

test("the JSON examples of the references are accepted as they are", () => {
  const [profileExample] = jsonBlocks(reference("profil.md")).map((block) => JSON.parse(block));
  assert.deepEqual(ignoredKeys(profileExample), []);
  assert.equal(validateProfile(assignIds(normalizeProfile(profileExample))).ok, true);

  const owner = fixtureProfile();
  const draftExample = JSON.parse(jsonBlocks(reference("candidature.md")).at(-1));
  assert.deepEqual(normalizeDraft(draftExample, owner).ignored, []);
  assert.deepEqual(Object.keys(draftExample.messages), MESSAGE_FIELDS);

  const spontaneous = normalizeDraft(JSON.parse(jsonBlocks(reference("spontanee.md"))[0]), owner);
  assert.deepEqual([spontaneous.kind, spontaneous.ignored, spontaneous.target.facts.length], ["spontaneous", [], 1]);

  const english = normalizeDraft({ language: "en", ...JSON.parse(`{${jsonBlocks(reference("anglais.md"))[0]}}`) }, owner);
  assert.equal(english.language, "en");
  assert.ok(english.cvDraft.translated.availability.startsWith("I am available from"));
  assert.deepEqual(Object.keys(english.cvDraft.translated.experiences), ["exp-1"]);

  const contact = JSON.parse(jsonBlocks(reference("contacts.md"))[0]);
  assert.deepEqual(Object.keys(contact).sort(), ["email", "emailSource", "emailStatus", "linkedin", "name", "relation", "source", "title"]);
});

test("the built zip runs on its own", () => {
  const dir = mkdtempSync(join(tmpdir(), "candidature-skill-"));
  const { file } = buildSkill(dir);
  for (const { name, data } of listZip(readFileSync(file))) {
    const target = join(dir, "extrait", name);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, data);
  }
  const scripts = join(dir, "extrait", "candidature", "scripts");
  const cli = (...args) => {
    const result = spawnSync(process.execPath, [join(scripts, "candidature.mjs"), ...args], { encoding: "utf8" });
    return { code: result.status, body: JSON.parse(result.stdout) };
  };
  const sample = [join(scripts, "exemple", "exemple-profil.json"), join(scripts, "exemple", "exemple-brouillon.json")];
  const version = cli("version");
  assert.deepEqual([version.code, version.body.skill], [0, skillVersion()]);
  const profile = cli("profil", sample[0], "--date", "2026-12-07");
  assert.deepEqual([profile.code, profile.body.ok, profile.body.warnings], [0, true, []]);
  const checked = cli("verifier", ...sample, "--date", "2026-12-07");
  assert.deepEqual([checked.code, checked.body.errors], [0, []]);
  assert.equal(cli("conditions", ...sample, "--date", "2026-12-07").body.ok, true);
  assert.equal(cli("lecons", sample[0], "embedded", sample[1]).code, 0);
  assert.equal(cli("entretien", ...sample, "--date", "2026-12-07").body.company, "Nexatek Robotics");
});
