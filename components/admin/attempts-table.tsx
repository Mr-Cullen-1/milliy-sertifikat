import Link from 'next/link';
import { levelLabel, SUBMIT_REASON } from '@/lib/admin/labels';
import { fmtDateTime, fmtMinutes, showPhone } from '@/lib/admin/format';
import type { AttemptRow } from '@/lib/admin/schemas';
import { AttemptStatusBadge, Avatar, Badge, linkClass, Num, Row, Table } from './ui';

const STUCK_AFTER_MS = 15 * 60 * 1000;

/** Muddati o'tgan, lekin yopilmagan urinish. */
export const isStuck = (a: Pick<AttemptRow, 'status' | 'deadline_at'>, now = Date.now()): boolean => a.status === 'in_progress' && Date.parse(a.deadline_at) < now - STUCK_AFTER_MS;

const spent = (a: AttemptRow): string => (a.submitted_at ? fmtMinutes(Math.round((Date.parse(a.submitted_at) - Date.parse(a.started_at)) / 60000)) : '—');

/**
 * Urinishlar jadvali: boshqaruv paneli (ixcham) va natijalar sahifasida (to'liq) bitta komponent.
 * Qator bosilsa urinish tafsiloti ochiladi; ismdan ishtirokchi profiliga o'tiladi.
 */
export function AttemptsTable({ rows, compact = false, empty, isAdmin = false }: { rows: AttemptRow[]; compact?: boolean; empty?: React.ReactNode; isAdmin?: boolean }) {
  const columns = compact
    ? ['Ishtirokchi', 'Variant', 'Holat', { label: 'Ball', right: true }, 'Daraja', 'Boshlangan']
    : ['Ishtirokchi', 'Telefon', 'Sinf', 'Variant', 'Holat', { label: 'Xom / maks', right: true }, { label: 'Ball', right: true }, 'Daraja', 'Sarflangan', { label: 'Tab', right: true }, 'Sabab', 'Boshlangan'];

  return (
    <Table columns={columns} empty={rows.length === 0 ? (empty ?? 'Urinish topilmadi') : undefined} caption="Urinishlar">
      {rows.map((a) => {
        const stuck = isStuck(a);
        return (
          <Row key={a.id} href={`/admin/attempts/${a.id}`} tone={stuck ? 'warn' : undefined}>
            <td>
              <span className="inline-flex items-center gap-2.5">
                <Avatar name={a.name || '?'} />
                <Link href={`/admin/participants/${a.user_id}`} className={linkClass}>
                  {a.name || '—'}
                </Link>
              </span>
              {a.is_tester && (
                <span className="ml-1.5">
                  <Badge>test</Badge>
                </span>
              )}
            </td>
            {!compact && <td className="whitespace-nowrap">{showPhone(a.phone, isAdmin)}</td>}
            {!compact && <td>{a.grade ?? '—'}</td>}
            <td>{a.exam_code ?? a.exam_title}</td>
            <td className="whitespace-nowrap">
              <AttemptStatusBadge status={a.status} />
              {stuck && (
                <span className="ml-1.5">
                  <Badge tone="red">qotib qolgan</Badge>
                </span>
              )}
            </td>
            {!compact && <Num>{a.raw_score === null ? '—' : `${a.raw_score} / ${a.max_raw}`}</Num>}
            <Num>{a.scaled_score ?? '—'}</Num>
            <td>{levelLabel(a.level)}</td>
            {!compact && <td className="whitespace-nowrap">{spent(a)}</td>}
            {!compact && <td className={`text-right tabular-nums ${a.tab_switches > 5 ? 'font-bold text-danger' : ''}`}>{a.tab_switches}</td>}
            {!compact && <td className="whitespace-nowrap text-muted">{a.submit_reason ? SUBMIT_REASON[a.submit_reason] : '—'}</td>}
            <td className="whitespace-nowrap">{fmtDateTime(a.started_at)}</td>
          </Row>
        );
      })}
    </Table>
  );
}
