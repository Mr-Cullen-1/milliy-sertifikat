'use client';

import { useState } from 'react';
import { btn } from './ui';

/** Matnni almashish buferiga nusxalaydi (havola, ID). */
export function CopyButton({ value, label = 'Nusxalash' }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={btn('secondary', 'sm')}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          window.setTimeout(() => setDone(false), 2000);
        } catch {
          setDone(false);
        }
      }}
    >
      {done ? 'Nusxalandi ✓' : label}
    </button>
  );
}
