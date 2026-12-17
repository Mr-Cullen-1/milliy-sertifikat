import Link from 'next/link';
import { FilterForm } from '@/components/admin/filter-form';
import { ICONS } from '@/components/admin/icons';
import { Badge, EmptyState, EXAM_STATUS, fmtDate, InfoBar, LetterTile, LinkBtn, ListCard, Num, PageHeader, Pager, Row, SearchBox, Table, Tabs } from '@/components/admin/ui';
import { pageParam, strParam } from '@/lib/admin/format';
import { loadReadiness } from '@/lib/admin/readiness';
import { overviewSchema, PAGE_SIZE } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { isAdminLevel } from '@/lib/auth/roles';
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
  const q = strParam(sp.q)?.toLowerCase();
  const page = pageParam(sp.page);
  const matched = all.filter((e) => (!status || e.status === status) && (!q || `${e.code ?? ''} ${e.title}`.toLowerCase().includes(q)));
  const rows = matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const count = (s: Status) => all.filter((e) => e.status === s).length;
  const isAdmin = isAdminLevel(admin.role);
  const readiness = isAdmin ? await loadReadiness(supabase, rows.filter((e) => e.status === 'draft').map((e) => e.id)) : {};
  const params = { status, q };
  const tab = (s?: Status) => `/admin/exams${s ? `?status=${s}` : ''}`;

  return (
    <>
      <PageHeader title="Imtihonlar" description="Variantlar holati, urinishlar va natijalar.">
        <LinkBtn href="/admin/import" variant="primary">
          <ICONS.plus width={18} height={18} /> Yangi variant yuklash
        </LinkBtn>
      </PageHeader>

      <ListCard>
        <Tabs
          items={[
            { label: 'Barcha variantlar', href: tab(), active: !status, count: all.length },
            { label: 'Ochiq', href: tab('published'), active: status === 'published', count: count('published') },
            { label: 'Qoralama', href: tab('draft'), active: status === 'draft', count: count('draft') },
            { label: 'Arxiv', href: tab('archived'), active: status === 'archived', count: count('archived') },
          ]}
        />
        <FilterForm basePath="/admin/exams" keep={{ status }} clearHref={tab(status)} hasActive={!!q}>
          <SearchBox value={q} placeholder="Variant nomi yoki kodi" />
        </FilterForm>

        {matched.length === 0 ? (
          <div className="p-6">
            {all.length === 0 ? (
              <EmptyState title="Hali variant yo'q" hint="Savollarni JSON orqali yuklang: variant qoralama sifatida yaratiladi, keyin shu yerdan nashr qilinadi." action={<LinkBtn href="/admin/import">JSON import</LinkBtn>} />
            ) : (
              <EmptyState title="Filtrga mos variant topilmadi" hint="Qidiruv so'zini o'zgartiring yoki filtrni tozalang." action={<LinkBtn href={tab(status)}>Filtrni tozalash</LinkBtn>} />
            )}
          </div>
        ) : (
          <Table
            bare
            caption="Variantlar"
            columns={['Variant', 'Holat', { label: 'Savollar', right: true }, { label: 'Urinishlar', right: true }, { label: 'Topshirilgan', right: true }, { label: "O'rtacha / 75", right: true }, 'Nashr sanasi', { label: 'Amal', right: true }]}
          >
            {rows.map((e) => (
              <Row key={e.id} href={`/admin/exams/${e.id}`}>
                <td>
                  <span className="flex items-center gap-3">
                    <LetterTile code={e.code} />
                    <span className="flex flex-col leading-5">
                      <b className="text-[15px] font-bold">{e.code ? `Variant ${e.code}` : e.title}</b>
                      {e.code && e.title !== `Variant ${e.code}` && <span className="text-[12.5px] font-medium text-muted">{e.title}</span>}
                    </span>
                  </span>
                </td>
                <td>
                  <Badge dot tone={EXAM_STATUS[e.status]!.tone}>
                    {EXAM_STATUS[e.status]!.label}
                  </Badge>
                </td>
                <Num>
                  <span className={e.items === 45 ? '' : 'font-bold text-danger'}>{e.items}</span> / 45
                </Num>
                <Num>{e.attempts}</Num>
                <Num>{e.submitted}</Num>
                <Num>{e.avg_scaled !== null ? String(e.avg_scaled).replace('.', ',') : '—'}</Num>
                <td className="whitespace-nowrap text-ink-soft">{e.published_at ? fmtDate(e.published_at) : '—'}</td>
                <td className="text-right">
                  <span className="inline-flex items-center justify-end gap-2">
                    {e.status === 'published' && (
                      <Link href={`/admin/exams/${e.id}`} className="inline-flex items-center gap-1 text-[14px] font-bold text-accent hover:underline">
                        Tahlil <ICONS.external width={14} height={14} />
                      </Link>
                    )}
                    {isAdmin && <ExamActions examId={e.id} code={e.code} status={e.status} readiness={readiness[e.id]} />}
                    <Link href={`/admin/exams/${e.id}/preview`} aria-label="Variant ko'rigi" title="Variant ko'rigi" className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-ink">
                      <ICONS.eye width={18} height={18} />
                    </Link>
                  </span>
                </td>
              </Row>
            ))}
          </Table>
        )}
        <Pager basePath="/admin/exams" params={params} page={page} total={matched.length} pageSize={PAGE_SIZE} noun="variant" />
      </ListCard>

      <InfoBar tone="info" icon="lock">
        {isAdmin ? (
          <>Nashrdan keyin savollarni o&apos;zgartirib bo&apos;lmaydi. Tuzatish uchun variantni arxivlang va yangi kod bilan yuklang.</>
        ) : (
          <>Variantni nashr qilish va arxivlash faqat administrator uchun. Nashrdan keyin savollar o&apos;zgarmaydi.</>
        )}
      </InfoBar>
    </>
  );
}
