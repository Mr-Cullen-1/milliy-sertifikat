import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { HomeFooter } from '@/components/home/home-footer';
import { HomeHeader } from '@/components/home/home-header';
import { HomeView } from '@/components/home/home-view';
import { I18nProvider } from '@/components/i18n/provider';
import { ProProvider } from '@/components/pro/pro-modal';
import type { HomeRaw } from '@/lib/home/load.server';
import { en } from '@/lib/i18n/dictionaries/en';
import { uz } from '@/lib/i18n/dictionaries/uz';
import { makeT } from '@/lib/i18n/translate';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }), usePathname: () => '/' }));
vi.mock('@/app/language-actions', () => ({ setLanguageAction: async () => {} }));
vi.mock('@/app/auth-actions', () => ({ logoutParticipant: async () => {} }));
// loader server-only; faqat turlar kerak
vi.mock('server-only', () => ({}));

const tUz = makeT(uz);
const exams = ['A', 'B', 'C', 'D'].map((l) => ({ id: `e-${l}`, title: `Variant ${l}` }));
const raw = (over: Partial<HomeRaw> = {}): HomeRaw => ({
  exams,
  submitted: [{ id: 'a1', examId: 'e-A' }],
  active: [],
  results: [
    { id: 'r1', score: 48.5, level: 'C+', submittedAt: '2026-12-02T08:00:00Z' },
    { id: 'r2', score: 63.2, level: 'B+', submittedAt: '2026-12-17T08:00:00Z' },
  ],
  practice: { id: 'p1', topic: { kind: 'element', code: '7.2' }, answered: 6, total: 10 },
  review: { mistakes: { count: 12, topBlockId: 3, topBlockCount: 5 }, saved: { count: 8, lastTopicName: 'Kvadrat tenglama' } },
  ...over,
});
const view = (r: HomeRaw, name = 'Madina Rahimova') => renderToStaticMarkup(<HomeView raw={r} fullName={name} t={tUz} lang="uz" />).replaceAll('&#x27;', "'");
const wrap = (node: React.ReactNode, lang: 'uz' | 'en' = 'uz') =>
  renderToStaticMarkup(
    <I18nProvider lang={lang} dict={lang === 'uz' ? uz : en}>
      <ProProvider>{node}</ProProvider>
    </I18nProvider>,
  );

describe('bosh sahifa: banner', () => {
  it("tugallanmagan mashq: mavzu, qolgan savollar, progress va /practice/[id] havolasi", () => {
    const out = view(raw());
    expect(out).toContain('Salom, Madina!');
    expect(out).toContain('Planimetriya');
    expect(out).toContain('4 ta savol');
    expect(out).toContain('href="/practice/p1"');
    expect(out).toContain('aria-valuenow="6"');
    expect(out).toContain('6 / 10 savol');
    expect(out).toContain('60%');
  });

  it("mashq yo'q: mavzu tanlashga yo'naltiradi, progress ko'rsatilmaydi", () => {
    const out = view(raw({ practice: null }));
    expect(out).toContain('href="/practice"');
    expect(out).not.toContain('role="progressbar"');
    expect(out).toContain(uz.home.practiceNone);
  });

  it("hamma savolga javob berilgan: yakunlash taklif qilinadi", () => {
    const out = view(raw({ practice: { id: 'p1', topic: { kind: 'block', blockId: 6 }, answered: 10, total: 10 } }));
    expect(out).toContain(uz.home.practiceFinish);
    expect(out).toContain(uz.blocks.geometriya);
  });

  it("ism-familiyadan faqat ism ishlatiladi", () => {
    expect(view(raw(), 'Ali Valiyev')).toContain('Salom, Ali!');
    expect(view(raw(), 'Ali Valiyev')).not.toContain('Salom, Ali Valiyev');
  });
});

