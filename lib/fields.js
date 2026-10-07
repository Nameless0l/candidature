const TEXT_FIELDS = new Set(["hook", "headline", "subject"]);

export function getField(draft, path) {
  const [head, key, index] = path.split(".");
  if (head === "bullets") {
    const list = draft.bullets?.[key] ?? [];
    return index === undefined ? list : list[Number(index)] ?? "";
  }
  if (head === "paragraphs") return draft.paragraphs?.[Number(key)] ?? "";
  return TEXT_FIELDS.has(head) ? draft[head] ?? "" : "";
}

export function setField(draft, path, value) {
  const next = structuredClone(draft);
  const [head, key, index] = path.split(".");
  if (head === "bullets") {
    next.bullets = { ...(next.bullets ?? {}) };
    if (index === undefined) {
      if (Array.isArray(value)) next.bullets[key] = value.map((item) => String(item).trim()).filter(Boolean);
    } else if (typeof value === "string") {
      const list = [...(next.bullets[key] ?? [])];
      list[Number(index)] = value;
      next.bullets[key] = list;
    }
    return next;
  }
  if (head === "paragraphs") {
    if (typeof value === "string") {
      const list = [...(next.paragraphs ?? [])];
      list[Number(key)] = value;
      next.paragraphs = list;
    }
    return next;
  }
  if (TEXT_FIELDS.has(head) && typeof value === "string") next[head] = value;
  return next;
}
