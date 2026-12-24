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
    name: 'Holiday Crimson',
    hex: '#A52B35',
    softLight: 'bg-[#F8EAE6]',
    softDark: 'dark:bg-[#2B191C]',
    border: 'border-[#A52B35]/35',
    text: 'text-[#A52B35] dark:text-[#F0A0A8]',
    gradient: 'from-[#A52B35] to-[#C88B4E]',
  },
  2: {
    name: 'Pine Evergreen',
    hex: '#1F4234',
    softLight: 'bg-[#EBF2EE]',
    softDark: 'dark:bg-[#172B23]',
    border: 'border-[#1F4234]/35',
    text: 'text-[#1F4234] dark:text-[#96CBB3]',
    gradient: 'from-[#1F4234] to-[#2F6852]',
  },
  3: {
    name: 'Holly Berry',
    hex: '#9A2535',
    softLight: 'bg-[#F7E8EA]',
    softDark: 'dark:bg-[#2D181C]',
    border: 'border-[#9A2535]/35',
    text: 'text-[#9A2535] dark:text-[#EEA0AA]',
    gradient: 'from-[#9A2535] to-[#C9414C]',
  },
  4: {
    name: 'Antique Gold',
    hex: '#B49A65',
    softLight: 'bg-[#F8F1E2]',
    softDark: 'dark:bg-[#2B2418]',
    border: 'border-[#B49A65]/40',
    text: 'text-[#8F7035] dark:text-[#DEC084]',
    gradient: 'from-[#A68447] to-[#D4B77A]',
  },
  5: {
    name: 'Winter Fir',
    hex: '#285240',
    softLight: 'bg-[#EAF1EC]',
    softDark: 'dark:bg-[#162821]',
    border: 'border-[#285240]/35',
    text: 'text-[#244E3D] dark:text-[#94CEB6]',
    gradient: 'from-[#285240] to-[#B49A65]',
  },
  6: {
    name: 'Garnet Velvet',
    hex: '#842029',
    softLight: 'bg-[#F5EAE4]',
    softDark: 'dark:bg-[#28181A]',
    border: 'border-[#842029]/35',
    text: 'text-[#842029] dark:text-[#E8A5AB]',
    gradient: 'from-[#842029] to-[#A52B35]',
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
          <circle cx="9.2" cy="9.2" r="1.85" fill={useColor ? '#A52B35' : 'currentColor'} />
          <circle cx="18.8" cy="18.8" r="1.85" fill={useColor ? '#1F4234' : 'currentColor'} />
        </>
      )}
      {pips === 3 && (
        <>
          <circle cx="8.5" cy="8.5" r="1.7" fill={useColor ? '#1F4234' : 'currentColor'} />
          <circle cx="14" cy="14" r="2" fill={useColor ? '#B49A65' : 'currentColor'} />
          <circle cx="19.5" cy="19.5" r="1.7" fill={useColor ? '#A52B35' : 'currentColor'} />
        </>
      )}
      {pips === 4 && (
        <>
          <circle cx="9" cy="9" r="1.7" fill={useColor ? '#A52B35' : 'currentColor'} />
          <circle cx="19" cy="9" r="1.7" fill={useColor ? '#B49A65' : 'currentColor'} />
          <circle cx="9" cy="19" r="1.7" fill={useColor ? '#1F4234' : 'currentColor'} />
          <circle cx="19" cy="19" r="1.7" fill={useColor ? '#9A2535' : 'currentColor'} />
        </>
      )}
      {pips === 5 && (
        <>
          <circle cx="8.5" cy="8.5" r="1.6" fill={useColor ? '#A52B35' : 'currentColor'} />
          <circle cx="19.5" cy="8.5" r="1.6" fill={useColor ? '#1F4234' : 'currentColor'} />
          <circle cx="14" cy="14" r="1.95" fill={useColor ? '#B49A65' : 'currentColor'} />
          <circle cx="8.5" cy="19.5" r="1.6" fill={useColor ? '#1F4234' : 'currentColor'} />
          <circle cx="19.5" cy="19.5" r="1.6" fill={useColor ? '#A52B35' : 'currentColor'} />
        </>
      )}
      {pips === 6 && (
        <>
          <circle cx="9" cy="8" r="1.55" fill={useColor ? '#A52B35' : 'currentColor'} />
          <circle cx="19" cy="8" r="1.55" fill={useColor ? '#1F4234' : 'currentColor'} />
          <circle cx="9" cy="14" r="1.55" fill={useColor ? '#B49A65' : 'currentColor'} />
          <circle cx="19" cy="14" r="1.55" fill={useColor ? '#A52B35' : 'currentColor'} />
          <circle cx="9" cy="20" r="1.55" fill={useColor ? '#1F4234' : 'currentColor'} />
          <circle cx="19" cy="20" r="1.55" fill={useColor ? '#B49A65' : 'currentColor'} />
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
