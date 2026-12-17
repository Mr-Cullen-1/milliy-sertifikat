import { BLOCK_CODES, type BlockCode } from '@/config/topics';

/** Admin panel yorliqlari (faqat o'zbekcha). Bir joyda: sahifalar takrorlamasin. */

export const BLOCK_LABEL: Record<BlockCode, string> = {
  sonlar: 'Sonlar va amallar',
  algebra: 'Algebraik shakl almashtirish',
  tenglama: 'Tenglama va tengsizliklar',
  funksiyalar: 'Funksiyalar',
  analiz: 'Matematik analiz asoslari',
  geometriya: 'Geometriya',
  toplam: "To'plam, ehtimollik, modellashtirish",
};

/** blocks.id (1..7) -> kod; bo'lim tartibi BLOCK_CODES bilan bir xil. */
export const blockCode = (id: number): BlockCode | undefined => BLOCK_CODES[id - 1];
export const blockLabel = (id: number): string => {
  const c = blockCode(id);
  return c ? BLOCK_LABEL[c] : String(id);
};

export const TYPE_LABEL = { y1: 'Y-1 (yopiq)', y2: 'Y-2 (moslashtirish)', o: 'O (ochiq)' } as const;
export const SECTION_SHORT = { y1: 'Y-1', y2: 'Y-2', o: 'O' } as const;

export const LEVEL_ORDER = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'none'] as const;
export const levelLabel = (l: string | null | undefined): string => (!l ? '—' : l === 'none' ? '<46' : l);

export const PLATFORM_LABEL: Record<string, string> = { web: 'Veb', android: 'Android', unknown: "Noma'lum" };
export const platformLabel = (p: string | null | undefined): string => PLATFORM_LABEL[p ?? 'unknown'] ?? "Noma'lum";

export const REPORT_REASON: Record<string, string> = {
  wrong_key: "To'g'ri javob (kalit) xato",
  wrong_text: 'Savol matnida xato',
  wrong_translation: "Tarjimada xato",
  figure: 'Chizma xato yoki ko\'rinmayapti',
  other: 'Boshqa',
};
export const REPORT_REASONS = Object.keys(REPORT_REASON);

export const REPORT_STATUS: Record<string, { label: string; tone: 'gray' | 'green' | 'orange' | 'purple' | 'red' }> = {
  open: { label: 'Ochiq', tone: 'orange' },
  resolved: { label: 'Hal qilingan', tone: 'green' },
  rejected: { label: 'Rad etilgan', tone: 'gray' },
};

export const REPORT_CONTEXT: Record<string, string> = { attempt: 'Imtihon tahlili', practice: 'Mashq', mistakes: 'Xatolar daftari' };

export const PRACTICE_MODE: Record<string, string> = { practice: 'Oddiy', timed: 'Vaqt bilan', exam: 'Imtihon' };

export const SUBMIT_REASON: Record<string, string> = { user: "O'zi topshirdi", timeout: 'Vaqt tugadi' };

/** audit_log.action -> o'qiladigan yorliq. Noma'lum amal o'z nomi bilan ko'rsatiladi. */
export const AUDIT_ACTION: Record<string, string> = {
  'admin.login': 'Admin tizimga kirdi',
  'exam.publish': 'Variant nashr etildi',
  'exam.archive': 'Variant arxivlandi',
  'exam.unarchive': 'Variant qayta ochildi',
  'import.commit': 'JSON yuklandi',
  'question.status': "Savol holati o'zgartirildi",
  'report.resolve': 'Savol xabari hal qilindi',
  'report.reject': 'Savol xabari rad etildi',
  'participant.pro_on': 'Pro berildi',
  'participant.pro_off': 'Pro olib tashlandi',
  'participant.update': "Ishtirokchi ma'lumoti o'zgartirildi",
  'participant.delete': "Ishtirokchi o'chirildi",
  'participant.password_reset': 'Ishtirokchi parolini tiklashga ruxsat berildi',
  'participant.password_reject': "Parol tiklash so'rovi rad etildi",
  'participant.tester_create': 'Test akkaunt yaratildi',
  'participant.tester_link': 'Test akkaunt havolasi berildi',
  'attempt.force_finish': 'Urinish majburan yakunlandi',
  'staff.create': 'Xodim qo\'shildi',
  'staff.role': "Xodim roli o'zgartirildi",
  'staff.password': 'Xodim paroli almashtirildi',
  'staff.remove': 'Xodim olib tashlandi',
  'account.password': 'O\'z parolini almashtirdi',
  'export.attempts': 'Natijalar CSV yuklab olindi',
  'export.participants': 'Ishtirokchilar CSV yuklab olindi',
};
export const auditLabel = (a: string): string => AUDIT_ACTION[a] ?? a;

export const LANG_LABEL: Record<string, string> = { uz: "O'zbekcha", ru: 'Ruscha', kaa: 'Qoraqalpoqcha', en: 'Inglizcha' };
export const langLabel = (l: string | null | undefined): string => (l ? (LANG_LABEL[l] ?? l.toUpperCase()) : '—');

/** Audit amali -> ikonka va rang (maket 10). Prefiks bo'yicha. */
export const AUDIT_STYLE: Record<string, { icon: 'login' | 'check' | 'archive' | 'upload' | 'exam' | 'flag' | 'crown' | 'user' | 'staff' | 'download' | 'key' | 'audit'; tone: 'purple' | 'green' | 'orange' | 'blue' | 'gray' | 'red' }> = {
  'admin.login': { icon: 'login', tone: 'gray' },
  'exam.publish': { icon: 'check', tone: 'green' },
  'exam.archive': { icon: 'archive', tone: 'orange' },
  'exam.unarchive': { icon: 'check', tone: 'blue' },
  'import.commit': { icon: 'upload', tone: 'purple' },
  'question.status': { icon: 'exam', tone: 'blue' },
  'report.resolve': { icon: 'flag', tone: 'green' },
  'report.reject': { icon: 'flag', tone: 'gray' },
  'participant.pro_on': { icon: 'crown', tone: 'purple' },
  'participant.pro_off': { icon: 'crown', tone: 'gray' },
  'participant.delete': { icon: 'user', tone: 'red' },
  'participant.password_reset': { icon: 'key', tone: 'orange' },
  'participant.password_reject': { icon: 'key', tone: 'gray' },
  'attempt.force_finish': { icon: 'check', tone: 'orange' },
  'staff.create': { icon: 'staff', tone: 'purple' },
  'staff.role': { icon: 'staff', tone: 'blue' },
  'staff.password': { icon: 'key', tone: 'orange' },
  'staff.remove': { icon: 'staff', tone: 'red' },
  'account.password': { icon: 'key', tone: 'gray' },
  'export.attempts': { icon: 'download', tone: 'blue' },
  'export.participants': { icon: 'download', tone: 'blue' },
};
export const auditStyle = (a: string) => AUDIT_STYLE[a] ?? ({ icon: a.startsWith('participant.') ? 'user' : 'audit', tone: 'gray' } as const);
