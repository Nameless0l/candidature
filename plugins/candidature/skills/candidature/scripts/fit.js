export const MAX_FIT_ROUNDS = 20;

function copyLayout(layout) {
  return {
    ...layout,
    order: [...layout.order],
    bullets: Object.fromEntries(Object.entries(layout.bullets).map(([id, list]) => [id, [...list]]))
  };
}

export function layoutFrom(application, extrasCount) {
  return {
    order: [...application.selection],
    bullets: Object.fromEntries(application.selection.map((id) => [id, [...(application.cvDraft?.bullets?.[id] ?? [])]])),
    extrasLimit: application.extrasLimit ?? null,
    extrasCount
  };
}

export function applyLayout(application, layout) {
  return {
    ...application,
    selection: [...layout.order],
    cvDraft: { ...application.cvDraft, bullets: { ...application.cvDraft.bullets, ...layout.bullets } },
    extrasLimit: layout.extrasLimit
  };
}

export function nextTrim(layout) {
  const lowestFirst = [...layout.order].reverse();
  const count = (id) => layout.bullets[id]?.length ?? 0;
  const withoutLastBullet = (id, action) => {
    const next = copyLayout(layout);
    next.bullets[id].pop();
    return { layout: next, action };
  };
  const crowded = lowestFirst.find((id) => count(id) > 2);
  if (crowded) return withoutLastBullet(crowded, "bullet");
  if (layout.extrasLimit === null && layout.extrasCount > 2) return { layout: { ...copyLayout(layout), extrasLimit: 2 }, action: "extras" };
  if (layout.order.length > 3) {
    const next = copyLayout(layout);
    const dropped = next.order.pop();
    delete next.bullets[dropped];
    return { layout: next, action: "experience" };
  }
  const reducible = lowestFirst.find((id) => count(id) > 1);
  if (reducible) return withoutLastBullet(reducible, "bullet-min");
  return null;
}

export async function fitToOnePage({ layout, render }) {
  let current = layout;
  let result = await render(current);
  let rounds = 0;
  while (result.pageCount > 1 && rounds < MAX_FIT_ROUNDS) {
    const step = nextTrim(current);
    if (!step) break;
    current = step.layout;
    result = await render(current);
    rounds += 1;
  }
  return { layout: current, pageCount: result.pageCount, blob: result.blob, fits: result.pageCount <= 1 };
}
