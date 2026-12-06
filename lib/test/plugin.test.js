import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { PLUGIN_DIR, pluginEntries } from "../../scripts/build-plugin.mjs";
import { skillVersion } from "../../scripts/build-skill.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const lf = (buffer) => buffer.toString("utf8").replace(/\r\n/g, "\n");
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
const files = walk(PLUGIN_DIR).map((path) => relative(PLUGIN_DIR, path).split(sep).join("/")).sort();
const manifest = JSON.parse(readFileSync(join(PLUGIN_DIR, ".claude-plugin", "plugin.json"), "utf8"));
const marketplace = JSON.parse(readFileSync(join(ROOT, ".claude-plugin", "marketplace.json"), "utf8"));

test("the plugin folder holds the skill as npm run plugin writes it", () => {
  const expected = pluginEntries();
  const generated = files.filter((name) => name !== "README.md" && !name.startsWith(".claude-plugin/"));
  assert.deepEqual(generated, expected.map((item) => item.name).sort(), "plugins/candidature is stale: run npm run plugin");
  for (const { name, data } of expected) {
    assert.equal(lf(readFileSync(join(PLUGIN_DIR, name))), lf(data), `${name} is stale: run npm run plugin`);
  }
});

test("the manifest names the plugin and follows the skill version", () => {
  assert.match(manifest.name, /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/);
  assert.equal(manifest.version, skillVersion(), "run npm run plugin");
  for (const key of ["description", "license", "repository"]) assert.ok(manifest[key], key);
  assert.ok(manifest.author?.name);
});

test("the plugin keeps to the file rules of Anthropic's directory", () => {
  assert.ok(files.length <= 512, `${files.length} files`);
  for (const name of files) {
    assert.match(name, /^(?:[A-Za-z0-9._-]+\/)*(?:LICENSE|[A-Za-z0-9_-][A-Za-z0-9._-]*\.(?:md|js|mjs|json)|\.claude-plugin\/icon\.png)$/, name);
    assert.ok(statSync(join(PLUGIN_DIR, name)).size < 256 * 1024, `${name} is over 256 KiB`);
  }
  const lower = files.map((name) => name.toLowerCase());
  assert.equal(new Set(lower).size, lower.length);
});

test("the plugin README is long enough to be the directory listing", () => {
  const prose = readFileSync(join(PLUGIN_DIR, "README.md"), "utf8").replace(/```[\s\S]*?```/g, " ");
  assert.ok(prose.split(/\s+/).filter(Boolean).length >= 40);
});

test("the marketplace lists the plugin from its folder", () => {
  assert.equal(marketplace.plugins.length, 1);
  assert.equal(marketplace.plugins[0].name, manifest.name);
  assert.equal(marketplace.plugins[0].source, "./plugins/candidature");
  assert.ok(marketplace.owner?.name);
});
