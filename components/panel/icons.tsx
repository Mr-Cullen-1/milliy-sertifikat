import type { ReactNode } from 'react';

// Ichki sahifalar uchun chiziqli ikonkalar (lucide uslubi). Hammasi dekorativ (aria-hidden); ma'no matn bilan beriladi.
function Icon({ size, sw, className, fill = 'none', children }: { size: number; sw: number; className?: string; fill?: string; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 ${className ?? ''}`}>
      {children}
    </svg>
  );
}
type P = { size?: number; stroke?: number; className?: string; fill?: string };
const mk = (children: ReactNode, defSize = 18, defStroke = 1.9) =>
  function I({ size = defSize, stroke = defStroke, className, fill }: P) {
    return (
      <Icon size={size} sw={stroke} className={className} fill={fill}>
        {children}
      </Icon>
    );
  };

export const LayersIcon = mk(
  <>
    <path d="m12 2 9 5-9 5-9-5z" />
    <path d="m3 12 9 5 9-5" />
    <path d="m3 17 9 5 9-5" />
  </>,
);
export const ListChecksIcon = mk(
  <>
    <path d="m3 6 1.5 1.5L7 5" />
    <path d="m3 12 1.5 1.5L7 11" />
    <path d="m3 18 1.5 1.5L7 17" />
    <path d="M11 6h10M11 12h10M11 18h10" />
  </>,
);
export const ClockIcon = mk(
  <>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 7v5l3 2" />
  </>,
);
export const ChartIcon = mk(
  <>
    <path d="M3 3v18h18" />
    <path d="m7 15 4-5 3 3 5-7" />
  </>,
);
export const RotateIcon = mk(
  <>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </>,
);
export const InfoIcon = mk(
  <>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 16v-4M12 8h.01" />
  </>,
);
export const CheckCircleIcon = mk(
  <>
    <circle cx="12" cy="12" r="9.5" />
    <path d="m8.5 12.5 2.5 2.5 4.5-5" />
  </>,
);
export const ArrowRightIcon = mk(
  <>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </>,
  18,
  2.2,
);
export const ArrowLeftIcon = mk(
  <>
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </>,
  18,
  2.2,
);
export const ChevronRightIcon = mk(<path d="m9 18 6-6-6-6" />, 16, 2.2);
export const ChevronLeftIcon = mk(<path d="m15 18-6-6 6-6" />, 16, 2.2);
export const ChevronDownIcon = mk(<path d="m6 9 6 6 6-6" />, 16, 2);
export const PlayIcon = mk(<path d="M7 4.5v15l12-7.5z" />, 16, 2);
export const CheckIcon = mk(<path d="m5 12.5 4.5 4.5L19 7.5" />, 16, 2.6);
export const XIcon = mk(<path d="M6 6l12 12M18 6 6 18" />, 16, 2.3);
export const BookmarkIcon = mk(<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z" />, 18, 1.9);
export const TrophyIcon = mk(
  <>
    <path d="M8 4h8v6a4 4 0 0 1-8 0z" />
    <path d="M8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4" />
    <path d="M12 14v4M8 21h8M10 18h4" />
  </>,
);
export const FlagIcon = mk(
  <>
    <path d="M5 21V4" />
    <path d="M5 4h12l-2 4 2 4H5" />
  </>,
);
export const ShieldIcon = mk(<path d="M12 3 4.5 6v6c0 4.5 3.2 7.8 7.5 9 4.3-1.2 7.5-4.5 7.5-9V6z" />);
export const LockIcon = mk(
  <>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </>,
);
export const KeyIcon = mk(
  <>
    <circle cx="8" cy="15" r="4" />
    <path d="m11 12 9-9M16 7l3 3" />
  </>,
);
export const PhoneIcon = mk(<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />);
export const UserIcon = mk(
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </>,
);
export const PencilIcon = mk(
  <>
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" />
    <path d="m13.5 6.5 4 4" />
  </>,
);
export const LogOutIcon = mk(
  <>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5M21 12H9" />
  </>,
);
export const EyeIcon = mk(
  <>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </>,
);
export const EyeOffIcon = mk(
  <>
    <path d="M3 3l18 18" />
    <path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6A16.5 16.5 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1.1" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </>,
);
export const AlertIcon = mk(
  <>
    <path d="M12 3 2 20h20z" />
    <path d="M12 10v4M12 17h.01" />
  </>,
);
export const FilterIcon = mk(<path d="M3 5h18l-7 8v6l-4-2v-4z" />);
export const SaveIcon = BookmarkIcon;
export const CalculatorIcon = mk(
  <>
    <rect x="5" y="3" width="14" height="18" rx="2.5" />
    <path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
  </>,
);
export const FileIcon = mk(
  <>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h6" />
  </>,
);
export const BookIcon = mk(
  <>
    <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
    <path d="M4 19V5M19 17H6" />
  </>,
);
export const SparklesIcon = mk(<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />);

export const CalendarIcon = mk(
  <>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M8 3v4M16 3v4M3.5 10h17" />
  </>,
);
