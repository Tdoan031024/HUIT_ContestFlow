export function normalizeVietnameseSearch(text: string) {
  return text.toLocaleLowerCase('vi-VN').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').replace(/[‘’]/g, "'");
}
