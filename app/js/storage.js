import { validateProfile, normalizeProfile } from "./profile.js";
import { profileFilename } from "./filenames.js";

export const STORAGE_KEY = "candidature-app/profile/v1";
export const EXPORT_REMINDER_DAYS = 14;
export const SIZE_WARNING_BYTES = 4 * 1024 * 1024;
const DAY_MS = 24 * 60 * 60 * 1000;

export function storageAvailable(storage) {
  try {
    const probe = `${STORAGE_KEY}/probe`;
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function parseProfileText(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, errors: ["Ce fichier n'est pas un profil lisible (JSON invalide)."] };
  }
  const result = validateProfile(value);
  return result.ok ? { ok: true, profile: normalizeProfile(value), errors: [] } : { ok: false, errors: result.errors };
}

export function loadProfile(storage) {
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return null;
    const result = parseProfileText(text);
    return result.ok ? result.profile : null;
  } catch {
    return null;
  }
}

export function saveProfile(storage, profile) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export function createAutosave(save, delayMs = 500, timers = globalThis) {
  let handle = null;
  let pending = null;
  const flush = () => {
    if (handle !== null) timers.clearTimeout(handle);
    handle = null;
    if (pending === null) return;
    const profile = pending;
    pending = null;
    save(profile);
  };
  const schedule = (profile) => {
    pending = profile;
    if (handle !== null) timers.clearTimeout(handle);
    handle = timers.setTimeout(flush, delayMs);
  };
  return { schedule, flush };
}

export function needsExportReminder(profile, now = new Date()) {
  const last = Date.parse(profile.meta.lastExportAt ?? "");
  return Number.isNaN(last) || now.getTime() - last > EXPORT_REMINDER_DAYS * DAY_MS;
}

export function profileSizeBytes(profile) {
  return new TextEncoder().encode(JSON.stringify(profile)).length;
}

export async function exportProfile({ downloads, profile, now = new Date() }) {
  const exportedAt = now.toISOString();
  const next = { ...profile, meta: { ...profile.meta, lastExportAt: exportedAt } };
  await downloads.save({
    filename: profileFilename({ fullName: profile.identity.fullName, date: exportedAt.slice(0, 10) }),
    data: JSON.stringify(next, null, 2)
  });
  return next;
}