describe('bosh sahifa: variantlar, takrorlash, natijalar', () => {
  it("variantlar: ✓ topshirilgan, joriy tanlov belgilangan, 'Barchasi' /exams ga, harakat /exams/[id] ga (urinish yaratilmaydi)", () => {
    const out = view(raw());
    expect(out).toContain('href="/attempts/a1/result"');
    expect(out).toContain('aria-current="true"');
    expect(out).toContain('href="/exams"');
    expect(out).toContain('href="/exams/e-B"');
    expect(out).toContain('B variantini ko‘rish');
    expect(out).toContain('variant topshirildi');
    expect(out).not.toContain('<form');
  });

  it("davom etayotgan urinish ustuvor va eski ✓ saqlanadi", () => {
    const out = view(raw({ active: [{ id: 'att-A', examId: 'e-A' }] }));
    expect(out).toContain('href="/attempts/att-A"');
    expect(out).toContain('A variantini davom ettirish');
    expect(out).toContain('href="/attempts/a1/result"'); // ✓ chip hali natijaga olib boradi
  });

  it("hammasi tugagan: natijalarni ko'rish /history ga", () => {
    const out = view(raw({ submitted: exams.map((e, i) => ({ id: `s${i}`, examId: e.id })) }));
    expect(out).toContain(uz.home.variantResults);
    expect(out).toContain('href="/history"');
  });

  it("takrorlash: xatolar soni va bo'limi, saqlangan mavzu haqiqiy ma'lumotdan", () => {
    const out = view(raw());
    expect(out).toContain('href="/mistakes"');
    expect(out).toContain('12 ta savol');
    expect(out).toContain(uz.blocks.tenglama);
    expect(out).toContain('href="/saved"');
    expect(out).toContain('Kvadrat tenglama');
  });

  it("natijalar: oxirgi ball, daraja, o'zgarish va keyingi daraja konfiguratsiyadan", () => {
    const out = view(raw());
    expect(out).toContain('63,2');
    expect(out).toContain('/ 75');
    expect(out).toContain('B+');
    expect(out).toContain('+14,7 ball');
    expect(out).toContain('A darajagacha');
    expect(out).toContain('1,8 ball');
  });

  it("bitta natijada o'zgarish yo'q; tarix bo'sh bo'lsa birinchi sinovga yo'naltiradi", () => {
    const one = view(raw({ results: [{ id: 'r1', score: 52.4, level: 'C+', submittedAt: '2026-12-02T08:00:00Z' }] }));
    expect(one).toContain('52,4');
    expect(one).not.toMatch(/[+−]\d+,\d ball/);
    const none = view(raw({ results: [], submitted: [] }));
    expect(none).toContain(uz.home.resultsFirst);
    expect(none).toContain('href="/exams/e-A"');
  });

  it("A+ darajasida keyingi chegara yo'q", () => {
    const out = view(raw({ results: [{ id: 'r1', score: 71, level: 'A+', submittedAt: '2026-12-02T08:00:00Z' }] }));
    expect(out).not.toContain('darajagacha');
    expect(out).toContain('Siz eng yuqori darajadasiz');
  });
});

describe('bosh sahifa: navbar va footer', () => {
  it("navbar: 6 bo'lim, faol 'Bosh sahifa', profil menyusi tugmasi, til almashtirgich", () => {
    const out = wrap(<HomeHeader fullName="Madina Rahimova" />);
    for (const href of ['/', '/exams', '/practice', '/history', '/mistakes', '/dtm']) expect(out).toContain(`href="${href}"`);
    expect(out.match(/aria-current="page"/g)).toHaveLength(1);
    expect(out).toContain('Madina R.');
    expect(out).toContain('>MR<');
    expect(out).toContain('aria-haspopup="menu"');
    expect(out).toContain('aria-haspopup="listbox"');
  });

  it('footer: mualliflik, taxminiy izohi, maxfiylik', () => {
    const out = renderToStaticMarkup(<HomeFooter t={makeT(en)} year={2026} />);
    expect(out).toContain('© 2026 A+ Mock');
    expect(out).toContain(en.home.disclaimer);
    expect(out).toContain('href="/privacy"');
  });
});
