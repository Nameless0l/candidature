import { test } from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkPdfText, extractPdfText, pdfTextTool } from "../pdftext.js";

const expected = {
  email: "camille.martin@etudiant.example",
  phone: "(+33) 6 00 00 00 00",
  phrases: [["Nom", "Camille MARTIN"], ["Expérience", "Stage développeur firmware"]]
};
const good = "Camille MARTIN\nCergy | (+33) 6 00 00 00 00 | camille.martin@etudiant.example\nStage développeur firmware, Tilia Instruments\n";
const check = (text) => checkPdfText({ text, expected });

test("a clean text layer has no problem, whatever the line breaks and ligatures", () => {
  assert.deepEqual(check(good), []);
  assert.deepEqual(check(good.replace("Stage développeur", "Stage\ndéveloppeur")), []);
  assert.deepEqual(check(good.replace("firmware", "ﬁrmware")), []);
});

test("each defect of the text layer is named", () => {
  assert.deepEqual(check(""), ["Le PDF ne contient aucun texte lisible."]);
  assert.deepEqual(check(good.replace(" | camille.martin", " Mailcamille.martin")), ["L'adresse mail est collée au texte qui la précède : un formulaire la lira mal (camille.martin@etudiant.example)."]);
  assert.deepEqual(check(good.replace("camille.martin@etudiant.example", "")), ["Adresse mail introuvable dans le texte du PDF : camille.martin@etudiant.example."]);
  assert.deepEqual(check(good.replace("(+33) 6 00 00 00 00", "")), ["Téléphone introuvable dans le texte du PDF : (+33) 6 00 00 00 00."]);
  assert.deepEqual(check(`${good}1\n`), ["Un numéro de page traîne à la fin du texte."]);
  assert.deepEqual(check(good.replace("développeur", "dévelop-\npeur")), ["Un mot est coupé en fin de ligne : la recherche par mot-clé peut le manquer."]);
  assert.deepEqual(check(good.replace("Tilia Instruments", "(cid:12)(cid:7)")), ["Le texte extrait contient des caractères illisibles."]);
  assert.deepEqual(check(good.replace("Stage développeur firmware", "Stage")), ["Expérience introuvable dans le texte du PDF : « Stage développeur firmware »."]);
});

test("extractPdfText returns nothing for a file that is not there", () => {
  assert.deepEqual(extractPdfText(join(tmpdir(), "candidature-absent.pdf")), { tool: "", text: "" });
  assert.ok(["pdftotext", "pypdf", ""].includes(pdfTextTool()));
});
