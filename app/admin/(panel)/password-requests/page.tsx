import Link from 'next/link';
import { Suspense } from 'react';
import { ConfirmAction } from '@/components/admin/confirm';
import { Avatar, Badge, EmptyState, ListCard, Notice, PageHeader, Row, Table, Tabs } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { fmtDateTime, strParam } from '@/lib/admin/format';
import { requireAdmin } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { approvePasswordRequestAction, rejectPasswordRequestAction } from '../../actions';

const TABS = [
  { key: 'open', label: 'Ochiq' },
  { key: 'done', label: 'Tasdiqlangan' },
  { key: 'rejected', label: 'Rad etilgan' },
] as const;
type Tab = (typeof TABS)[number]['key'];

const STATUS_BADGE: Record<string, { label: string; tone: 'orange' | 'green' | 'gray' }> = {
  open: { label: 'Ochiq', tone: 'orange' },
  done: { label: 'Tasdiqlangan', tone: 'green' },
  rejected: { label: 'Rad etilgan', tone: 'gray' },
};

async function PasswordRequestsContent({ searchParams }: PageProps<'/admin/password-requests'>) {
  const [sp] = await Promise.all([searchParams, requireAdmin({ adminOnly: true })]);
  const raw = strParam(sp.status);
  const status: Tab = TABS.some((t) => t.key === raw) ? (raw as Tab) : 'open';

  // Jadvalga faqat server kiradi (RLS yopiq): yuqorida administrator tekshirildi.
  const db = createAdminClient();
  const [{ data, error }, counts] = await Promise.all([
    db.from('password_requests').select('id, user_id, phone, full_name, status, created_at, handled_at, handled_by').eq('status', status).order('created_at', { ascending: false }).limit(100),
    Promise.all(TABS.map((t) => db.from('password_requests').select('id', { count: 'exact', head: true }).eq('status', t.key))),
  ]);
  const rows = data ?? [];
  const missing = !!error && /password_requests/.test(error.message);

  const handlerIds = [...new Set(rows.map((r) => r.handled_by).filter((x): x is string => !!x))];
  const { data: handlers } = handlerIds.length ? await db.from('profiles').select('id, name').in('id', handlerIds) : { data: [] };
  const handlerName = new Map((handlers ?? []).map((h) => [h.id, h.name || 'Xodim']));

  return (
    <>
      <PageHeader title="Parol so'rovlari" description="Parolini unutgan ishtirokchilar shu yerga yozadi. Administrator va superadmin hal qiladi.">
        <Badge tone="purple">Administrator darajasi</Badge>
      </PageHeader>

      {missing ? (
        <Notice tone="warn" title="Migratsiya qo'llanmagan">
          <code>supabase/migrations/20261217110000_password_requests.sql</code> hali bazaga qo&apos;llanmagan: so&apos;rovlar yozilmaydi.
        </Notice>
      ) : (
        <Notice tone="info" title="Tasdiqlashdan oldin">
          Ishtirokchining o&apos;zi ekanini telefon orqali tekshiring. Tasdiqlansa eski parol bekor bo&apos;ladi va ishtirokchi kirish oynasidagi «Parol o&apos;rnatish» orqali (telefon + ism) yangi parol qo&apos;yadi.
        </Notice>
      )}

      <ListCard>
        <Tabs items={TABS.map((t, i) => ({ label: t.label, href: `/admin/password-requests?status=${t.key}`, active: t.key === status, count: counts[i]?.count ?? 0 }))} />
        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState title={status === 'open' ? "Ochiq so'rov yo'q" : "So'rov yo'q"} hint="Yangi so'rovlar shu yerda va yon paneldagi nishonda ko'rinadi." />
          </div>
        ) : (
          <Table bare caption="Parol tiklash so'rovlari" columns={['Ishtirokchi', 'Telefon', 'Hisob', "So'rov vaqti", { label: '', className: 'w-[1%]' }]}>
            {rows.map((r) => (
              <Row key={r.id}>
                <td>
                  <span className="flex items-center gap-3">
                    <Avatar name={r.full_name} />
                    {r.user_id ? (
                      <Link href={`/admin/participants/${r.user_id}`} className="font-bold text-accent hover:underline">
                        {r.full_name}
                      </Link>
                    ) : (
                      <b>{r.full_name}</b>
                    )}
                  </span>
                </td>
                <td className="whitespace-nowrap tabular-nums">
                  <a href={`tel:${r.phone}`} className="hover:underline">
                    {r.phone}
                  </a>
                </td>
                <td>{r.user_id ? <Badge tone="green">Topildi</Badge> : <Badge tone="red">Topilmadi</Badge>}</td>
                <td className="whitespace-nowrap text-ink-soft">
                  {fmtDateTime(r.created_at)}
                  {status !== 'open' && r.handled_at && (
                    <span className="block text-[12.5px] text-muted">
                      {STATUS_BADGE[r.status]?.label}: {fmtDateTime(r.handled_at)}
                      {r.handled_by ? ` · ${handlerName.get(r.handled_by) ?? 'Xodim'}` : ''}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap">
                  {r.status === 'open' && (
                    <span className="flex justify-end gap-2">
                      {r.user_id && (
                        <ConfirmAction
                          action={approvePasswordRequestAction}
                          fields={{ requestId: r.id }}
                          label="Tasdiqlash"
                          variant="primary"
                          title="Parolni tiklashga ruxsat berasizmi?"
                          description={`${r.full_name} (${r.phone}). Eski parol bekor bo'ladi; ishtirokchi «Parol o'rnatish» orqali yangi parol qo'yadi. Avval telefon orqali o'zi ekanini tekshiring.`}
                          confirmLabel="Ruxsat berish"
                        />
                      )}
                      <ConfirmAction
                        action={rejectPasswordRequestAction}
                        fields={{ requestId: r.id }}
                        label="Rad etish"
                        title="So'rovni rad etasizmi?"
                        description={r.user_id ? 'Parol o‘zgarmaydi.' : 'Bu telefon va ism bilan hisob topilmadi (xato yozilgan bo‘lishi mumkin).'}
                        confirmLabel="Rad etish"
                        danger
                      />
                    </span>
                  )}
                </td>
              </Row>
            ))}
          </Table>
        )}
      </ListCard>
    </>
  );
}

// Kontent URL ma'lumotiga (searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function PasswordRequestsPage(props: Parameters<typeof PasswordRequestsContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <PasswordRequestsContent {...props} />
    </Suspense>
  );
}
