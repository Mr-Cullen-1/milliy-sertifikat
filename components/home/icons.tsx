import type { CSSProperties, ReactNode } from 'react';

// Bosh sahifa maketidagi (reference.html) chiziqli ikonkalar; yo'llar maketdan olingan. Hammasi dekorativ (aria-hidden).
function Icon({ size, sw = 1.85, className, children }: { size: number; sw?: number; className?: string; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      {children}
    </svg>
  );
}

type P = { size?: number; stroke?: number; className?: string };

export const GlobeIcon = ({ size = 18, stroke = 1.85, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
    <path d="M2 12h20" />
  </Icon>
);

export const ChevronDownIcon = ({ size = 15, stroke = 1.85, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="m6 9 6 6 6-6" />
  </Icon>
);

export const ChevronRightIcon = ({ size = 16, stroke = 2.2, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="m9 18 6-6-6-6" />
  </Icon>
);

export const ArrowRightIcon = ({ size = 18, stroke = 2.2, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </Icon>
);

export const GraduationCapIcon = ({ size = 21, stroke = 2, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
    <path d="M22 10v6" />
    <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
  </Icon>
);

export const FileTextIcon = ({ size = 19, stroke = 1.85, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
    <path d="M14 2v5a1 1 0 0 0 1 1h5" />
    <path d="M10 9H8" />
    <path d="M16 13H8" />
    <path d="M16 17H8" />
  </Icon>
);

export const CheckIcon = ({ size = 12, stroke = 3.2, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M20 6 9 17l-5-5" />
  </Icon>
);

export const NotebookPenIcon = ({ size = 25, stroke = 1.9, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4" />
    <path d="M2 6h4" />
    <path d="M2 10h4" />
    <path d="M2 14h4" />
    <path d="M2 18h4" />
    <path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z" />
  </Icon>
);

export const BookmarkIcon = ({ size = 25, stroke = 1.9, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" />
  </Icon>
);

export const TrendingUpIcon = ({ size = 18, stroke = 2.1, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M16 7h6v6" />
    <path d="m22 7-8.5 8.5-5-5L2 17" />
  </Icon>
);

export const TrendingDownIcon = ({ size = 18, stroke = 2.1, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M16 17h6v-6" />
    <path d="m22 17-8.5-8.5-5 5L2 7" />
  </Icon>
);

export const MinusIcon = ({ size = 18, stroke = 2.1, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M5 12h14" />
  </Icon>
);

export const TargetIcon = ({ size = 22, stroke = 1.95, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <circle cx="12" cy="12" r="10" />
    <circle cx="12" cy="12" r="6" />
    <circle cx="12" cy="12" r="2" />
  </Icon>
);

export const UserIcon = ({ size = 18, stroke = 1.85, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </Icon>
);

export const LogOutIcon = ({ size = 18, stroke = 1.85, className }: P) => (
  <Icon size={size} sw={stroke} className={className}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="M16 17l5-5-5-5" />
    <path d="M21 12H9" />
  </Icon>
);

/** To'rt qirrali yulduzcha (maketdagi bezak). */
export function Sparkle({ size, color, className, style }: { size: number; color: string; className?: string; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={className} style={style}>
      <path d="M12 0Q13.9 10.2 24 12Q13.9 13.8 12 24Q10.1 13.8 0 12Q10.1 10.2 12 0" fill={color} />
    </svg>
  );
}
