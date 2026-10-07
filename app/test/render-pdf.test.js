import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCvModel, buildLetterModel } from "../js/cv-model.js";
import { cvDocDefinition, letterDocDefinition, renderPdf } from "../js/render-pdf.js";

const fixture = () => JSON.parse(readFileSync(new URL("./fixtures/profile.json", import.meta.url), "utf8"));
const cvModel = () => buildCvModel({
  profile: fixture(),
  application: {
    selection: ["exp-1", "exp-2"],
    color: "#002D72",
    extrasLimit: null,
    cvDraft: { headline: "Alternance", hook: "Accroche.", bullets: { "exp-1": ["Puce A"], "exp-2": ["Puce B", "Puce C"] }, skills: [{ category: "Langages", items: ["C"] }] }
  }
});
const inOrder = (text, parts) => {
  const positions = parts.map((part) => text.indexOf(part));
  return positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1]));
};

test("cvDocDefinition lays out every section in order", () => {
  const definition = cvDocDefinition(cvModel());
  const serialized = JSON.stringify(definition);
  assert.equal(definition.pageSize, "A4");
  assert.deepEqual(definition.pageMargins, [28, 20, 28, 20]);
  assert.ok(inOrder(serialized, ["Camille MARTIN", "FORMATION", "COMPÉTENCES TECHNIQUES", "EXPÉRIENCES ET PROJETS", "DISTINCTIONS ET ENGAGEMENTS"]));
  assert.ok(serialized.includes("Puce C"));
  assert.ok(serialized.includes("\"lineColor\":\"#002D72\""));
  assert.ok(!serialized.includes("undefined"));
});

test("cvDocDefinition skips empty sections", () => {
  const serialized = JSON.stringify(cvDocDefinition({ ...cvModel(), education: [], extras: [] }));
  assert.ok(!serialized.includes("FORMATION"));
  assert.ok(!serialized.includes("DISTINCTIONS"));
});

test("letterDocDefinition contains the letter parts in order", () => {
  const model = buildLetterModel({
    profile: fixture(),
    application: { company: "Nexatek Robotics", letterDraft: { subject: "Candidature", paragraphs: ["Premier.", "Second."] } },
    dateText: "29 septembre 2026"
  });
  const serialized = JSON.stringify(letterDocDefinition(model));
  assert.ok(inOrder(serialized, ["Cergy, le 29 septembre 2026", "Nexatek Robotics", "Objet : ", "Madame, Monsieur,", "Premier.", "Second.", "salutations distinguées"]));
});

test("renderPdf returns the blob and the page count", async () => {
  let received;
  const fakePdfMake = {
    createPdf(definition) {
      received = definition;
      return {
        getBlob(callback) {
          definition.footer(1, 2);
          definition.footer(2, 2);
          callback("BLOB");
        }
      };
    }
  };
  assert.deepEqual(await renderPdf({ content: [] }, fakePdfMake), { blob: "BLOB", pageCount: 2 });
  assert.equal(typeof received.footer, "function");
});

test("renderPdf rejects when pdfmake is missing or throws", async () => {
  await assert.rejects(renderPdf({ content: [] }, undefined), /pdfmake is not loaded/);
  await assert.rejects(renderPdf({ content: [] }, { createPdf() { throw new Error("boom"); } }), /boom/);
});
