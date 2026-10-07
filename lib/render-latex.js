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

export function escapeLatex(value) {
  return String(value ?? "")
    .replace(/[\\&%$#_{}~^]/g, (character) => ESCAPES[character])
    .replace(/-(?=-)/g, "-{}");
}

export function escapeUrl(url) {
  return String(url ?? "").replace(/([%#])/g, "\\$1");
}

const hexColor = (color) => color.replace("#", "").toUpperCase();
const icon = (name, reduced) => (reduced ? "" : `\\${name}\\ `);

function bulletList(items, margin) {
  return items.length ? [`\\begin{itemize}[leftmargin=${margin}, nosep, label=\\tiny$\\bullet$]`, ...items, "\\end{itemize}"] : [];
}

function section(title, body) {
  return body.length ? [`\\section{${title}}`, ...body, ""] : [];
}

export function cvToLatex(model, { reduced = false } = {}) {
  const e = escapeLatex;
  const contact = [
    model.city && `${icon("faMapMarker", reduced)}${e(model.city)}`,
    model.phone && `${icon("faPhone", reduced)}${e(model.phone)}`,
    model.email && `${icon("faEnvelope", reduced)}\\href{mailto:${escapeUrl(model.email)}}{${e(model.email)}}`
  ].filter(Boolean).join(" \\quad\n    ");
  const links = model.links.map((link) => `\\href{${escapeUrl(link.url)}}{${e(link.label)}}`).join(" \\quad\n    ");
  const header = [
    "\\begin{center}",
    `    {\\Large \\textbf{${e(model.fullName)}}} \\\\ \\vspace{4pt}`,
    model.headline && `    \\textbf{\\large ${e(model.headline)}} \\\\`,
    model.availability && `    \\textit{\\small ${e(model.availability)}} \\\\ \\vspace{4pt}`,
    "    \\small",
    contact && `    ${contact}${links ? " \\\\ \\vspace{2pt}" : ""}`,
    links && `    ${links}`,
    "\\end{center}"
  ].filter(Boolean);
  const education = bulletList(model.education.map((item) => [
    `    \\item \\textbf{${e(item.school)}} \\hfill \\textit{${e(item.period)}} \\\\`,
    `    \\small{${e([item.degree, item.details].filter(Boolean).join(". "))}}`
  ].join("\n")), "*");
  const skills = bulletList([
    ...model.skills.map((group) => `    \\item \\small{\\textbf{${e(group.category)} :} ${e(group.items.join(", "))}}`),
    ...(model.languages.length ? [`    \\item \\small{\\textbf{Langues :} ${e(model.languages.join(", "))}}`] : [])
  ], "*");
  const experiences = model.experiences.length ? [
    "\\begin{itemize}[leftmargin=*, label={-}]",
    ...model.experiences.map((item) => [
      `\\item \\textbf{${e(item.title)}} \\hfill \\textit{${e(item.period)}} \\\\`,
      `\\textit{${e(item.context)}} \\hfill \\textit{${e(item.tech)}}`,
      "\\vspace{-2pt}",
      ...bulletList(item.bullets.map((bullet) => `    \\item \\small{${e(bullet)}}`), "0.4cm"),
      "\\vspace{3pt}"
    ].join("\n")),
    "\\end{itemize}"
  ] : [];
  const extras = bulletList(model.extras.map((item) => {
    const period = item.period ? ` (${e(item.period)})` : "";
    const details = item.details ? ` : ${e(item.details)}` : "";
    return `    \\item \\small{\\textbf{${e(item.title)}}${period}${details}}`;
  }), "*");
  return [
    "\\documentclass[a4paper,11pt]{article}",
    "\\usepackage[utf8]{inputenc}",
    "\\usepackage[T1]{fontenc}",
    "\\usepackage[french]{babel}",
    "\\usepackage[left=1cm,right=1cm,top=.5cm,bottom=0cm]{geometry}",
    "\\usepackage{enumitem}",
    "\\usepackage{hyperref}",
    "\\usepackage{xcolor}",
    "\\usepackage{titlesec}",
    ...(reduced ? [] : ["\\usepackage{fontawesome5}", "\\usepackage{lmodern}"]),
    "",
    `\\definecolor{primary}{HTML}{${hexColor(model.color)}}`,
    "\\hypersetup{colorlinks=true, linkcolor=primary, urlcolor=primary}",
    "\\titleformat{\\section}{\\large\\bfseries\\color{primary}\\uppercase}{}{0em}{}[\\titlerule]",
    "\\titlespacing{\\section}{0pt}{8pt}{5pt}",
    "",
    "\\begin{document}",
    "",
    ...header,
    "",
    "\\vspace{-6pt}",
    "",
    ...(model.hook ? [`\\noindent\\small{${e(model.hook)}}`, ""] : []),
    ...section("Formation", education),
    ...section("Compétences Techniques", skills),
    ...section("Expériences et Projets", experiences),
    ...section("Distinctions et Engagements", extras),
    "\\end{document}",
    ""
  ].join("\n");
}

export function letterToLatex(model, { reduced = false } = {}) {
  const e = escapeLatex;
  return [
    "\\documentclass[a4paper,11pt]{article}",
    "\\usepackage[utf8]{inputenc}",
    "\\usepackage[T1]{fontenc}",
    "\\usepackage[french]{babel}",
    "\\usepackage[left=2cm,right=2cm,top=2cm,bottom=2cm]{geometry}",
    "\\usepackage{xcolor}",
    "\\usepackage{hyperref}",
    ...(reduced ? [] : ["\\usepackage{fontawesome5}"]),
    "\\usepackage{parskip}",
    "",
    `\\definecolor{primary}{HTML}{${hexColor(model.color)}}`,
    "\\hypersetup{colorlinks=true, urlcolor=primary}",
    "",
    "\\begin{document}",
    "",
    "\\noindent",
    "\\begin{minipage}[t]{0.5\\textwidth}",
    `    \\textbf{${e(model.fullName)}}\\\\`,
    ...(model.status ? [`    ${e(model.status)}\\\\[3pt]`] : []),
    ...(model.city ? [`    ${icon("faMapMarker", reduced)}${e(model.city)}\\\\`] : []),
    ...(model.phone ? [`    ${icon("faPhone", reduced)}${e(model.phone)}\\\\`] : []),
    ...(model.email ? [`    ${icon("faEnvelope", reduced)}\\href{mailto:${escapeUrl(model.email)}}{${e(model.email)}}`] : []),
    "\\end{minipage}",
    "\\hfill",
    "\\begin{minipage}[t]{0.4\\textwidth}",
    "    \\raggedleft",
    `    ${e(model.dateLine)}`,
    "\\end{minipage}",
    "",
    "\\vspace{1.2cm}",
    "",
    "\\hfill",
    "\\begin{minipage}[t]{0.5\\textwidth}",
    "    \\raggedleft",
    ...(model.company ? [`    \\textbf{${e(model.company)}}\\\\`] : []),
    "    Service Recrutement",
    "\\end{minipage}",
    "",
    "\\vspace{1cm}",
    "",
    `\\noindent\\textbf{Objet :} ${e(model.subject)}`,
    "",
    "\\vspace{0.8cm}",
    "",
    "Madame, Monsieur,",
    "",
    ...model.paragraphs.flatMap((paragraph) => [e(paragraph), ""]),
    "Je reste à votre disposition pour un entretien afin d'échanger sur ma candidature.",
    "",
    "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
    "",
    "\\vspace{0.8cm}",
    "",
    `\\textbf{${e(model.fullName)}}`,
    "",
    "\\end{document}",
    ""
  ].join("\n");
}
