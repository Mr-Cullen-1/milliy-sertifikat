import { richParts } from '@/lib/home/text';

/** bold() bilan belgilangan bo'laklarni <strong> ga o'raydi (hero matni, "A darajagacha 1,8 ball qoldi"). */
/** nowrapUnder: bundan qisqa qalin bo'lak ("4 ta savol") qatorda bo'linmaydi; uzun nom odatdagidek o'raladi. */
export function Rich({ text, boldClassName = '', nowrapUnder = 0 }: { text: string; boldClassName?: string; nowrapUnder?: number }) {
  return (
    <>
      {richParts(text).map((p, i) =>
        p.bold ? (
          <strong key={i} className={`${boldClassName} ${p.text.length < nowrapUnder ? 'whitespace-nowrap' : ''}`}>
            {p.text}
          </strong>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}
