import { after } from 'next/server';
import { loadActiveAttempt } from '@/lib/exam/active-attempt.server';
import { sweepExpiredThrottled } from '@/lib/exam/sweep.server';
import { ReminderDialog } from './reminder-dialog';

/**
 * Ishtirokchi imtihon vaqtida ortga qaytib/chiqib ketgan bo'lsa, har qanday sahifada eslatadi
 * ("Davom etish" yoki "Yakunlash"). Shu yerning o'zida fon tozalash ham ishga tushadi: boshqalarning
 * muddati o'tib yopilmay qolgan urinishlari yakunlanadi (daqiqasiga bir martadan ko'p emas).
 */
export async function ActiveAttemptReminder() {
  after(sweepExpiredThrottled);
  const active = await loadActiveAttempt().catch(() => null);
  if (!active) return null;
  return <ReminderDialog {...active} />;
}
