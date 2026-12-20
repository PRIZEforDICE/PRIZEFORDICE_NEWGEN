import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { resolveAppAssetUrl, resolveTrimmedLogoUrl } from '../../utils/assetUrl';
import { DICETUBE_LOGO_DARK, DICETUBE_LOGO_LIGHT } from '../constants';

const DICE_POSITIONS = [
  { top: '10%', left: '4%', size: 64, rotate: -14, delay: '0s', dur: '18s', pips: 6 },
  { top: '24%', right: '6%', size: 52, rotate: 18, delay: '-4s', dur: '22s', pips: 5 },
  { top: '58%', left: '8%', size: 44, rotate: 24, delay: '-8s', dur: '20s', pips: 3 },
  { top: '76%', right: '10%', size: 74, rotate: -18, delay: '-11s', dur: '24s', pips: 4 },
  { top: '86%', left: '36%', size: 48, rotate: 12, delay: '-2s', dur: '19s', pips: 2 },
];

const PIP_MAP: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[30, 30], [70, 70]],
  3: [[30, 30], [50, 50], [70, 70]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[30, 30], [70, 30], [50, 50], [30, 70], [70, 70]],
  6: [[30, 26], [70, 26], [30, 50], [70, 50], [30, 74], [70, 74]],
};

export function FloatingDiceBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
    >
      <style>{`
        @keyframes dicetube-float {
          0%, 100% { transform: translateY(0px) rotate(var(--dt-rot, 0deg)); }
          50% { transform: translateY(-16px) rotate(calc(var(--dt-rot, 0deg) + 7deg)); }
        }
        @keyframes dicetube-orb {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(18px, -22px, 0) scale(1.06); }
        }
        .dicetube-die {
          animation: dicetube-float var(--dt-dur, 20s) ease-in-out infinite;
          animation-delay: var(--dt-delay, 0s);
        }
        .dicetube-orb {
          animation: dicetube-orb var(--orb-dur, 22s) ease-in-out infinite;
          animation-delay: var(--orb-delay, 0s);
        }
        @media (prefers-reduced-motion: reduce) {
          .dicetube-die, .dicetube-orb { animation: none !important; }
          .dicetube-splash { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Ambient Liquid Glass Refraction Orbs (pure radial gradients) */}
      <div
        className="dicetube-orb absolute -top-32 -left-24 w-[38rem] h-[38rem] rounded-full opacity-75 dark:opacity-45"
        style={{
          ['--orb-dur' as string]: '26s',
          background:
            'radial-gradient(circle, rgba(167,139,250,0.42) 0%, rgba(196,181,253,0.18) 45%, transparent 72%)',
        }}
      />
      <div
        className="dicetube-orb absolute top-[14%] -right-28 w-[34rem] h-[34rem] rounded-full opacity-65 dark:opacity-35"
        style={{
          ['--orb-dur' as string]: '30s',
          ['--orb-delay' as string]: '-7s',
          background:
            'radial-gradient(circle, rgba(251,113,133,0.28) 0%, rgba(217,70,239,0.14) 46%, transparent 72%)',
        }}
      />
      <div
        className="dicetube-orb absolute bottom-[-8rem] left-[18%] w-[42rem] h-[42rem] rounded-full opacity-70 dark:opacity-38"
        style={{
          ['--orb-dur' as string]: '34s',
          ['--orb-delay' as string]: '-12s',
          background:
            'radial-gradient(circle, rgba(125,211,252,0.34) 0%, rgba(139,92,246,0.18) 48%, transparent 74%)',
        }}
      />

      {DICE_POSITIONS.map((d, idx) => (
        <svg
          key={idx}
          viewBox="0 0 100 100"
          width={d.size}
          height={d.size}
          className="dicetube-die absolute opacity-[0.06] dark:opacity-[0.05] text-purple-700 dark:text-purple-200"
          style={{
            top: d.top,
            left: d.left,
            right: d.right,
            ['--dt-rot' as string]: `${d.rotate}deg`,
            ['--dt-dur' as string]: d.dur,
            ['--dt-delay' as string]: d.delay,
          }}
        >
          <rect
            x="8"
            y="8"
            width="84"
            height="84"
            rx="22"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="4"
          />
          {(PIP_MAP[d.pips] || PIP_MAP[6]).map(([cx, cy], pIdx) => (
            <circle key={pIdx} cx={cx} cy={cy} r="7.5" fill="currentColor" />
          ))}
        </svg>
      ))}
    </div>
  );
}

export function IntroSplash({ isDark }: { isDark: boolean }) {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
      if (window.sessionStorage.getItem('dicetube:splash_seen') === '1') return false;
      return true;
    } catch {
      return false;
    }
  });
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    try {
      window.sessionStorage.setItem('dicetube:splash_seen', '1');
    } catch {
      // Ignore
    }
    const t1 = window.setTimeout(() => setFading(true), 460);
    const t2 = window.setTimeout(() => setVisible(false), 760);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`dicetube-splash fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${
        isDark
          ? 'bg-[radial-gradient(circle_at_top_left,#130f1e,#0d0b14_55%,#0b0912)]'
          : 'bg-[radial-gradient(circle_at_top_left,#faf8ff,#f1eaff_50%,#ebe2ff)]'
      }`}
    >
      <img
        src={resolveTrimmedLogoUrl(isDark ? DICETUBE_LOGO_DARK : DICETUBE_LOGO_LIGHT, 640)}
        alt="DICETUBE"
        onError={(e) => {
          const el = e.currentTarget;
          const direct = resolveAppAssetUrl(isDark ? DICETUBE_LOGO_DARK : DICETUBE_LOGO_LIGHT);
          if (el.dataset.fb !== '1' && direct && el.src !== direct) {
            el.dataset.fb = '1';
            el.src = direct;
          }
        }}
        className="h-12 sm:h-14 w-auto max-w-[260px] object-contain"
      />
      <div className="h-1 w-28 overflow-hidden rounded-full bg-purple-200/60 dark:bg-white/10">
        <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#FF0033] via-fuchsia-500 to-purple-600" />
      </div>
    </div>
  );
}

export function OfflineIndicator({
  isOnline,
  label,
}: {
  isOnline: boolean;
  label: string;
}) {
  if (isOnline) return null;
  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 left-4 right-4 sm:right-auto z-50 inline-flex items-center gap-2 rounded-full bg-amber-500/90 backdrop-blur-xl border border-white/40 px-4 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </div>
  );
}
