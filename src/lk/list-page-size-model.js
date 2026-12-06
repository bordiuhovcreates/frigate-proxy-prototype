export const PAGE_SIZES = [25, 50, 100];
export const normalizePageSize = (value) => PAGE_SIZES.includes(Number(value)) ? Number(value) : 25;
export const pageSizeKey = (list) => `frigate-list-size-v1:${list}`;
export function readPageSize(storage, list) {
  try { return normalizePageSize(storage.getItem(pageSizeKey(list))); } catch { return 25; }
}
export function savePageSize(storage, list, value) {
  const size = normalizePageSize(value);
  try { storage.setItem(pageSizeKey(list), String(size)); } catch { /* Выбор работает и без хранилища. */ }
  return size;
}
