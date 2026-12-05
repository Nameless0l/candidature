const NBSP = new RegExp(String.fromCodePoint(0xA0), "g");
const plain = (value) => String(value ?? "").replace(NBSP, " ");

export function cvToMarkdown(model) {
  const labels = model.labels ?? {};
  const colon = labels.colon ?? " :";
  const contact = [model.city, model.phone, model.email, ...model.links.map((link) => link.label)].filter(Boolean).join(" | ");
  const section = (title, body) => (body.length ? [`## ${title}`, "", ...body, ""] : []);
  const education = model.education.flatMap((item) => [
    `**${item.school}**${[item.degree, item.period].filter(Boolean).map((part) => `, ${part}`).join("")}`,
    ...(item.details ? [item.details] : []),
    ""
  ]);
  const skills = [
    ...model.skills.map((group) => `- **${group.category}${colon}** ${group.items.join(", ")}`),
    ...(model.languages.length ? [`- **${labels.languages ?? "Langues"}${colon}** ${model.languages.join(", ")}`] : [])
  ];
  const experiences = model.experiences.flatMap((item) => [
    `**${item.title}**${[item.context, item.period].filter(Boolean).map((part) => `, ${part}`).join("")}`,
    ...(item.tech ? [`*${item.tech}*`] : []),
    "",
    ...item.bullets.map((bullet) => `- ${bullet}`),
    ""
  ]);
  const extras = model.extras.map((item) => `- **${item.title}**${item.period ? ` (${item.period})` : ""}${item.details ? `${colon} ${item.details}` : ""}`);
  return plain([
    `# ${model.fullName}`,
    "",
    ...(model.headline ? [`**${model.headline}**`, ""] : []),
    ...(model.availability ? [`*${model.availability}*`, ""] : []),
    ...(model.rhythm ? [`*${model.rhythm}*`, ""] : []),
    ...(contact ? [contact, ""] : []),
    ...(model.hook ? [model.hook, ""] : []),
    ...section(labels.education ?? "Formation", education),
    ...section(labels.skills ?? "Compétences techniques", skills),
    ...section(labels.experience ?? "Expériences et projets", experiences),
    ...section(labels.extras ?? "Distinctions et engagements", extras)
  ].join("\n"));
}

export function letterToMarkdown(model) {
  const labels = model.labels ?? { subject: "Objet", colon: " :" };
  return plain([
    ...[`**${model.fullName}**`, model.status, model.city, model.phone, model.email].filter(Boolean).map((line) => `${line}  `),
    "",
    model.dateLine,
    "",
    ...[model.company && `**${model.company}**`, ...(model.recipient ?? [])].filter(Boolean).map((line) => `${line}  `),
    "",
    `**${labels.subject}${labels.colon}** ${model.subject}`,
    "",
    model.greeting,
    "",
    ...model.paragraphs.flatMap((paragraph) => [paragraph, ""]),
    ...(model.closing ? [model.closing, ""] : []),
    model.formula,
    "",
    `**${model.fullName}**`,
    ""
  ].join("\n"));
}
