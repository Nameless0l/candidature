import { MATH_SYMBOLS } from "./unicode.js";

const ESCAPES = {
  "\\": "\\textbackslash{}",
  "&": "\\&",
  "%": "\\%",
  "$": "\\$",
  "#": "\\#",
  "_": "\\_",
  "{": "\\{",
  "}": "\\}",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}"
};

export const FILL_MARK = "CANDIDATURE-FILL";

export const CV_DENSITIES = {
  compact: { size: "10pt", side: "1.1cm", top: "0.8cm", before: "5pt", after: "3pt", gap: "3pt", lead: "2pt" },
  normal: { size: "11pt", side: "1.3cm", top: "1cm", before: "8pt", after: "4pt", gap: "5pt", lead: "3pt" },
  airy: { size: "12pt", side: "1.7cm", top: "1.5cm", before: "13pt", after: "6pt", gap: "8pt", lead: "5pt" },
  ample: { size: "12pt", side: "1.9cm", top: "1.9cm", before: "20pt", after: "8pt", gap: "13pt", lead: "7pt" }
};

export const LETTER_LAYOUTS = {
  small: { size: "10pt", margin: "1.8cm", scale: 0.5, skip: "0.55em" },
  compact: { size: "11pt", margin: "1.9cm", scale: 0.65, skip: "0.6em" },
  normal: { size: "11pt", margin: "2.3cm", scale: 1, skip: "0.8em" },
  airy: { size: "12pt", margin: "2.7cm", scale: 1.25, skip: "0.9em" }
};

const TEMPLATE_STYLES = {
  classique: { sans: false, uppercase: true },
  epure: { sans: false, uppercase: false },
  moderne: { sans: true, uppercase: true }
};

export function escapeLatex(value) {
  let out = "";
  for (const char of String(value ?? "")) {
    const code = char.codePointAt(0);
    if (Object.hasOwn(ESCAPES, char)) out += ESCAPES[char];
    else if (code === 0xA0) out += "~";
    else if (MATH_SYMBOLS.has(code)) out += `\\ensuremath{${MATH_SYMBOLS.get(code)}}`;
    else out += char;
  }
  return out.replace(/-(?=-)/g, "-{}").replace(/<(?=<)/g, "<{}").replace(/>(?=>)/g, ">{}").replace(/,(?=,)/g, ",{}");
}

