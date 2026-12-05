import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkCorpus, renderCorpusModule, renderLessonsMarkdown, buildCorpus, PATHS } from "../../scripts/build-corpus.mjs";
import { LESSONS, CORPUS_META } from "../corpus-data.js";

const read = (path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const lessons = () => JSON.parse(read(PATHS.lessons));
const meta = () => JSON.parse(read(PATHS.meta));

test("the shipped corpus is valid and non-empty", () => {
  assert.doesNotThrow(() => checkCorpus(lessons(), meta()));
  assert.ok(lessons().length >= 3);
});

test("checkCorpus rejects duplicates, invalid records and bad meta", () => {
  const [first] = lessons();
  assert.throws(() => checkCorpus([first, first], meta()), /duplicate id/);
  assert.throws(() => checkCorpus([{ ...first, domain: "space" }], meta()), /invalid domain/);
  assert.throws(() => checkCorpus(lessons(), { formUrl: 3 }), /meta\.json/);
  assert.throws(() => checkCorpus({}, meta()), /array/);
});

test("the generated module is in sync with corpus/", () => {
  assert.equal(read(PATHS.module), renderCorpusModule(lessons(), meta()));
  assert.deepEqual(LESSONS, lessons());
  assert.deepEqual(CORPUS_META, meta());
});

test("LESSONS.md groups lessons by domain and is in sync", () => {
  const markdown = renderLessonsMarkdown(lessons(), meta());
  assert.ok(markdown.startsWith("# Leçons de la promo"));
  assert.ok(markdown.includes("## Automatique et robotique"));
  assert.ok(markdown.includes("- Concerne : perception"));
  assert.ok(markdown.includes("## Toutes candidatures"));
  assert.equal(read(PATHS.markdown), markdown);
});

test("buildCorpus writes both outputs", async () => {
  const directory = mkdtempSync(join(tmpdir(), "corpus-"));
  const paths = {
    lessons: join(directory, "lessons.json"),
    meta: join(directory, "meta.json"),
    markdown: join(directory, "LESSONS.md"),
    module: join(directory, "corpus-data.js")
  };
  writeFileSync(paths.lessons, JSON.stringify(lessons()));
  writeFileSync(paths.meta, JSON.stringify(meta()));
  const result = await buildCorpus(paths);
  assert.equal(result.count, lessons().length);
  assert.equal(read(paths.module), renderCorpusModule(lessons(), meta()));
  assert.equal(read(paths.markdown), renderLessonsMarkdown(lessons(), meta()));
});
