import type { CSSProperties } from 'react';
import { useSeasonalTheme } from '../hooks/useSeasonalTheme';
import { NewYearFireworksCanvas } from './NewYearFireworksCanvas';
import { NewYearCornerAccent, NewYearFireworksLayer } from './NewYearIllustrations';
import { BotanicalPineCorner } from './WinterIllustrations';

function WireframeDiceSvg({
  className = '',
  pips = 5,
  primaryHex = '#A52B35',
  secondaryHex = '#1F4234',
  tertiaryHex = '#B49A65',
}: {
  className?: string;
  pips?: 1 | 3 | 5 | 6;
  primaryHex?: string;
  secondaryHex?: string;
  tertiaryHex?: string;
}) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
      <polygon points="60,8 106,34 60,60 14,34" fill={primaryHex} fillOpacity="0.08" />
      <polygon points="14,34 60,60 60,112 14,86" fill={secondaryHex} fillOpacity="0.07" />
      <polygon points="106,34 60,60 60,112 106,86" fill={tertiaryHex} fillOpacity="0.07" />
      <polygon
        points="60,8 106,34 106,86 60,112 14,86 14,34"
        stroke={primaryHex}
        strokeOpacity="0.4"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <polygon
        points="60,18 96,39 96,81 60,102 24,81 24,39"
        stroke={tertiaryHex}
        strokeOpacity="0.32"
        strokeWidth="0.9"
        strokeDasharray="3 3"
        strokeLinejoin="round"
      />
      <path
        d="M60 8V60M14 34L60 60M106 34L60 60M60 60V112"
        stroke={secondaryHex}
        strokeOpacity="0.32"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="34" r="3" fill={primaryHex} fillOpacity="0.68" />
      {pips >= 3 && (
        <>
          <circle cx="43" cy="34" r="2.3" fill={secondaryHex} fillOpacity="0.56" />
          <circle cx="77" cy="34" r="2.3" fill={tertiaryHex} fillOpacity="0.62" />
        </>
      )}
      {pips >= 5 && (
        <>
          <circle cx="60" cy="22" r="2.3" fill={tertiaryHex} fillOpacity="0.58" />
          <circle cx="60" cy="46" r="2.3" fill={secondaryHex} fillOpacity="0.58" />
        </>
      )}
      <circle cx="31" cy="58" r="2.4" fill={secondaryHex} fillOpacity="0.58" />
      <circle cx="43" cy="78" r="2.4" fill={primaryHex} fillOpacity="0.58" />
      {pips === 6 && <circle cx="37" cy="68" r="2.4" fill={tertiaryHex} fillOpacity="0.6" />}
      <circle cx="83" cy="68" r="2.6" fill={tertiaryHex} fillOpacity="0.64" />
      <circle cx="74" cy="80" r="2.2" fill={primaryHex} fillOpacity="0.5" />
      <circle cx="92" cy="56" r="2.2" fill={secondaryHex} fillOpacity="0.5" />
    </svg>
  );
}

function SnowflakeSvg({
  className = '',
  strokeHex = '#8DA8B5',
}: {
  className?: string;
  strokeHex?: string;
}) {
  return (
    <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <g stroke={strokeHex} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M40 6V74" />
        <path d="M10.5 23L69.5 57" />
        <path d="M69.5 23L10.5 57" />
        {/* Primary crisp crystalline chevrons */}
        <path d="M40 16L33 23M40 16L47 23" />
        <path d="M40 64L33 57M40 64L47 57" />
        <path d="M19 28L20 37.5M19 28L28.5 25" />
        <path d="M61 52L60 42.5M61 52L51.5 55" />
        <path d="M61 28L51.5 25M61 28L60 37.5" />
        <path d="M19 52L28.5 55M19 52L20 42.5" />
        {/* Inner hexagonal crystal lattice */}
        <polygon
          points="40,28 50.4,34 50.4,46 40,52 29.6,46 29.6,34"
          strokeOpacity="0.65"
          strokeWidth="1.1"
          fill={strokeHex}
          fillOpacity="0.08"
        />
        <circle cx="40" cy="40" r="3" fill={strokeHex} fillOpacity="0.45" />
      </g>
    </svg>
  );
}

/**
 * 24 layered GPU-only winter snow particles (12 on mobile) tuned for smooth
 * 60-120fps scrolling on both Warm Ivory and Midnight Pine themes.
 */