export function escapeUrl(url) {
  return String(url ?? "").trim().replace(/\s+/g, "").replace(/([%#])/g, "\\$1");
}

function rgb(color) {
  const hex = /^#?([0-9a-f]{6})$/i.exec(String(color ?? ""))?.[1] ?? "23377B";
  return [0, 2, 4].map((index) => (parseInt(hex.slice(index, index + 2), 16) / 255).toFixed(3)).join(",");
}

function preamble({ size, geometry, engine, reduced, language, color, meta, sans, macros }) {
  const e = escapeLatex;
  const unicode = engine !== "pdflatex";
  return [
    `\\documentclass[a4paper,${size}]{article}`,
    ...(unicode ? ["\\usepackage{fontspec}"] : ["\\usepackage[utf8]{inputenc}", "\\usepackage[T1]{fontenc}"]),
    `\\usepackage[${language === "en" ? "english" : "french"}]{babel}`,
    ...(language === "en" ? [] : ["\\frenchsetup{AutoSpacePunctuation=false, StandardLists=true}"]),
    `\\usepackage[${geometry}]{geometry}`,
    reduced ? "\\usepackage{color}" : "\\usepackage{xcolor}",
    ...(reduced || unicode ? [] : ["\\usepackage{lmodern}"]),
    "\\usepackage{hyperref}",
    "",
    `\\definecolor{primary}{rgb}{${rgb(color)}}`,
    `\\hypersetup{colorlinks=true, linkcolor=primary, urlcolor=primary, pdfencoding=auto, pdftitle={${e(meta.title)}}, pdfauthor={${e(meta.author)}}, pdfsubject={${e(meta.subject)}}, pdflang={${meta.lang}}}`,
    "\\pagestyle{empty}",
    "\\setlength{\\parindent}{0pt}",
    "\\hyphenpenalty=10000 \\exhyphenpenalty=10000 \\emergencystretch=3em",
    "\\tracinglostchars=2",
    ...(sans ? ["\\renewcommand{\\familydefault}{\\sfdefault}"] : []),
    ...macros,
    ""
  ];
}

const fillMark = `\\par\\typeout{${FILL_MARK} \\the\\pagetotal\\space\\the\\pagegoal}`;
const phone = (value) => escapeLatex(value).replace(/ /g, "~");
const mail = (value) => `\\href{mailto:${escapeUrl(value)}}{${escapeLatex(value)}}`;

function sectionMacro(template, spacing) {
  const open = `\\newcommand{\\cvsection}[1]{\\par\\vspace{${spacing.before}}`;
  const close = `\\par\\nobreak\\vspace{${spacing.after}}}`;
  if (template === "epure") return `${open}{\\large\\bfseries\\color{primary}#1}${close}`;
  if (template === "moderne") return `${open}{\\color{primary}\\rule[-0.15em]{0.35em}{1em}}\\hspace{0.5em}{\\large\\bfseries #1}${close}`;
  return `${open}{\\large\\bfseries\\color{primary}#1}\\par\\nobreak\\vspace{1.5pt}{\\color{primary}\\hrule height 0.5pt}${close}`;
}

const LIST_MACRO = "\\newenvironment{cvlist}{\\begin{list}{\\small\\textbullet}{\\setlength{\\leftmargin}{1.2em}\\setlength{\\labelwidth}{0.6em}\\setlength{\\labelsep}{0.5em}\\setlength{\\itemsep}{0.5pt}\\setlength{\\parsep}{0pt}\\setlength{\\topsep}{2pt}\\setlength{\\partopsep}{0pt}}}{\\end{list}}";

function list(items) {
  return items.length ? ["\\begin{cvlist}", ...items.map((item) => `  \\item ${item}`), "\\end{cvlist}"] : [];
}

function header(model, template, spacing) {
  const e = escapeLatex;
  const bar = " \\textbar{} ";
  const contact = [model.city && e(model.city), model.phone && phone(model.phone), model.email && mail(model.email)].filter(Boolean).join(bar);
  const links = model.links.map((link) => `\\href{${escapeUrl(link.url)}}{${e(link.label)}}`).join(bar);
  const reach = [contact, links].filter(Boolean).map((line) => `{\\small ${line}}\\par`);
  const when = [model.availability, model.rhythm].filter(Boolean).map((line) => `{\\small\\itshape ${e(line)}}\\par`);
  if (template === "epure") {
    return [
      "{\\raggedright",
      `{\\LARGE\\bfseries ${e(model.fullName)}}\\par\\vspace{${spacing.lead}}`,
      model.headline && `{\\large\\color{primary} ${e(model.headline)}}\\par\\vspace{2pt}`,
      ...reach,
      ...when,
      "}"
    ].filter(Boolean);
  }
  if (template === "moderne") {
    return [
      "{\\raggedright",
      `{\\huge\\bfseries\\color{primary} ${e(model.fullName)}}\\par\\vspace{${spacing.lead}}`,
      model.headline && `{\\large\\bfseries ${e(model.headline)}}\\par\\vspace{2pt}`,
      ...reach,
      ...when,
      "}",
      "\\vspace{3pt}{\\color{primary}\\hrule height 1.2pt}"
    ].filter(Boolean);
  }
  return [
    "\\begin{center}",
    `{\\LARGE\\bfseries ${e(model.fullName)}}\\par\\vspace{${spacing.lead}}`,
    model.headline && `{\\large\\bfseries\\color{primary} ${e(model.headline)}}\\par\\vspace{2pt}`,
    ...when,
    when.length ? `\\vspace{${spacing.lead}}` : "",
    ...reach,
    "\\end{center}"
  ].filter(Boolean);
}

export function cvToLatex(model, { reduced = false, engine = "pdflatex", density = "normal" } = {}) {
  const e = escapeLatex;
  const spacing = CV_DENSITIES[density] ?? CV_DENSITIES.normal;
  const template = Object.hasOwn(TEMPLATE_STYLES, model.template) ? model.template : "classique";
  const style = TEMPLATE_STYLES[template];
  const language = model.language === "en" ? "en" : "fr";
  const labels = model.labels ?? {};
  const colon = labels.colon ?? " :";
  const section = (title, body) => (body.length ? [`\\cvsection{${e(style.uppercase ? String(title).toLocaleUpperCase(language) : title)}}`, ...body, ""] : []);
  const head = (parts) => parts.filter(Boolean).join(", ");
  const education = model.education.flatMap((item) => [
    `${head([item.school && `\\textbf{${e(item.school)}}`, e(item.degree), item.period && `\\textit{${e(item.period)}}`])}${item.details ? " \\\\" : ""}`,
    ...(item.details ? [`{\\small ${e(item.details)}}`] : []),
    `\\par\\vspace{${spacing.lead}}`
  ]);
  const skills = list([
    ...model.skills.map((group) => `{\\small\\textbf{${e(group.category)}${colon}} ${e(group.items.join(", "))}}`),
    ...(model.languages.length ? [`{\\small\\textbf{${e(labels.languages ?? "Langues")}${colon}} ${e(model.languages.join(", "))}}`] : [])
  ]);
  const experiences = model.experiences.flatMap((item) => [
    `${head([`\\textbf{${e(item.title)}}`, e(item.context), item.period && `\\textit{${e(item.period)}}`])}${item.tech ? " \\\\" : ""}`,
    ...(item.tech ? [`{\\small\\textit{${e(item.tech)}}}`] : []),
    ...list(item.bullets.map((bullet) => `{\\small ${e(bullet)}}`)),
    `\\par\\vspace{${spacing.gap}}`
  ]);
  const extras = list(model.extras.map((item) => {
    const period = item.period ? ` (${e(item.period)})` : "";
    const details = item.details ? `${colon} ${e(item.details)}` : "";
    return `{\\small\\textbf{${e(item.title)}}${period}${details}}`;
  }));
  return [
    ...preamble({
      size: spacing.size,
      geometry: `left=${spacing.side},right=${spacing.side},top=${spacing.top},bottom=${spacing.top}`,
      engine,
      reduced,
      language,
      color: model.color,
      meta: model.meta ?? { title: model.fullName, author: model.fullName, subject: "", lang: "fr-FR" },
      sans: style.sans,
      macros: [sectionMacro(template, spacing), LIST_MACRO]
    }),
    "\\begin{document}",
    "",
    ...header(model, template, spacing),
    "",
    ...(model.hook ? [`\\vspace{${spacing.lead}}`, `{\\small ${e(model.hook)}}\\par`, ""] : []),
    ...section(labels.education ?? "Formation", education),
    ...section(labels.skills ?? "Compétences techniques", skills),
    ...section(labels.experience ?? "Expériences et projets", experiences),
    ...section(labels.extras ?? "Distinctions et engagements", extras),
    fillMark,
    "\\end{document}",
    ""
  ].join("\n");
}

export function letterToLatex(model, { reduced = false, engine = "pdflatex", layout = "normal" } = {}) {
  const e = escapeLatex;
  const page = LETTER_LAYOUTS[layout] ?? LETTER_LAYOUTS.normal;
  const language = model.language === "en" ? "en" : "fr";
  const gap = (centimetres) => `\\vspace{${(centimetres * page.scale).toFixed(2)}cm}`;
  const lines = (items) => items.filter(Boolean).map((item, index, all) => `    ${item}${index < all.length - 1 ? "\\\\" : ""}`);
  const labels = model.labels ?? { subject: "Objet", colon: " :" };
  return [
    ...preamble({
      size: page.size,
      geometry: `left=${page.margin},right=${page.margin},top=${page.margin},bottom=${page.margin}`,
      engine,
      reduced,
      language,
      color: model.color,
      meta: model.meta ?? { title: model.fullName, author: model.fullName, subject: model.subject, lang: "fr-FR" },
      sans: false,
      macros: [`\\setlength{\\parskip}{${page.skip}}`]
    }),
    "\\begin{document}",
    "",
    "\\begin{minipage}[t]{0.56\\textwidth}",
    "    \\raggedright",
    ...lines([`\\textbf{${e(model.fullName)}}`, e(model.status), e(model.city), model.phone && phone(model.phone), model.email && mail(model.email)]),
    "\\end{minipage}\\hfill",
    "\\begin{minipage}[t]{0.4\\textwidth}",
    "    \\raggedleft",
    `    ${e(model.dateLine)}`,
    "\\end{minipage}",
    "",
    gap(1),
    "",
    "\\hfill\\begin{minipage}[t]{0.5\\textwidth}",
    "    \\raggedleft",
    ...lines([model.company && `\\textbf{${e(model.company)}}`, ...(model.recipient ?? []).map(e)]),
    "\\end{minipage}",
    "",
    gap(0.9),
    "",
    `\\textbf{${e(labels.subject)}${labels.colon}} ${e(model.subject)}`,
    "",
    gap(0.4),
    "",
    e(model.greeting ?? "Madame, Monsieur,"),
    "",
    ...model.paragraphs.flatMap((paragraph) => [e(paragraph), ""]),
    ...(model.closing ? [e(model.closing), ""] : []),
    e(model.formula ?? ""),
    "",
    gap(0.6),
    "",
    `\\textbf{${e(model.fullName)}}`,
    fillMark,
    "\\end{document}",
    ""
  ].join("\n");
}
