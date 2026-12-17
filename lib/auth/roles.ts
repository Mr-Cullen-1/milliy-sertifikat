// Admin paneli rollari. Bazada faqat 'admin' va 'editor' saqlanadi; panel uch rol bilan ishlaydi:
//   superadmin = bazada 'admin' + email superadmin ro'yxatida (config/staff.ts)
//   admin      = bazada 'admin' (oddiy administrator)
//   metodist   = bazada 'editor' (savollar bilan ishlaydi)
// Bu fayl mijoz va serverda umumiy: faqat sof funksiyalar.

export type DbRole = 'admin' | 'editor';
export type StaffRole = 'superadmin' | 'admin' | 'metodist';

export const ROLE_LABEL: Record<StaffRole, string> = { superadmin: 'Superadmin', admin: 'Administrator', metodist: 'Metodist' };

/** Rolning qisqacha tavsifi (xodim yaratish va rol tanlashda ko'rsatiladi). */
export const ROLE_NOTE: Record<StaffRole, string> = {
  superadmin: "Superadmin: hamma narsa, shu jumladan xodimlar (qo'shish, rol, parol, kirish huquqi) va test akkauntlar.",
  admin: "Administrator: variant nashr/arxiv, savollar, ishtirokchilar (Pro, tahrir, o'chirish), natijalar, CSV va audit. Xodimlar va test akkauntlarni boshqara olmaydi.",
  metodist: "Metodist: savollar bilan hamma amal (import, holat, arxivlash/tiklash) va xabarlarni yopish; statistika va natijalarni ko'radi. Variant nashr qila olmaydi.",
};

export const dbRoleOf = (role: StaffRole): DbRole => (role === 'metodist' ? 'editor' : 'admin');

/** Bazadagi rol va email bo'yicha panel roli. superEmails kichik harfda bo'lishi shart. */
export function resolveRole(db: DbRole, email: string | null | undefined, superEmails: readonly string[]): StaffRole {
  if (db === 'editor') return 'metodist';
  return email && superEmails.includes(email.trim().toLowerCase()) ? 'superadmin' : 'admin';
}

export const isSuper = (role: StaffRole): boolean => role === 'superadmin';
/** Administrator darajasi: admin yoki superadmin (nashr, ishtirokchilar, CSV, audit). */
export const isAdminLevel = (role: StaffRole): boolean => role === 'superadmin' || role === 'admin';
