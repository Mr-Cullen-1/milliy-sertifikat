'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type Tone = 'ok' | 'error' | 'info';
interface ToastItem {
  id: number;
  tone: Tone;
  message: string;
}

const Ctx = createContext<(t: { tone?: Tone; message: string }) => void>(() => {});

/** Admin panel bildirishnomalari: amal natijasi darrov va ekranning pastida ko'rinadi (5 soniyada o'chadi). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const push = useCallback((t: { tone?: Tone; message: string }) => {
    const id = ++seq.current;
    setItems((prev) => [...prev.slice(-3), { id, tone: t.tone ?? 'info', message: t.message }]);
    window.setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), t.tone === 'error' ? 8000 : 5000);
  }, []);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(92vw,380px)] flex-col gap-2">
        {items.map((t) => (
          <div
            key={t.id}
            className={
              'pointer-events-auto flex items-start gap-2 rounded-xl border px-4 py-3 text-[14px] leading-5 font-semibold shadow-lg ' +
              (t.tone === 'ok'
                ? 'border-success-line bg-success-soft text-success-ink'
                : t.tone === 'error'
                  ? 'border-danger/30 bg-white text-danger'
                  : 'border-line-strong bg-white text-ink')
            }
          >
            <span aria-hidden className="mt-0.5">{t.tone === 'ok' ? '✓' : t.tone === 'error' ? '!' : 'i'}</span>
            <span className="min-w-0 flex-1 break-words">{t.message}</span>
            <button type="button" onClick={() => setItems((prev) => prev.filter((x) => x.id !== t.id))} aria-label="Yopish" className="text-muted hover:text-ink">
              ×
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

/** Server amali natijasini bildirishnoma sifatida ko'rsatadi (state yangilanganda). */
export function useActionToast(state: { ok?: boolean; message?: string }): void {
  const toast = useToast();
  const last = useRef<unknown>(null);
  useEffect(() => {
    if (!state.message || last.current === state) return;
    last.current = state;
    toast({ tone: state.ok ? 'ok' : 'error', message: state.message });
  }, [state, toast]);
}

