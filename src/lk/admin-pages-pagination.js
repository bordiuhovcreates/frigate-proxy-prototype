export function pageRange(total, requested, size, phone = false) {
  const all = Math.max(1, Math.ceil(total / size));
  const page = Math.max(1, Math.min(requested, all));
  return { page, all, from: phone ? 0 : (page - 1) * size, to: Math.min(total, page * size) };
}

export function pageSlots(page, all) {
  if (all <= 7) return Array.from({ length: all }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, all];
  if (page >= all - 3) return [1, 0, all - 4, all - 3, all - 2, all - 1, all];
  return [1, 0, page - 1, page, page + 1, 0, all];
}
