import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { skillEntries, skillVersion } from "./build-skill.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const PLUGIN_DIR = join(ROOT, "plugins", "candidature");
const MANIFEST = join(PLUGIN_DIR, ".claude-plugin", "plugin.json");

const lf = (text) => text.replace(/\r\n/g, "\n");

export function pluginEntries() {
  return [
    { name: "LICENSE", data: Buffer.from(lf(readFileSync(join(ROOT, "LICENSE"), "utf8")), "utf8") },
    ...skillEntries().map((item) => ({ name: `skills/${item.name}`, data: item.data }))
  ];
}

export function buildPlugin() {
  rmSync(join(PLUGIN_DIR, "skills"), { recursive: true, force: true });
  const entries = pluginEntries();
  for (const { name, data } of entries) {
    const path = join(PLUGIN_DIR, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, data);
  }
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  manifest.version = skillVersion();
  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
  return { count: entries.length, version: manifest.version };
}

const invokedDirectly = Boolean(process.argv[1]) && resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();

if (invokedDirectly) {
  const { count, version } = buildPlugin();
  console.log(`plugin: ${PLUGIN_DIR} (${count} files, version ${version})`);
}
