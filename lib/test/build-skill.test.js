import { test } from "node:test";
import assert from "node:assert/strict";
import { inflateRawSync } from "node:zlib";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zipEntries } from "../../scripts/zip.mjs";
import { skillEntries, skillVersion, buildSkill } from "../../scripts/build-skill.mjs";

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
    "atelier-candidature/SKILL.md",
    "atelier-candidature/references/candidature.md",
    "atelier-candidature/scripts/atelier.mjs",
    "atelier-candidature/scripts/checker.js",
    "atelier-candidature/scripts/corpus-data.js",
    "atelier-candidature/scripts/sample/profil.json",
    "atelier-candidature/scripts/sample/brouillon.json"
  ]) assert.ok(names.includes(expected), expected);
  assert.ok(names.every((name) => name.startsWith("atelier-candidature/") && !name.includes("\\")));
  assert.ok(!names.some((name) => name.includes("/test/")));
  assert.ok(entries.every((item) => !item.data.includes("\r\n")));
});

test("buildSkill writes a versioned zip", () => {
  assert.match(skillVersion(), /^\d+\.\d+\.\d+$/);
  const { file, count } = buildSkill(mkdtempSync(join(tmpdir(), "atelier-zip-")));
  assert.ok(file.endsWith(`atelier-candidature-${skillVersion()}.zip`));
  assert.equal(listZip(readFileSync(file)).length, count);
});
