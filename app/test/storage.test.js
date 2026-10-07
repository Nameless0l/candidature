import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  STORAGE_KEY, SIZE_WARNING_BYTES, storageAvailable, loadProfile, saveProfile, parseProfileText,
  createAutosave, needsExportReminder, profileSizeBytes, exportProfile
} from "../js/storage.js";
import { normalizeProfile } from "../js/profile.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

const blocked = {
  getItem() { throw new Error("blocked"); },
  setItem() { throw new Error("blocked"); },
  removeItem() { throw new Error("blocked"); }
};

test("storageAvailable detects blocked storage", () => {
  assert.equal(storageAvailable(fakeStorage()), true);
  assert.equal(storageAvailable(blocked), false);
});

test("saveProfile and loadProfile round-trip", () => {
  const storage = fakeStorage();
  assert.equal(saveProfile(storage, fixture()), true);
  assert.deepEqual(loadProfile(storage), normalizeProfile(fixture()));
  assert.equal(saveProfile(blocked, fixture()), false);
});

test("loadProfile returns null for missing, invalid or foreign data", () => {
  const storage = fakeStorage();
  assert.equal(loadProfile(storage), null);
  storage.setItem(STORAGE_KEY, "{oops");
  assert.equal(loadProfile(storage), null);
  storage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 7 }));
  assert.equal(loadProfile(storage), null);
  assert.equal(loadProfile(blocked), null);
});

test("parseProfileText explains problems in French", () => {
  assert.deepEqual(parseProfileText("pas du json").errors, ["Ce fichier n'est pas un profil lisible (JSON invalide)."]);
  assert.ok(parseProfileText(JSON.stringify({ schemaVersion: 2 })).errors[0].includes("Version de profil non reconnue"));
  assert.equal(parseProfileText(JSON.stringify(fixture())).ok, true);
});

test("createAutosave coalesces changes and flushes on demand", () => {
  const saved = [];
  let scheduled = null;
  const timers = {
    setTimeout: (fn) => {
      scheduled = fn;
      return 1;
    },
    clearTimeout: () => {
      scheduled = null;
    }
  };
  const autosave = createAutosave((profile) => saved.push(profile), 500, timers);
  autosave.schedule("a");
  autosave.schedule("b");
  assert.deepEqual(saved, []);
  scheduled();
  assert.deepEqual(saved, ["b"]);
  autosave.schedule("c");
  autosave.flush();
  assert.deepEqual(saved, ["b", "c"]);
  autosave.flush();
  assert.deepEqual(saved, ["b", "c"]);
});

test("needsExportReminder after 14 days or when never exported", () => {
  const now = new Date("2026-09-29T12:00:00.000Z");
  const at = (iso) => ({ ...fixture(), meta: { ...fixture().meta, lastExportAt: iso } });
  assert.equal(needsExportReminder(at(""), now), true);
  assert.equal(needsExportReminder(at("2026-09-26T12:00:00.000Z"), now), false);
  assert.equal(needsExportReminder(at("2026-09-10T12:00:00.000Z"), now), true);
});

test("exportProfile saves a dated JSON file and records the export", async () => {
  const saves = [];
  const downloads = {
    save: async (request) => {
      saves.push(request);
      return { status: "saved" };
    }
  };
  const next = await exportProfile({ downloads, profile: fixture(), now: new Date("2026-09-29T12:00:00.000Z") });
  assert.equal(saves[0].filename, "profil_candidature_camille_martin_2026-09-29.json");
  assert.equal(JSON.parse(saves[0].data).meta.lastExportAt, "2026-09-29T12:00:00.000Z");
  assert.equal(next.meta.lastExportAt, "2026-09-29T12:00:00.000Z");
});

test("exportProfile propagates a declined save", async () => {
  const downloads = {
    save: async () => {
      throw { code: "declined" };
    }
  };
  await assert.rejects(exportProfile({ downloads, profile: fixture() }), (error) => error.code === "declined");
});

test("profileSizeBytes measures the serialized profile", () => {
  assert.ok(profileSizeBytes(fixture()) > 1000);
  assert.ok(profileSizeBytes(fixture()) < SIZE_WARNING_BYTES);
});
