import { Badge, EmptyState, EXAM_STATUS, fmtDateTime, LinkBtn, Num, Notice, PageHeader, Row, Table, Tabs } from '@/components/admin/ui';
import { strParam } from '@/lib/admin/format';
import { overviewSchema } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { createClient } from '@/lib/supabase/server';
import { ExamActions } from './exam-actions';

type Status = 'draft' | 'published' | 'archived';

export default async function AdminExamsPage({ searchParams }: PageProps<'/admin/exams'>) {
  const [admin, sp] = await Promise.all([requireAdmin(), searchParams]);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('admin_overview');
  if (error) throw new Error(`admin_overview: ${error.message}`);
  const all = overviewSchema.parse(data).exams;

  const status = (['draft', 'published', 'archived'] as const).find((s) => s === strParam(sp.status)) as Status | undefined;
  const exams = status ? all.filter((e) => e.status === status) : all;
  const count = (s: Status) => all.filter((e) => e.status === s).length;
  const isAdmin = admin.role === 'admin';

  return (
    <>
      <PageHeader
        title="Imtihonlar (variantlar)"
        description="Faqat «Ochiq» variantlarni talabalar ko'radi. Nashrdan keyin savollar o'zgarmas; muammo bo'lsa variantni yoping (arxiv) va to'g'rilangan yangisini yuklang."
      >
        <LinkBtn href="/admin/import" variant="primary">
          Yangi variant yuklash
        </LinkBtn>
      </PageHeader>

      {!isAdmin && <Notice tone="warn">Variantni ochish va yopish faqat admin roli uchun; muharrir ko&apos;ra oladi va yuklaydi.</Notice>}

      <Tabs
        items={[
          { label: 'Hammasi', href: '/admin/exams', active: !status, count: all.length },
          { label: 'Ochiq', href: '/admin/exams?status=published', active: status === 'published', count: count('published') },
          { label: 'Qoralama', href: '/admin/exams?status=draft', active: status === 'draft', count: count('draft') },
          { label: 'Arxiv', href: '/admin/exams?status=archived', active: status === 'archived', count: count('archived') },
        ]}
      />

      {exams.length === 0 ? (
        <EmptyState title="Variant topilmadi" hint="Savollarni JSON orqali yuklang: mock qoralama sifatida yaratiladi, keyin shu yerdan ochiladi." action={<LinkBtn href="/admin/import">Yuklash sahifasi</LinkBtn>} />
      ) : (
        <Table
          columns={[
            'Variant',
            'Nomi',
            'Holat',
            { label: 'Topshiriq', right: true },
            { label: 'Urinish', right: true },
            { label: 'Topshirilgan', right: true },
            { label: "O'rtacha", right: true },
            'Nashr vaqti',
            ...(isAdmin ? ['Amal'] : []),
          ]}
          caption="Variantlar"
        >
          {exams.map((e) => (
            <Row key={e.id} href={`/admin/exams/${e.id}`}>
              <td className="font-extrabold">{e.code ?? '—'}</td>
              <td>{e.title}</td>
              <td>
                <Badge tone={EXAM_STATUS[e.status]!.tone}>{EXAM_STATUS[e.status]!.label}</Badge>
                {e.status === 'draft' && e.items !== 45 && (
                  <span className="ml-1.5">
                    <Badge tone="red">{e.items}/45</Badge>
                  </span>
                )}
              </td>
              <Num>{e.items}</Num>
              <Num>{e.attempts}</Num>
              <Num>{e.submitted}</Num>
              <Num>{e.avg_scaled ?? '—'}</Num>
              <td className="whitespace-nowrap">{fmtDateTime(e.published_at)}</td>
              {isAdmin && (
                <td>
                  <ExamActions examId={e.id} status={e.status} />
                </td>
              )}
            </Row>
          ))}
        </Table>
      )}
    </>
  );
}
