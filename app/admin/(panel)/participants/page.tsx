import Link from 'next/link';
import { Suspense } from 'react';
import { CreateTesterForm, ParticipantActions } from '@/components/admin/participant-actions';
import { Badge, Card, FilterBar, InputField, linkClass, LinkBtn, Num, PageHeader, Pager, Row, SelectField, Table } from '@/components/admin/ui';
import { BlockSkeleton } from '@/components/page-skeleton';
import { GRADES } from '@/config/participant';
import { fmtDateTime, pageParam, showPhone, strParam } from '@/lib/admin/format';
import { platformLabel, PLATFORM_LABEL } from '@/lib/admin/labels';
import { PAGE_SIZE, participantsPageSchema } from '@/lib/admin/schemas';
import { requireAdmin } from '@/lib/auth/admin';
import { LANGS } from '@/lib/i18n/config';
import { createClient } from '@/lib/supabase/server';

const SORTS = ['new', 'attempts', 'best', 'last', 'name'] as const;
const oneOf = <T extends string>(list: readonly T[], v: string | undefined): T | undefined => list.find((x) => x === v);

async function AdminParticipantsPageContent({ searchParams }: PageProps<'/admin/participants'>) {
  const [sp, admin] = await Promise.all([searchParams, requireAdmin()]);
  const isAdmin = admin.role === 'admin';
  const page = pageParam(sp.page);
  const q = strParam(sp.q)?.slice(0, 60);
  const grade = GRADES.find((g) => g.value === strParam(sp.grade))?.value;
  const lang = oneOf(LANGS, strParam(sp.lang));
  const pro = strParam(sp.pro) === '1' ? true : strParam(sp.pro) === '0' ? false : undefined;
  const tester = oneOf(['only', 'hide'] as const, strParam(sp.tester));
  const platform = oneOf(['web', 'android', 'unknown'] as const, strParam(sp.platform));
  const sort = oneOf(SORTS, strParam(sp.sort)) ?? 'new';

  const supabase = await createClient();
  const { data: raw, error } = await supabase.rpc('admin_participants', {
    p_limit: PAGE_SIZE,
    p_offset: (page - 1) * PAGE_SIZE,
    p_search: q,
    p_grade: grade,
    p_lang: lang,
    p_pro: pro,
    p_tester: tester,
    p_platform: platform,
    p_sort: sort,
  });
  if (error) throw new Error(`admin_participants: ${error.message}`);
  const data = participantsPageSchema.parse(raw);

  const params = { q, grade, lang, pro: pro === undefined ? undefined : pro ? '1' : '0', tester, platform, sort: sort === 'new' ? undefined : sort };
  const active = [
    q && { label: 'Qidiruv', value: q },
    grade && { label: 'Sinf', value: GRADES.find((g) => g.value === grade)!.label },
    lang && { label: 'Til', value: lang.toUpperCase() },
    pro !== undefined && { label: 'Pro', value: pro ? 'bor' : "yo'q" },
    tester && { label: 'Test akkaunt', value: tester === 'only' ? 'faqat test' : 'yashirilgan' },
    platform && { label: 'Platforma', value: platformLabel(platform) },
  ].filter((x): x is { label: string; value: string } => !!x);
  const exportQs = new URLSearchParams(Object.entries(params).filter(([, v]) => !!v) as [string, string][]).toString();

  return (
    <>
      <PageHeader title="Ishtirokchilar" description="Qatorni bosing: ishtirokchi profili, urinishlari va mashqlari.">
        {isAdmin && (
          <LinkBtn href={`/admin/participants/export${exportQs ? `?${exportQs}` : ''}`} download>
            CSV yuklab olish{data.total > 0 ? ` (${data.total} qator${active.length ? ", joriy filtr bilan" : ""})` : ''}
          </LinkBtn>
        )}
      </PageHeader>

      {isAdmin && (
        <Card title="Test o'quvchi akkaunti" description="Pro huquqi bilan yaratiladi: qoralama variantlarni ham ochib topshira oladi va tahlil to'liq ochiq. Test akkauntlar statistikaga kirmaydi.">
          <CreateTesterForm />
        </Card>
      )}

      <FilterBar basePath="/admin/participants" active={active}>
        <InputField label="Ism yoki telefon" name="q" value={q} type="search" className="w-52" />
        <SelectField label="Sinf" name="grade" value={grade} options={GRADES.map((g) => ({ value: g.value, label: g.label }))} />
        <SelectField label="Til" name="lang" value={lang} options={LANGS.map((l) => ({ value: l, label: l.toUpperCase() }))} />
        <SelectField label="Platforma" name="platform" value={platform} options={Object.entries(PLATFORM_LABEL).map(([value, label]) => ({ value, label }))} />
        <SelectField
          label="Pro"
          name="pro"
          value={pro === undefined ? undefined : pro ? '1' : '0'}
          options={[
            { value: '1', label: 'Pro bor' },
            { value: '0', label: "Pro yo'q" },
          ]}
        />
        <SelectField
          label="Test akkaunt"
          name="tester"
          value={tester}
          options={[
            { value: 'hide', label: 'Yashirish' },
            { value: 'only', label: 'Faqat test' },
          ]}
        />
        <SelectField
          label="Saralash"
          name="sort"
          value={sort === 'new' ? undefined : sort}
          all="Eng yangi"
          options={[
            { value: 'attempts', label: "Urinishlar soni" },
            { value: 'best', label: 'Eng yaxshi ball' },
            { value: 'last', label: 'Oxirgi urinish' },
            { value: 'name', label: 'Ism (A–Z)' },
          ]}
        />
      </FilterBar>

      <Pager basePath="/admin/participants" params={params} page={page} total={data.total} pageSize={PAGE_SIZE} />
      <Table
        columns={[
          'Ism familiya',
          'Telefon',
          'Sinf',
          'Til',
          'Platforma',
          { label: 'Mock', right: true },
          { label: 'Mashq', right: true },
          { label: 'Eng yaxshi', right: true },
          'Oxirgi urinish',
          "Ro'yxatdan o'tgan",
          'Rozilik',
          ...(isAdmin ? ['Amal'] : []),
        ]}
        empty={data.rows.length === 0 ? 'Topilmadi: filtrlarni tozalab ko‘ring' : undefined}
        caption="Ishtirokchilar"
      >
        {data.rows.map((p) => (
          <Row key={p.id} href={`/admin/participants/${p.id}`}>
            <td>
              <Link href={`/admin/participants/${p.id}`} className={linkClass}>
                {p.name}
              </Link>
              {p.is_tester && (
                <span className="ml-1.5">
                  <Badge>test</Badge>
                </span>
              )}
              {p.is_pro && (
                <span className="ml-1.5">
                  <Badge tone="purple">Pro</Badge>
                </span>
              )}
            </td>
            <td className="whitespace-nowrap">{showPhone(p.phone, isAdmin)}</td>
            <td>{p.grade ?? '—'}</td>
            <td>{p.lang?.toUpperCase() ?? '—'}</td>
            <td>{platformLabel(p.platform)}</td>
            <Num>{p.attempts}</Num>
            <Num>{p.practice}</Num>
            <Num>{p.best_scaled ?? '—'}</Num>
            <td className="whitespace-nowrap">{fmtDateTime(p.last_attempt_at)}</td>
            <td className="whitespace-nowrap">{fmtDateTime(p.created_at)}</td>
            <td>{p.consent_at ? 'ha' : "yo'q"}</td>
            {isAdmin && (
              <td>
                <ParticipantActions id={p.id} isPro={p.is_pro} isTester={p.is_tester} />
              </td>
            )}
          </Row>
        ))}
      </Table>
      <Pager basePath="/admin/participants" params={params} page={page} total={data.total} pageSize={PAGE_SIZE} />
    </>
  );
}

// Kontent URL ma'lumotiga (params/searchParams) bog'liq: Suspense ichida o'qiladi, qobiq esa darrov chiqadi.
export default function AdminParticipantsPage(props: Parameters<typeof AdminParticipantsPageContent>[0]) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <AdminParticipantsPageContent {...props} />
    </Suspense>
  );
}
