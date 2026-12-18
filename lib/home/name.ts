/** Ism-familiya (bitta maydon) dan bosh sahifa uchun qisqa shakllar: "Madina Rahimova" -> "Madina", "Madina R.", "MR". */
const words = (full: string): string[] => full.trim().split(/\s+/).filter(Boolean);
const initial = (w: string): string => Array.from(w)[0]?.toLocaleUpperCase() ?? '';

export function firstName(full: string): string {
  return words(full)[0] ?? '';
}

export function shortName(full: string): string {
  const [first, ...rest] = words(full);
  if (!first) return '';
  const last = rest[rest.length - 1];
  return last ? `${first} ${initial(last)}.` : first;
}

export function initials(full: string): string {
  const [first, ...rest] = words(full);
  if (!first) return '?';
  const last = rest[rest.length - 1];
  return initial(first) + (last ? initial(last) : '');
}
