'use client';

import { useState } from 'react';
import { useT } from '@/components/i18n/provider';
import { LogoutDialog } from '@/components/logout-button';
import { LogOutIcon } from '@/components/panel/icons';
import { btnOutline } from '@/components/panel/ui';

/** Chiqish qatori: parol bor/yo'qligiga qarab oqibatini aytadi; tugma tasdiq oynasini ochadi (Escape bilan yopiladi; native <dialog> fokusni shu tugmaga qaytaradi). */
export function LogoutRow({ hasPassword }: { hasPassword: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-2">
      <p className={`min-w-0 flex-1 basis-60 text-[15px] leading-[1.5] font-[480] ${hasPassword ? 'text-[#64617c]' : 'font-[560] text-[#b45309]'}`}>{hasPassword ? t('profile.logoutKeep') : t('profile.logoutNoPassword')}</p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={btnOutline('min-h-11 px-5')}
      >
        <LogOutIcon size={18} />
        {t('nav.logout')}
      </button>
      <LogoutDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
