/** پست‌هایی که نمی‌توان به‌عنوان بالادست انتخاب کرد (خود پست + همهٔ زیرمجموعه‌ها در چارت مدیریتی). */
export function collectDescendantPositionIds(
  relations: { parentPositionId: string; childPositionId: string }[],
  rootPositionId: string,
): Set<string> {
  const childrenByParent = new Map<string, string[]>();
  for (const rel of relations) {
    const bucket = childrenByParent.get(rel.parentPositionId) ?? [];
    bucket.push(rel.childPositionId);
    childrenByParent.set(rel.parentPositionId, bucket);
  }

  const descendants = new Set<string>();
  const stack = [...(childrenByParent.get(rootPositionId) ?? [])];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (descendants.has(id)) continue;
    descendants.add(id);
    stack.push(...(childrenByParent.get(id) ?? []));
  }
  return descendants;
}

export function excludedParentPositionIds(
  relations: { parentPositionId: string; childPositionId: string }[],
  editingPositionId: string | undefined,
): Set<string> {
  if (!editingPositionId) {
    return new Set();
  }
  const blocked = collectDescendantPositionIds(relations, editingPositionId);
  blocked.add(editingPositionId);
  return blocked;
}