const SNOW_FLAKES: Array<{
  left: string;
  size: number;
  dur: string;
  delay: string;
  sway: string;
  op: number;
  kind: 'dot' | 'crystal' | 'spark';
  mobile?: boolean;
}> = [
  { left: '2%', size: 6, dur: '15s', delay: '-2s', sway: '22px', op: 0.78, kind: 'dot', mobile: true },
  { left: '6%', size: 14, dur: '22s', delay: '-11s', sway: '-20px', op: 0.68, kind: 'crystal', mobile: true },
  { left: '11%', size: 5, dur: '14s', delay: '-5s', sway: '16px', op: 0.8, kind: 'dot', mobile: true },
  { left: '16%', size: 6, dur: '18s', delay: '-14s', sway: '-22px', op: 0.72, kind: 'spark', mobile: true },
  { left: '21%', size: 13, dur: '24s', delay: '-8s', sway: '20px', op: 0.64, kind: 'crystal' },
  { left: '26%', size: 5, dur: '16s', delay: '-12s', sway: '-18px', op: 0.78, kind: 'dot', mobile: true },
  { left: '31%', size: 7, dur: '20s', delay: '-6s', sway: '20px', op: 0.7, kind: 'dot' },
  { left: '36%', size: 13, dur: '23s', delay: '-3s', sway: '-22px', op: 0.64, kind: 'crystal', mobile: true },
  { left: '41%', size: 5, dur: '15s', delay: '-13s', sway: '18px', op: 0.78, kind: 'dot' },
  { left: '46%', size: 4, dur: '13s', delay: '-9s', sway: '-14px', op: 0.82, kind: 'spark', mobile: true },
  { left: '51%', size: 15, dur: '25s', delay: '-15s', sway: '24px', op: 0.62, kind: 'crystal' },
  { left: '56%', size: 6, dur: '17s', delay: '-2s', sway: '-18px', op: 0.76, kind: 'dot', mobile: true },
  { left: '61%', size: 5, dur: '14s', delay: '-7s', sway: '16px', op: 0.78, kind: 'dot' },
  { left: '65%', size: 14, dur: '24s', delay: '-10s', sway: '-24px', op: 0.66, kind: 'crystal', mobile: true },
  { left: '70%', size: 6, dur: '16s', delay: '-4s', sway: '18px', op: 0.74, kind: 'dot' },
  { left: '74%', size: 5, dur: '18s', delay: '-16s', sway: '-16px', op: 0.76, kind: 'spark', mobile: true },
  { left: '79%', size: 13, dur: '23s', delay: '-14s', sway: '20px', op: 0.64, kind: 'crystal' },
  { left: '83%', size: 5, dur: '15s', delay: '-7s', sway: '-18px', op: 0.76, kind: 'dot', mobile: true },
  { left: '87%', size: 7, dur: '19s', delay: '-18s', sway: '18px', op: 0.72, kind: 'dot' },
  { left: '91%', size: 13, dur: '22s', delay: '-12s', sway: '-20px', op: 0.66, kind: 'crystal', mobile: true },
  { left: '95%', size: 5, dur: '14s', delay: '-5s', sway: '-16px', op: 0.8, kind: 'dot' },
  { left: '24%', size: 4, dur: '19s', delay: '-20s', sway: '15px', op: 0.68, kind: 'dot' },
  { left: '53%', size: 5, dur: '17s', delay: '-21s', sway: '18px', op: 0.72, kind: 'dot' },
  { left: '81%', size: 4, dur: '16s', delay: '-19s', sway: '-15px', op: 0.74, kind: 'dot' },
];

