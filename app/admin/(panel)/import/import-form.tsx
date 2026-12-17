'use client';

import Link from 'next/link';
import { useActionState, useRef, useState } from 'react';
import { importAction, type ImportState } from '@/app/admin/actions';
import { useToast } from '@/components/admin/toast';
import { ICONS } from '@/components/admin/icons';
import { Badge, btn, DetailRows, fieldClass, InfoBar } from '@/components/admin/ui';

type View = 'pick' | 'check' | 'confirm' | 'done';

const STEPS = ['Fayl tanlash', 'Tekshirish', 'Tasdiqlash'] as const;
const stepOf = (v: View) => (v === 'pick' ? 0 : v === 'check' ? 1 : 2);

/** Server javobidan ko'rinish: xato -> 2-qadam, toza tekshiruv -> 3-qadam, yuklandi -> tugadi. */
function deriveView(s: ImportState): View {
  if (s.intent === 'commit' && s.ok) return 'done';
  if (s.intent === 'validate' && s.ok) return 'confirm';
  if (s.intent) return 'check';
  return 'pick';
}

const questionNo = (path: string) => /^questions\[(\d+)\]/.exec(path)?.[1];

function Stepper({ current, done }: { current: number; done: boolean }) {
  return (
    <ol className="flex items-center gap-3 rounded-2xl border border-line bg-white px-6 py-4 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
      {STEPS.map((label, i) => {
        const complete = i < current || done;
        const active = i === current && !done;
        return (
          <li key={label} className="flex flex-1 items-center gap-3 last:flex-none">
            <span
              aria-current={active ? 'step' : undefined}
              className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold ${complete ? 'bg-success text-white' : active ? 'bg-accent text-white' : 'bg-track text-muted'}`}
            >
              {complete ? <ICONS.check width={16} height={16} /> : i + 1}
            </span>
            <span className={`text-[15px] font-bold whitespace-nowrap ${active || complete ? 'text-ink' : 'text-muted'}`}>{label}</span>
            {i < STEPS.length - 1 && <span aria-hidden className={`h-0.5 flex-1 rounded-full ${i < current || done ? 'bg-success' : 'bg-track'}`} />}
          </li>
        );
      })}
    </ol>
  );
}

function Requirements({ fields }: { fields: [string, string][] }) {
  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
        <h2 className="font-heading text-[18px] font-semibold">Variant talablari</h2>
        <div className="mt-2">
          <DetailRows
            items={[
              { label: 'Topshiriqlar', value: '45 ta · 150 daqiqa' },
              { label: 'Yopiq test (Y-1)', value: '32 ta' },
              { label: 'Moslashtirish (Y-2)', value: '3 ta' },
              { label: 'Ochiq javob (O)', value: '10 ta' },
              { label: "Mazmun bo'limlari", value: '7 ta' },
            ]}
          />
        </div>
        <details className="group mt-1 border-t border-line pt-3 text-[13.5px]">
          <summary className="flex cursor-pointer list-none items-center justify-between font-bold text-accent select-none [&::-webkit-details-marker]:hidden">
            Barcha maydonlar <ICONS.chevron width={16} height={16} className="rotate-90 transition group-open:-rotate-90" />
          </summary>
          <dl className="mt-3 flex max-h-[260px] flex-col gap-2 overflow-y-auto pr-1">
            {fields.map(([k, v]) => (
              <div key={k}>
                <dt className="font-mono text-[12.5px] font-bold text-brand-ink">{k}</dt>
                <dd className="text-[13px] font-medium text-ink-soft">{v}</dd>
              </div>
            ))}
          </dl>
        </details>
      </section>
      <InfoBar tone="info" icon="refresh" title="Qayta yuklash">
        Bazada bor <code className="font-mono">external_id</code> li savollar qayta qo&apos;shilmaydi, o&apos;tkazib yuboriladi.
      </InfoBar>
      <InfoBar tone="warn">Variant qoralama sifatida saqlanadi. Uni faqat administrator nashr qilishi mumkin.</InfoBar>
    </div>
  );
}

export function ImportForm({ fields }: { fields: [string, string][] }) {
  const [state, action, pending] = useActionState<ImportState, FormData>(importAction, {});
  const [view, setView] = useState<View>('pick');
  const [seen, setSeen] = useState(state);
  const [mode, setMode] = useState<'file' | 'text'>('file');
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [text, setText] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [toasted, setToasted] = useState<unknown>(null);

  // Server javobi kelganda qadamni almashtirish (effektsiz: render paytida)
  if (state !== seen) {
    setSeen(state);
    setView(deriveView(state));
  }
  if (state.intent === 'commit' && state.message && toasted !== state) {
    setToasted(state);
    queueMicrotask(() => toast({ tone: state.ok ? 'ok' : 'error', message: state.message! }));
  }

  const hasInput = mode === 'file' ? !!file : text.trim().length > 0;
  const s = state.summary;
  const problems = state.problems ?? [];
  const picking = view === 'pick';
  const sizeKb = file ? Math.max(1, Math.round(file.size / 1024)) : 0;

  const reset = () => {
    setView('pick');
    setFile(null);
    setText('');
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <form id="import-form" action={action} className="flex flex-col gap-5">
      <Stepper current={stepOf(view)} done={view === 'done'} />

      {/* Fayl va matn maydonlari doim DOMda: tanlangan fayl qadamlar orasida yo'qolmasin */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className={`${picking ? '' : 'hidden'} overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(30,27,57,0.04)]`}>
            <div role="tablist" className="flex gap-7 border-b border-line px-5">
              {(['file', 'text'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => setMode(m)}
                  className={`-mb-px border-b-2 py-4 text-[15px] font-bold ${mode === m ? 'border-accent text-accent' : 'border-transparent text-ink-soft hover:text-ink'}`}
                >
                  {m === 'file' ? 'Fayldan yuklash' : 'Matnni kiritish'}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-5 p-5">
              <label className="flex flex-col gap-1.5 text-[13px] font-bold text-muted">
                Import turi
                <span className={`${fieldClass} flex h-11 items-center justify-between text-[14.5px] font-medium text-ink`}>
                  Fayl mazmuniga qarab aniqlanadi: variant qoralama yoki mashq zaxirasi
                </span>
              </label>

              <label
                htmlFor="file"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const f = e.dataTransfer.files[0];
                  if (f && fileRef.current) {
                    const dt = new DataTransfer();
                    dt.items.add(f);
                    fileRef.current.files = dt.files;
                    setFile({ name: f.name, size: f.size });
                  }
                }}
                className={`${mode === 'file' ? 'flex' : 'hidden'} cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition ${dragging ? 'border-accent bg-accent-soft' : 'border-line-strong bg-[#faf9fe] hover:border-accent/60'}`}
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <ICONS.upload width={24} height={24} />
                </span>
                <span className="text-[16px] font-bold text-ink">{file ? file.name : 'JSON faylni shu yerga tashlang'}</span>
                <span className="text-[14px] font-medium text-muted">{file ? `${sizeKb} KB` : 'yoki kompyuterdan .json faylni tanlang (4 MB gacha)'}</span>
                <span className={`${btn('secondary')} mt-1 pointer-events-none`}>{file ? 'Faylni almashtirish' : 'Fayl tanlash'}</span>
                <input
                  ref={fileRef}
                  id="file"
                  name="file"
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setFile(f ? { name: f.name, size: f.size } : null);
                  }}
                />
              </label>
              <textarea
                id="text"
                name="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={9}
                spellCheck={false}
                aria-label="JSON matni"
                placeholder='{ "exam": { "title": "Variant G", "code": "G" }, "questions": [ ... 45 ta ... ] }'
                className={`${fieldClass} ${mode === 'text' ? '' : 'hidden'} h-auto w-full p-3 font-mono text-[13px]`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
              <span className="inline-flex items-center gap-2 text-[14px] font-medium text-muted">
                <ICONS.lock width={16} height={16} /> Tekshiruv bazaga hech narsa yozmaydi.
              </span>
              <button type="submit" name="intent" value="validate" disabled={pending || !hasInput} className={btn('primary')}>
                {pending ? 'Tekshirilmoqda…' : 'Tekshirish'}
              </button>
            </div>
          </section>

          {view === 'check' && (
            <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                    <ICONS.file width={22} height={22} />
                  </span>
                  <span className="flex flex-col leading-5">
                    <b className="text-[15px]">{file?.name ?? 'JSON matn'}</b>
                    <span className="text-[13px] font-medium text-muted">{file ? `${sizeKb} KB` : 'Qo‘lda kiritilgan matn'}</span>
                  </span>
                </div>
                <button type="button" onClick={() => setView('pick')} className={btn('secondary')}>
                  {file ? 'Faylni almashtirish' : 'Matnni tahrirlash'}
                </button>
              </div>
              <div role="tablist" className="flex gap-7 border-b border-line">
                <span role="tab" aria-selected className="-mb-px flex items-center gap-2 border-b-2 border-accent py-3 text-[15px] font-bold text-accent">
                  Xatolar <span className="rounded-md bg-accent-soft px-1.5 text-[12.5px] leading-5">{problems.length}{state.truncated ? '+' : ''}</span>
                </span>
              </div>
              {problems.length > 0 ? (
                <ul className="flex max-h-[300px] flex-col gap-2.5 overflow-y-auto pr-1">
                  {problems.map((p, i) => (
                    <li key={i} className="flex items-start gap-3 rounded-xl border border-line px-3.5 py-3">
                      <span className="mt-0.5 shrink-0 rounded-md bg-danger/10 px-2 py-0.5 text-[12.5px] font-bold text-danger">{questionNo(p.path) ? `${questionNo(p.path)}-savol` : 'Fayl'}</span>
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <code className="font-mono text-[12.5px] break-all text-muted">{p.path}</code>
                        <span className="text-[14.5px] font-bold">{p.message}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                state.message && <p className="text-[14.5px] font-bold">{state.message}</p>
              )}
              <InfoBar tone="danger">{problems.length > 0 ? 'Xatolar tuzatilmaguncha yuklash yopiq. Bazaga hech narsa yozilmadi.' : 'Yuklash yopiq. Bazaga hech narsa yozilmadi.'}</InfoBar>
            </section>
          )}

          {view === 'confirm' && s && (
            <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
              <InfoBar tone="ok" icon="check" title="Fayl tekshiruvdan o‘tdi">
                {s.questions} ta savol{s.exam ? ' va 7 ta bo‘lim mos' : ''}. Bazaga hali hech narsa yozilmadi.
              </InfoBar>
              <h2 className="font-heading text-[18px] font-semibold">Saqlanadigan ma&apos;lumotlar</h2>
              <DetailRows
                items={[
                  ...(s.exam ? [{ label: 'Imtihon', value: s.exam.code ? `Variant ${s.exam.code}` : s.exam.title }] : [{ label: 'Tur', value: 'Mashq zaxirasi (darrov nashr etiladi)' }]),
                  ...(s.exam ? [{ label: 'Holat', value: <Badge dot tone="orange">Qoralama</Badge> }] : []),
                  { label: 'Yangi savollar', value: state.fresh ?? s.questions },
                  { label: 'Bankdan olinadi', value: state.existing ?? 0 },
                  ...(s.exam ? [{ label: 'Nashr', value: 'Alohida tasdiqlanadi' }] : []),
                ]}
              />
            </section>
          )}

          {view === 'done' && (
            <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(30,27,57,0.04)]">
              <InfoBar tone="ok" icon="check" title="Yuklandi">
                {state.message}
              </InfoBar>
              <div className="flex flex-wrap gap-2">
                {state.examId && (
                  <Link href={`/admin/exams/${state.examId}/preview`} className={btn('primary')}>
                    Variant ko&apos;rigini ochish
                  </Link>
                )}
                {state.examId && (
                  <Link href="/admin/exams?status=draft" className={btn('secondary')}>
                    Qoralamalar ro&apos;yxati
                  </Link>
                )}
                <button type="button" onClick={reset} className={btn('secondary')}>
                  Yana yuklash
                </button>
              </div>
            </section>
          )}
        </div>

        {/* O'ng ustun: qadamga qarab */}
        {view === 'pick' && <Requirements fields={fields} />}
        {view === 'check' && (
          <div className="flex flex-col gap-4">
            <Requirements fields={fields} />
            <button type="button" onClick={() => setView('pick')} className={btn('primary', 'md', 'w-full')}>
              <ICONS.refresh width={16} height={16} /> Qayta tekshirish
            </button>
          </div>
        )}
        {view === 'confirm' && (
          <div className="flex flex-col gap-4">
            <button type="submit" name="intent" value="commit" disabled={pending} className={btn('primary', 'md', 'w-full')}>
              <ICONS.check width={16} height={16} /> {pending ? 'Yozilmoqda…' : 'Qoralamani saqlash'}
            </button>
            <button type="button" onClick={() => setView('pick')} className={btn('secondary', 'md', 'w-full')}>
              Tekshiruvga qaytish
            </button>
            <InfoBar tone="info">{s?.exam ? "Qoralama yaratiladi. Variant avtomatik nashr qilinmaydi." : "Mashq savollari darrov nashr etiladi. Mock bo'lmagani uchun variant yaratilmaydi."}</InfoBar>
            {s && (
              <section className="rounded-2xl border border-line bg-white p-5">
                <h3 className="font-heading text-[16px] font-semibold">Fayl tarkibi</h3>
                <DetailRows
                  items={[
                    { label: 'Turlar', value: Object.entries(s.byType).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(' · ') },
                    { label: 'Chizmali', value: s.withFigure },
                    { label: 'Tarjimalar', value: `RU ${s.translated.ru} · KAA ${s.translated.kaa} · EN ${s.translated.en}` },
                  ]}
                />
              </section>
            )}
          </div>
        )}
        {view === 'done' && <Requirements fields={fields} />}
      </div>
    </form>
  );
}
