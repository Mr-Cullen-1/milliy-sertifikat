'use client';

import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { importAction, type ImportState } from '@/app/admin/actions';
import { btn, Badge, fieldClass, linkClass, Notice } from '@/components/admin/ui';
import { useToast } from '@/components/admin/toast';

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importAction, {});
  const [fileName, setFileName] = useState('');
  const [dragging, setDragging] = useState(false);
  const confirmRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const handled = useRef<unknown>(null);
  const s = state.summary;

  useEffect(() => {
    if (state.intent === 'commit' && state.message && handled.current !== state) {
      handled.current = state;
      confirmRef.current?.close();
      toast({ tone: state.ok ? 'ok' : 'error', message: state.message });
    }
  }, [state, toast]);

  return (
    <form id="import-form" action={action} className="flex flex-col gap-4">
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
            setFileName(f.name);
          }
        }}
        className={
          'flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-8 text-center transition ' +
          (dragging ? 'border-accent bg-accent-soft' : 'border-line-strong bg-surface hover:border-accent/60')
        }
      >
        <span className="text-[15px] font-bold text-ink">{fileName || 'JSON faylni shu yerga tashlang yoki tanlang'}</span>
        <span className="text-[13px] font-medium text-muted">.json, 4 MB gacha</span>
        <input ref={fileRef} id="file" name="file" type="file" accept=".json,application/json" className="sr-only" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')} />
      </label>

      <div className="flex flex-col gap-2">
        <label htmlFor="text" className="text-[13px] font-bold text-muted">
          yoki JSON matnini shu yerga qo&apos;ying (fayl tanlangan bo&apos;lsa, fayl ishlatiladi)
        </label>
        <textarea
          id="text"
          name="text"
          rows={7}
          spellCheck={false}
          placeholder='{ "exam": { "title": "Variant G", "code": "G" }, "questions": [ ... 45 ta ... ] }'
          className={`${fieldClass} h-auto w-full p-3 font-mono text-[13px]`}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="submit" name="intent" value="validate" disabled={pending} className={btn('secondary')}>
          {pending ? 'Tekshirilmoqda…' : 'Tekshirish'}
        </button>
        <button type="button" disabled={pending} onClick={() => confirmRef.current?.showModal()} className={btn('primary')}>
          Tekshirib yuklash
        </button>
      </div>

      <dialog
        ref={confirmRef}
        onClick={(e) => {
          if (e.target === confirmRef.current) confirmRef.current?.close();
        }}
        aria-labelledby="import-confirm-title"
        className="m-auto w-[min(92vw,460px)] rounded-2xl border border-line-strong bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
      >
        <div className="flex flex-col gap-4 p-5">
          <h2 id="import-confirm-title" className="font-heading text-[19px] leading-7 font-semibold">
            Bazaga yozamizmi?
          </h2>
          <p className="text-[14px] leading-6 font-medium text-muted">
            Avval fayl tekshiriladi; xato bo&apos;lsa hech narsa yozilmaydi (hammasi yoki hech narsa). Mock qoralama sifatida saqlanadi (nashrdan oldin ko&apos;rib chiqing); mashq savollari esa darrov nashr etiladi. Bazada bor
            <code> external_id</code> lar o&apos;tkazib yuboriladi.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => confirmRef.current?.close()} className={btn('secondary')}>
              Bekor qilish
            </button>
            <button type="submit" name="intent" value="commit" form="import-form" disabled={pending} className={btn('primary')}>
              {pending ? 'Yozilmoqda…' : 'Yuklash'}
            </button>
          </div>
        </div>
      </dialog>

      {state.message && state.intent === 'validate' && (
        <Notice tone={state.ok ? 'ok' : 'danger'} title={state.ok ? 'Tekshiruvdan o‘tdi' : undefined}>
          {state.message}
        </Notice>
      )}
      {state.message && state.intent === 'commit' && !state.ok && <Notice tone="danger">{state.message}</Notice>}
      {state.ok && state.intent === 'commit' && (
        <Notice tone="ok" title="Yuklandi">
          {state.message}{' '}
          {state.examId && (
            <Link href={`/admin/exams/${state.examId}`} className={linkClass}>
              Yaratilgan mockni ochish →
            </Link>
          )}
        </Notice>
      )}

      {s && (
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-4 text-[14px] font-medium text-ink">
          <p className="flex flex-wrap items-center gap-2">
            <b>{s.questions} ta savol</b>
            {state.fresh !== undefined && (
              <>
                <Badge tone="green">yangi {state.fresh}</Badge>
                <Badge tone={state.existing ? 'orange' : 'gray'}>bazada bor {state.existing ?? 0}</Badge>
              </>
            )}
            {s.exam && (
              <>
                · Mock: <b>{s.exam.title}</b> {s.exam.code && <Badge tone="purple">{s.exam.code}</Badge>}
              </>
            )}
          </p>
          <p>Turlar: {Object.entries(s.byType).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(' · ')}</p>
          <p>Qiyinlik: {Object.entries(s.byDifficulty).map(([k, v]) => `${k} ${v}`).join(' · ')}</p>
          <p>Bo&apos;limlar: {Object.entries(s.byBlock).map(([k, v]) => `${k} ${v}`).join(' · ')}</p>
          <p>
            Tarjimalar: RU {s.translated.ru} · KAA {s.translated.kaa} · EN {s.translated.en} · Chizmali: {s.withFigure}
          </p>
        </div>
      )}

      {state.problems && state.problems.length > 0 && (
        <div role="alert" className="flex flex-col gap-1.5 rounded-xl border border-danger/30 bg-danger/5 p-3">
          <p className="text-[14px] font-bold text-danger">
            Xatolar ({state.problems.length}
            {state.truncated ? '+' : ''}):
          </p>
          <ul className="flex max-h-[360px] flex-col gap-1 overflow-y-auto text-[13px] font-medium text-ink">
            {state.problems.map((p, i) => (
              <li key={i}>
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12px] text-brand-ink">{p.path}</code> {p.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
