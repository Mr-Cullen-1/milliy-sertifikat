// Superadmin hisoblari. Bazada ular oddiy 'admin' roli bilan saqlanadi; superadmin bo'lish emailga bog'liq
// (migratsiya kerak emas). Qo'shimcha: SUPERADMIN_EMAILS muhit o'zgaruvchisi (vergul bilan).
// Faqat serverda ishlatiladi (lib/auth/admin.ts); mijoz kodiga import qilmang.
export const SUPERADMIN_EMAILS: readonly string[] = ['mrcullen6256@gmail.com'];
