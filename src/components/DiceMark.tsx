export type DiceFace = 1 | 2 | 3 | 4 | 5 | 6;

export const DICE_SPECTRUM: Record<
  DiceFace,
  {
    name: string;
    hex: string;
    softLight: string;
    softDark: string;
    border: string;
    text: string;
    gradient: string;
  }
> = {
  1: {
    name: 'DICE Violet',
    hex: '#6D4AFF',
    softLight: 'bg-[#F1ECFF]',
    softDark: 'dark:bg-[#241D3D]',
    border: 'border-[#6D4AFF]/35',
    text: 'text-[#6D4AFF] dark:text-[#C5B6FF]',
    gradient: 'from-[#6D4AFF] to-[#9E82FF]',
  },
  2: {
    name: 'Sky Prism',
    hex: '#0EA5E9',
    softLight: 'bg-[#EDF7FD]',
    softDark: 'dark:bg-[#132533]',
    border: 'border-[#0EA5E9]/35',
    text: 'text-[#0284C7] dark:text-[#7DD3FC]',
    gradient: 'from-[#0284C7] to-[#38BDF8]',
  },
  3: {
    name: 'Royal Indigo',
    hex: '#4F46E5',
    softLight: 'bg-[#EEF0FF]',
    softDark: 'dark:bg-[#1C1E38]',
    border: 'border-[#4F46E5]/35',
    text: 'text-[#4F46E5] dark:text-[#A5B4FC]',
    gradient: 'from-[#4F46E5] to-[#6D4AFF]',
  },
  4: {
    name: 'Soft Iris',
    hex: '#7C5CFF',
    softLight: 'bg-[#F3EFFF]',
    softDark: 'dark:bg-[#241E3B]',
    border: 'border-[#7C5CFF]/35',
    text: 'text-[#5734E6] dark:text-[#B9A7FF]',
    gradient: 'from-[#5734E6] to-[#9E82FF]',
  },
  5: {
    name: 'Deep Orchid',
    hex: '#8B5CF6',
    softLight: 'bg-[#F5F0FF]',
    softDark: 'dark:bg-[#251B3A]',
    border: 'border-[#8B5CF6]/35',
    text: 'text-[#7C3AED] dark:text-[#C4B5FD]',
    gradient: 'from-[#7C3AED] to-[#A78BFA]',
  },
  6: {
    name: 'Midnight Violet',
    hex: '#4930A8',
    softLight: 'bg-[#ECE9F4]',
    softDark: 'dark:bg-[#1E1930]',
    border: 'border-[#4930A8]/35',
    text: 'text-[#4930A8] dark:text-[#B9A7FF]',
    gradient: 'from-[#4930A8] to-[#6D4AFF]',
  },
};

interface DiceMarkProps {
  className?: string;
  pips?: DiceFace;
  colorful?: boolean;
  mono?: boolean;
}

export function DiceMark({
  className = 'w-6 h-6',
  pips = 6,
  colorful = true,
  mono = false,
}: DiceMarkProps) {
  const accent = DICE_SPECTRUM[pips].hex;
  const useColor = colorful && !mono;

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="24"
        height="24"
        rx="6"
        fill={useColor ? accent : 'none'}
        fillOpacity={useColor ? 0.12 : 0}
        stroke={useColor ? accent : 'currentColor'}
        strokeWidth="1.8"
      />
      {pips === 1 && (
        <circle cx="14" cy="14" r="2.7" fill={useColor ? accent : 'currentColor'} />
      )}
      {pips === 2 && (
        <>
          <circle cx="9.2" cy="9.2" r="1.85" fill={useColor ? '#6D4AFF' : 'currentColor'} />
          <circle cx="18.8" cy="18.8" r="1.85" fill={useColor ? '#0EA5E9' : 'currentColor'} />
        </>
      )}
      {pips === 3 && (
        <>
          <circle cx="8.5" cy="8.5" r="1.7" fill={useColor ? '#4F46E5' : 'currentColor'} />
          <circle cx="14" cy="14" r="2" fill={useColor ? '#6D4AFF' : 'currentColor'} />
          <circle cx="19.5" cy="19.5" r="1.7" fill={useColor ? '#0EA5E9' : 'currentColor'} />
        </>
      )}
      {pips === 4 && (
        <>
          <circle cx="9" cy="9" r="1.7" fill={useColor ? '#6D4AFF' : 'currentColor'} />
          <circle cx="19" cy="9" r="1.7" fill={useColor ? '#6D4AFF' : 'currentColor'} />
          <circle cx="9" cy="19" r="1.7" fill={useColor ? '#4930A8' : 'currentColor'} />
          <circle cx="19" cy="19" r="1.7" fill={useColor ? '#6D4AFF' : 'currentColor'} />
        </>
      )}
      {pips === 5 && (
        <>
          <circle cx="8.5" cy="8.5" r="1.6" fill={useColor ? '#6D4AFF' : 'currentColor'} />
          <circle cx="19.5" cy="8.5" r="1.6" fill={useColor ? '#4930A8' : 'currentColor'} />
          <circle cx="14" cy="14" r="1.95" fill={useColor ? '#6D4AFF' : 'currentColor'} />
          <circle cx="8.5" cy="19.5" r="1.6" fill={useColor ? '#4930A8' : 'currentColor'} />
          <circle cx="19.5" cy="19.5" r="1.6" fill={useColor ? '#6D4AFF' : 'currentColor'} />
        </>
      )}
      {pips === 6 && (
        <>
          <circle cx="9" cy="8" r="1.55" fill={useColor ? '#6D4AFF' : 'currentColor'} />
          <circle cx="19" cy="8" r="1.55" fill={useColor ? '#4930A8' : 'currentColor'} />
          <circle cx="9" cy="14" r="1.55" fill={useColor ? '#6D4AFF' : 'currentColor'} />
          <circle cx="19" cy="14" r="1.55" fill={useColor ? '#6D4AFF' : 'currentColor'} />
          <circle cx="9" cy="20" r="1.55" fill={useColor ? '#4930A8' : 'currentColor'} />
          <circle cx="19" cy="20" r="1.55" fill={useColor ? '#6D4AFF' : 'currentColor'} />
        </>
      )}
    </svg>
  );
}

export function DicePrismStrip({
  className = '',
  size = 'sm',
  mono = false,
}: {
  className?: string;
  size?: 'xs' | 'sm';
  mono?: boolean;
}) {
  const faces: DiceFace[] = [6, 5];
  const iconCls = size === 'xs' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`} aria-hidden="true">
      {faces.map((f) => (
        <DiceMark key={f} pips={f} className={iconCls} colorful={!mono} mono={mono} />
      ))}
    </div>
  );
}