export function DiceBackgroundDecor() {
  const { isNewYear } = useSeasonalTheme();

  if (isNewYear) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transform-gpu [contain:strict]"
      >
        {/* Single-layer multi-radial Benjarong aura backdrop (Gold Leaf, Royal Crimson, Emerald Jade, Midnight Indigo) */}
        <div
          className="absolute inset-0 opacity-90 dark:opacity-72"
          style={{
            backgroundImage: [
              'radial-gradient(circle 420px at 8% 4%, rgba(226,188,100,0.28) 0%, rgba(246,232,200,0.14) 50%, transparent 78%)',
              'radial-gradient(circle 460px at 92% 6%, rgba(201,123,141,0.22) 0%, rgba(224,186,102,0.14) 52%, transparent 78%)',
              'radial-gradient(circle 340px at 74% 24%, rgba(30,91,82,0.18) 0%, rgba(201,160,68,0.1) 52%, transparent 78%)',
              'radial-gradient(circle 390px at 6% 42%, rgba(44,58,104,0.18) 0%, rgba(220,185,104,0.12) 50%, transparent 78%)',
              'radial-gradient(circle 360px at 86% 60%, rgba(214,174,88,0.22) 0%, rgba(196,112,134,0.12) 52%, transparent 78%)',
              'radial-gradient(circle 480px at 42% 98%, rgba(38,52,96,0.22) 0%, rgba(224,188,102,0.14) 50%, rgba(158,36,54,0.1) 72%, transparent 82%)',
            ].join(', '),
          }}
        />

        {/* Traditional Thai silk Lai Prachamyam / Phum Khao Bin diamond lattice */}
        <div className="pfd-ny-thai-lattice absolute inset-0 opacity-[0.65] dark:opacity-[0.55]" />

        {/* Gilded gala frame vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_72px_rgba(202,162,74,0.16)] dark:shadow-[inset_0_0_88px_rgba(232,198,116,0.12)]"
        />

        {/* Four-corner gilded starburst laurel accents */}
        <NewYearCornerAccent className="hidden sm:block absolute -top-2 -left-2 w-48 lg:w-64 opacity-85 dark:opacity-80" />
        <NewYearCornerAccent className="hidden sm:block absolute -top-2 -right-2 w-48 lg:w-64 opacity-85 dark:opacity-80" flipX />
        <NewYearCornerAccent className="hidden xl:block absolute -bottom-2 -left-2 w-48 opacity-45 dark:opacity-45 -scale-y-100" />
        <NewYearCornerAccent className="hidden xl:block absolute -bottom-2 -right-2 w-48 opacity-45 dark:opacity-45 -scale-x-100 -scale-y-100" />

        {/* Ambient geometric starbursts + real-time ballistic Canvas 2D fireworks */}
        <NewYearFireworksLayer />
        <NewYearFireworksCanvas />

        {/* Layered GPU-only Falling Champagne Sparkles & Metallic Confetti */}
        <div className="absolute inset-0 overflow-hidden">
          {SNOW_FLAKES.map((flake, idx) => {
            const style = {
              left: flake.left,
              top: '-28px',
              '--snow-dur': flake.dur,
              '--snow-delay': flake.delay,
              '--snow-sway': flake.sway,
              '--snow-op': String(flake.op),
            } as CSSProperties;
            const visibilityCls = flake.mobile ? '' : 'hidden sm:block';

            if (flake.kind === 'crystal' || flake.kind === 'spark') {
              const starColor =
                idx % 3 === 0
                  ? 'text-[#C87B8F] dark:text-[#E8A5B5]'
                  : 'text-[#C59D42] dark:text-[#F6DFA2]';
              return (
                <span
                  key={idx}
                  style={style}
                  className={`pfd-ny-spark-drift ${visibilityCls} absolute ${starColor}`}
                >
                  <svg
                    width={flake.kind === 'crystal' ? flake.size : flake.size + 4}
                    height={flake.kind === 'crystal' ? flake.size : flake.size + 4}
                    viewBox="0 0 16 16"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M8 0L9.4 6.6L16 8L9.4 9.4L8 16L6.6 9.4L0 8L6.6 6.6Z" />
                  </svg>
                </span>
              );
            }

            const isGoldLeaf = idx % 3 === 0;
            const isEmerald = idx % 7 === 0;
            const confettiBg = isEmerald
              ? 'bg-[#1E5B52]/75 border border-[#E6C268]/40 dark:bg-[#2E8072]/75'
              : idx % 4 === 0
                ? 'bg-[#D66982]/85 dark:bg-[#E79EB0]/85'
                : isGoldLeaf
                  ? 'bg-[linear-gradient(135deg,#FFF4CC_0%,#D9AB44_55%,#9E6F1A_100%)]'
                  : 'bg-[#FFFDF5] border border-[#D4AE56]/50 dark:bg-[#FFF8E6]/90 dark:border-transparent';
            return (
              <span
                key={idx}
                style={{
                  ...style,
                  width: `${isGoldLeaf ? flake.size + 3 : flake.size + 1}px`,
                  height: `${isGoldLeaf ? flake.size + 2 : Math.max(4, flake.size - 1)}px`,
                }}
                className={`pfd-ny-spark-drift ${visibilityCls} absolute ${
                  isGoldLeaf ? 'rounded-[1px]' : 'rounded-[60%_40%_60%_40%]'
                } ${confettiBg}`}
              />
            );
          })}
        </div>

        {/* Benjarong Isometric Dice in Imperial Gold, Royal Crimson, Emerald Jade & Indigo */}
        <div className="hidden sm:block absolute top-28 right-[4%] opacity-72 dark:opacity-60 pfd-bg-float-a will-change-transform">
          <WireframeDiceSvg
            className="w-28 h-28 lg:w-32 lg:h-32"
            pips={5}
            primaryHex="#C9A044"
            secondaryHex="#9E2436"
            tertiaryHex="#1E5B52"
          />
        </div>

        <div className="hidden md:block absolute top-[50%] left-[2.5%] opacity-66 dark:opacity-56 pfd-bg-float-c will-change-transform">
          <WireframeDiceSvg
            className="w-24 h-24 lg:w-30 lg:h-30"
            pips={6}
            primaryHex="#1E5B52"
            secondaryHex="#C9A044"
            tertiaryHex="#9E2436"
          />
        </div>

        <div className="hidden lg:block absolute bottom-[14%] right-[5.5%] opacity-66 dark:opacity-56 pfd-bg-float-d will-change-transform">
          <WireframeDiceSvg
            className="w-24 h-24 lg:w-28 lg:h-28"
            pips={3}
            primaryHex="#9E2436"
            secondaryHex="#C9A044"
            tertiaryHex="#243052"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transform-gpu [contain:strict]"
    >
      {/* Cool frosted winter sky tint at top-left & crisp hearth crimson/gold at top-right */}
      <div
        className="absolute -top-44 -left-32 w-[720px] h-[660px] rounded-full opacity-95 dark:opacity-75"
        style={{
          background:
            'radial-gradient(circle, rgba(132,188,214,0.34) 0%, rgba(206,229,240,0.20) 46%, transparent 74%)',
        }}
      />
      <div
        className="absolute -top-40 -right-24 w-[800px] h-[740px] rounded-full opacity-95 dark:opacity-65"
        style={{
          background:
            'radial-gradient(circle, rgba(182,58,68,0.24) 0%, rgba(202,168,108,0.20) 46%, transparent 74%)',
        }}
      />

      {/* Mid-left Deep Pine Green Aura */}
      <div
        className="absolute top-[28%] -left-44 w-[700px] h-[660px] rounded-full opacity-90 dark:opacity-70"
        style={{
          background:
            'radial-gradient(circle, rgba(42,102,78,0.26) 0%, rgba(146,192,212,0.18) 46%, transparent 74%)',
        }}
      />

      {/* Mid-center Soft Frosted Mist & Hearth Gold Band */}
      <div
        className="absolute top-[52%] right-[12%] w-[640px] h-[540px] rounded-full opacity-90 dark:opacity-52"
        style={{
          background:
            'radial-gradient(circle, rgba(206,174,112,0.24) 0%, rgba(178,56,66,0.14) 48%, transparent 72%)',
        }}
      />

      {/* Bottom Evergreen & Winter Blue-Frost Aura */}
      <div
        className="absolute -bottom-44 left-[10%] w-[820px] h-[660px] rounded-full opacity-95 dark:opacity-70"
        style={{
          background:
            'radial-gradient(circle, rgba(42,100,78,0.26) 0%, rgba(146,190,210,0.20) 44%, rgba(178,56,66,0.14) 68%, transparent 78%)',
        }}
      />

      {/* Subtle Warm Gold & Frost Snow-Dot Matrix */}
      <div
        className="absolute inset-0 opacity-[0.42] dark:opacity-[0.24]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 178, 192, 0.34) 1.2px, transparent 1.2px), radial-gradient(rgba(180, 154, 101, 0.22) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
          backgroundPosition: '0 0, 21px 21px',
        }}
      />

      {/* Subtle frosted winter window edge glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_96px_rgba(160,189,204,0.28)] dark:shadow-[inset_0_0_110px_rgba(212,183,122,0.12)]"
      />

      {/* Hand-drawn Botanical Pine & Holly Berry Four-Corner Garlands */}
      <BotanicalPineCorner className="hidden sm:block absolute -top-3 -left-5 w-48 lg:w-64 opacity-85 dark:opacity-75" />
      <BotanicalPineCorner className="hidden sm:block absolute -top-3 -right-5 w-48 lg:w-64 opacity-85 dark:opacity-75" flipX />
      <BotanicalPineCorner className="hidden xl:block absolute -bottom-3 -left-5 w-48 opacity-45 dark:opacity-40 -scale-y-100" />
      <BotanicalPineCorner className="hidden xl:block absolute -bottom-3 -right-5 w-48 opacity-45 dark:opacity-40 -scale-x-100 -scale-y-100" />

      {/* Layered GPU-only Falling Snowflakes */}
      <div className="absolute inset-0 overflow-hidden">
        {SNOW_FLAKES.map((flake, idx) => {
          const style = {
            left: flake.left,
            top: '-28px',
            '--snow-dur': flake.dur,
            '--snow-delay': flake.delay,
            '--snow-sway': flake.sway,
            '--snow-op': String(flake.op),
          } as CSSProperties;
          const visibilityCls = flake.mobile ? '' : 'hidden sm:block';

          if (flake.kind === 'crystal') {
            return (
              <span
                key={idx}
                style={style}
                className={`pfd-xmas-snow-dot ${visibilityCls} absolute text-[#89A6B5] dark:text-[#EDF4F7]`}
              >
                <svg
                  width={flake.size}
                  height={flake.size}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2V22M3.3 7L20.7 17M20.7 7L3.3 17M12 5.5L9.5 8M12 5.5L14.5 8M12 18.5L9.5 16M12 18.5L14.5 16"
                    stroke="currentColor"
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            );
          }

          if (flake.kind === 'spark') {
            return (
              <span
                key={idx}
                style={style}
                className={`pfd-xmas-snow-dot ${visibilityCls} absolute text-[#B49A65] dark:text-[#F4E1B1]`}
              >
                <svg
                  width={flake.size + 4}
                  height={flake.size + 4}
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M8 0L9.2 6.8L16 8L9.2 9.2L8 16L6.8 9.2L0 8L6.8 6.8Z" />
                </svg>
              </span>
            );
          }

          return (
            <span
              key={idx}
              style={{
                ...style,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
              }}
              className={`pfd-xmas-snow-dot ${visibilityCls} absolute rounded-full bg-white/95 border border-[#9BB5C2]/40 dark:border-transparent dark:bg-[#F7F1E7]/90`}
            />
          );
        })}
      </div>

      {/* Festive Isometric Dice & Delicate Crystalline Snowflakes */}
      <div className="hidden sm:block absolute top-28 right-[4%] opacity-65 dark:opacity-50 pfd-bg-float-a will-change-transform">
        <WireframeDiceSvg
          className="w-28 h-28 lg:w-32 lg:h-32"
          pips={5}
          primaryHex="#A52B35"
          secondaryHex="#1F4234"
          tertiaryHex="#B49A65"
        />
      </div>

      <div className="hidden xl:block absolute top-[20%] left-[2.2%] opacity-60 dark:opacity-48 pfd-bg-float-b will-change-transform">
        <SnowflakeSvg className="w-20 h-20" strokeHex="#8CA8B5" />
      </div>

      <div className="hidden md:block absolute top-[50%] left-[2.5%] opacity-60 dark:opacity-50 pfd-bg-float-c will-change-transform">
        <WireframeDiceSvg
          className="w-24 h-24 lg:w-30 lg:h-30"
          pips={6}
          primaryHex="#1F4234"
          secondaryHex="#B49A65"
          tertiaryHex="#A52B35"
        />
      </div>

      <div className="hidden xl:block absolute top-[68%] left-[5.5%] opacity-55 dark:opacity-42 pfd-bg-float-e will-change-transform">
        <SnowflakeSvg className="w-16 h-16" strokeHex="#B49A65" />
      </div>

      <div className="hidden lg:block absolute bottom-[14%] right-[5.5%] opacity-60 dark:opacity-50 pfd-bg-float-d will-change-transform">
        <WireframeDiceSvg
          className="w-24 h-24 lg:w-28 lg:h-28"
          pips={3}
          primaryHex="#B49A65"
          secondaryHex="#A52B35"
          tertiaryHex="#1F4234"
        />
      </div>

      <div className="hidden xl:block absolute bottom-[30%] right-[2.2%] opacity-58 dark:opacity-48 pfd-bg-float-e will-change-transform">
        <SnowflakeSvg className="w-20 h-20" strokeHex="#8CA8B5" />
      </div>
    </div>
  );
}
