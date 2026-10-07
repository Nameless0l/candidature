const PAGE_WIDTH = 595.28;
const SIDE_MARGIN = 28;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * SIDE_MARGIN;
const TWO_CENTIMETERS = 56.69;
const SEPARATOR = "   ·   ";

function section(title, color) {
  return [
    { text: title.toUpperCase(), bold: true, fontSize: 11.5, color, margin: [0, 9, 0, 2] },
    { canvas: [{ type: "line", x1: 0, y1: 0, x2: CONTENT_WIDTH, y2: 0, lineWidth: 0.7, lineColor: color }], margin: [0, 0, 0, 4] }
  ];
}

function row(left, right, leftStyle = {}, rightStyle = {}) {
  return {
    columns: [
      { text: left, ...leftStyle },
      { text: right, italics: true, alignment: "right", width: "auto", ...rightStyle }
    ]
  };
}

export function cvDocDefinition(model) {
  const color = model.color;
  const contact = [model.city, model.phone, model.email].filter(Boolean).join(SEPARATOR);
  const links = model.links.flatMap((link, index) => [...(index ? [SEPARATOR] : []), { text: link.label, link: link.url, color }]);
  const content = [
    { text: model.fullName, fontSize: 17, bold: true, alignment: "center" },
    model.headline && { text: model.headline, fontSize: 12, bold: true, alignment: "center", margin: [0, 3, 0, 0] },
    model.availability && { text: model.availability, italics: true, alignment: "center", margin: [0, 2, 0, 4] },
    contact && { text: contact, alignment: "center", fontSize: 9 },
    links.length > 0 && { text: links, alignment: "center", fontSize: 9, margin: [0, 2, 0, 0] },
    model.hook && { text: model.hook, alignment: "justify", margin: [0, 8, 0, 0] }
  ].filter(Boolean);
  if (model.education.length) {
    content.push(...section("Formation", color));
    model.education.forEach((item) => {
      content.push(row(item.school, item.period, { bold: true }));
      const details = [item.degree, item.details].filter(Boolean).join(". ");
      if (details) content.push({ text: details, margin: [0, 0, 0, 3] });
    });
  }
  const skillLines = [
    ...model.skills.map((group) => ({ text: [{ text: `${group.category} : `, bold: true }, group.items.join(", ")] })),
    ...(model.languages.length ? [{ text: [{ text: "Langues : ", bold: true }, model.languages.join(", ")] }] : [])
  ];
  if (skillLines.length) content.push(...section("Compétences techniques", color), { ul: skillLines });
  if (model.experiences.length) {
    content.push(...section("Expériences et projets", color));
    model.experiences.forEach((item) => {
      content.push({
        margin: [0, 0, 0, 5],
        stack: [
          row(item.title, item.period, { bold: true }),
          row(item.context, item.tech, { italics: true, color: "#444444" }, { color: "#444444" }),
          ...(item.bullets.length ? [{ ul: item.bullets, margin: [6, 2, 0, 0] }] : [])
        ]
      });
    });
  }
  if (model.extras.length) {
    content.push(...section("Distinctions et engagements", color), {
      ul: model.extras.map((item) => ({
        text: [{ text: item.title, bold: true }, item.period ? ` (${item.period})` : "", item.details ? ` : ${item.details}` : ""]
      }))
    });
  }
  return {
    pageSize: "A4",
    pageMargins: [SIDE_MARGIN, 20, SIDE_MARGIN, 20],
    info: { title: `CV ${model.fullName}` },
    defaultStyle: { font: "Roboto", fontSize: 9.5, lineHeight: 1.15, color: "#1A1A1A" },
    content
  };
}

export function letterDocDefinition(model) {
  const sender = [
    { text: model.fullName, bold: true },
    ...[model.status, model.city, model.phone, model.email].filter(Boolean).map((line) => ({ text: line }))
  ];
  return {
    pageSize: "A4",
    pageMargins: [TWO_CENTIMETERS, TWO_CENTIMETERS, TWO_CENTIMETERS, TWO_CENTIMETERS],
    info: { title: `Lettre ${model.fullName}` },
    defaultStyle: { font: "Roboto", fontSize: 10.5, lineHeight: 1.3, color: "#1A1A1A" },
    content: [
      { columns: [{ width: "*", stack: sender }, { width: "auto", text: model.dateLine, alignment: "right" }] },
      { text: [...(model.company ? [{ text: model.company, bold: true }, "\n"] : []), "Service Recrutement"], alignment: "right", margin: [0, 34, 0, 28] },
      { text: [{ text: "Objet : ", bold: true }, model.subject], margin: [0, 0, 0, 22] },
      { text: "Madame, Monsieur,", margin: [0, 0, 0, 12] },
      ...model.paragraphs.map((paragraph) => ({ text: paragraph, alignment: "justify", margin: [0, 0, 0, 10] })),
      { text: "Je reste à votre disposition pour un entretien afin d'échanger sur ma candidature.", margin: [0, 2, 0, 10] },
      { text: "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.", margin: [0, 0, 0, 30] },
      { text: model.fullName, bold: true }
    ]
  };
}

export function renderPdf(definition, pdfMake = globalThis.pdfMake) {
  return new Promise((resolve, reject) => {
    if (!pdfMake?.createPdf) {
      reject(new Error("pdfmake is not loaded"));
      return;
    }
    let pageCount = 0;
    const counted = {
      ...definition,
      footer: (currentPage, count) => {
        pageCount = count;
        return null;
      }
    };
    try {
      pdfMake.createPdf(counted).getBlob((blob) => resolve({ blob, pageCount }));
    } catch (error) {
      reject(error);
    }
  });
}
