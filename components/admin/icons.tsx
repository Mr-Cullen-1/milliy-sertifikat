import type { ReactNode, SVGProps } from 'react';

// Admin paneli ikonkalari (Lucide uslubi: 24x24, 2px chiziq). Bitta joyda: nav, yuqori satr, ko'rsatkichlar.
export type IconProps = SVGProps<SVGSVGElement>;
export type Icon = (p: IconProps) => ReactNode;

const svg = (children: ReactNode): Icon =>
  function IconSvg(p) {
    return (
      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
        {children}
      </svg>
    );
  };

export const ICONS = {
  home: svg(
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>,
  ),
  chart: svg(<path d="M3 3v18h18M7 15l4-4 3 3 5-6" />),
  inbox: svg(<path d="M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.5-6.9A2 2 0 0016.7 4H7.3a2 2 0 00-1.8 1.1z" />),
  exam: svg(
    <>
      <path d="M15 2H8a2 2 0 00-2 2v12a2 2 0 002 2h9a2 2 0 002-2V6l-4-4z" />
      <path d="M14 2v5h5M3 8v12a2 2 0 002 2h10" />
    </>,
  ),
  bank: svg(<path d="M4 4v16M9 4v16M14.5 4.5l4 15.5M3 20h18" />),
  practice: svg(<path d="M14.4 14.4L9.6 9.6M18.7 21.1l-2.1-2.1M21.1 18.7L19 16.6M5.4 7.4L3 5M7.4 5.4L5 3M6.6 4.2l-2.4 2.4a1.5 1.5 0 000 2.1l1.2 1.2 4.5-4.5L8.7 4.2a1.5 1.5 0 00-2.1 0zM15.3 13.8l4.5 4.5 1.2-1.2a1.5 1.5 0 000-2.1l-2.4-2.4" />),
  upload: svg(<path d="M12 13V4M8 8l4-4 4 4M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3" />),
  results: svg(<path d="M3 3v18h18M8 17v-5M13 17V8M18 17v-8" />),
  users: svg(
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0113 0M16 4.6a3.5 3.5 0 010 6.8M18.5 14.2A6.5 6.5 0 0121.5 20" />
    </>,
  ),
  staff: svg(
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <circle cx="12" cy="10" r="2.5" />
      <path d="M7.5 17a4.5 4.5 0 019 0" />
    </>,
  ),
  audit: svg(
    <>
      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" />
      <path d="M9 12l2 2 4-4" />
    </>,
  ),
  search: svg(
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>,
  ),
  bell: svg(<path d="M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 003.4 0" />),
  help: svg(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01" />
    </>,
  ),
  logout: svg(<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />),
  menu: svg(<path d="M4 7h16M4 12h16M4 17h16" />),
  close: svg(<path d="M6 6l12 12M18 6L6 18" />),
  arrow: svg(<path d="M5 12h14M13 6l6 6-6 6" />),
  chevron: svg(<path d="M9 6l6 6-6 6" />),
  signal: svg(<path d="M4.9 19.1a10 10 0 010-14.2M7.8 16.2a6 6 0 010-8.4M16.2 7.8a6 6 0 010 8.4M19.1 4.9a10 10 0 010 14.2M12 12h.01" />),
  check: svg(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.5l2.5 2.5 4.5-5" />
    </>,
  ),
  award: svg(
    <>
      <circle cx="12" cy="9" r="6" />
      <path d="M8.5 14.5L7 22l5-3 5 3-1.5-7.5" />
    </>,
  ),
  book: svg(<path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14zM4 19.5A2.5 2.5 0 006.5 22H20v-5" />),
  flag: svg(<path d="M5 21V4M5 4h11l-2 4 2 4H5" />),
  refresh: svg(<path d="M3 12a9 9 0 0115.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 01-15.5 6.2L3 16M3 21v-5h5" />),
  plus: svg(<path d="M12 5v14M5 12h14" />),
  download: svg(<path d="M12 4v11M8 11l4 4 4-4M4 19h16" />),
  external: svg(<path d="M7 17L17 7M8 7h9v9" />),
  filter: svg(<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" />),
  userplus: svg(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0113 0M19 8v6M16 11h6" /></>),
  crown: svg(<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z" />),
  key: svg(<><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M16 7l3 3" /></>),
  lock: svg(<><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></>),
  send: svg(<path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />),
  file: svg(<><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z" /><path d="M14 3v5h5" /></>),
  eye: svg(<><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  eyeoff: svg(<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c5 0 9 6 9 6a15 15 0 01-3 3.5M6.6 7.6A15 15 0 003 12s4 6 9 6a9.5 9.5 0 004-.9M9.9 9.9a3 3 0 004.2 4.2" />),
  info: svg(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>),
  bulb: svg(<path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0012 2z" />),
  chevleft: svg(<path d="M15 6l-6 6 6 6" />),
  more: svg(<path d="M5 12h.01M12 12h.01M19 12h.01" />),
  sort: svg(<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />),
  calendar: svg(<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>),
  trash: svg(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />),
  user: svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></>),
  archive: svg(<><rect x="3" y="4" width="18" height="4" rx="1" /><path d="M5 8v11a1 1 0 001 1h12a1 1 0 001-1V8M10 12h4" /></>),
  login: svg(<path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" />),
  clock: svg(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>,
  ),
} as const;
export type IconName = keyof typeof ICONS;
