import { spawnSync } from "node:child_process";
import { compact } from "./text.js";

const PYPDF = [
  "import sys",
  "from pypdf import PdfReader",
  "sys.stdout.reconfigure(encoding='utf-8')",
  "print('\\n'.join((page.extract_text() or '') for page in PdfReader(sys.argv[1]).pages))"
].join("\n");

const TOOLS = [
  { name: "pdftotext", command: "pdftotext", args: (path) => ["-enc", "UTF-8", path, "-"] },
  { name: "pypdf", command: "python3", args: (path) => ["-c", PYPDF, path] },
  { name: "pypdf", command: "python", args: (path) => ["-c", PYPDF, path] }
];

export function extractPdfText(pdfPath) {
  for (const tool of TOOLS) {
    const result = spawnSync(tool.command, tool.args(pdfPath), { encoding: "utf8", timeout: 60000 });
    if (result.status === 0 && String(result.stdout).trim()) return { tool: tool.name, text: String(result.stdout) };
  }
  return { tool: "", text: "" };
}

export function pdfTextTool() {
  for (const tool of TOOLS) {
    const probe = tool.name === "pdftotext" ? ["-v"] : ["-c", "import pypdf"];
    const result = spawnSync(tool.command, probe, { encoding: "utf8", timeout: 30000 });
    if (result.status === 0 || (tool.name === "pdftotext" && !result.error)) return tool.name;
  }
  return "";
}

const digits = (value) => String(value ?? "").replace(/\D/g, "");

export function checkPdfText({ text, expected }) {
  const problems = [];
  const plain = String(text ?? "").normalize("NFKC");
  const squeezed = compact(plain);
  if (!squeezed) return ["Le PDF ne contient aucun texte lisible."];
  if (/\(cid:\d+\)|\uFFFD/.test(plain)) problems.push("Le texte extrait contient des caractères illisibles.");
  for (const [label, value] of expected.phrases ?? []) {
    if (value && !squeezed.includes(compact(value))) problems.push(`${label} introuvable dans le texte du PDF : « ${String(value).slice(0, 60)} ».`);
  }
  if (expected.email) {
    const at = plain.toLowerCase().indexOf(expected.email.toLowerCase());
    if (at === -1) problems.push(`Adresse mail introuvable dans le texte du PDF : ${expected.email}.`);
    else if (/[a-z0-9._%+-]/i.test(plain[at - 1] ?? " ")) problems.push(`L'adresse mail est collée au texte qui la précède : un formulaire la lira mal (${expected.email}).`);
  }
  if (expected.phone && !digits(plain).includes(digits(expected.phone))) problems.push(`Téléphone introuvable dans le texte du PDF : ${expected.phone}.`);
  const lines = plain.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (/^\d{1,2}$/.test(lines.at(-1) ?? "")) problems.push("Un numéro de page traîne à la fin du texte.");
  if (/\p{L}-\r?\n\s*\p{Ll}/u.test(plain)) problems.push("Un mot est coupé en fin de ligne : la recherche par mot-clé peut le manquer.");
  return problems;
}
