import { memo, useMemo, type MouseEvent } from 'react';
import { getThaiZodiac, toThaiNumerals } from '../utils/seasonalTheme';

function SparkStar({
  cx,
  cy,
  r,
  fill = '#F4D890',
  opacity = 0.94,
  delay = '0s',
}: {
  cx: number;
  cy: number;
  r: number;
  fill?: string;
  opacity?: number;
  delay?: string;
}) {
  const ir = r * 0.22;
  const d = `M${cx} ${cy - r} L${cx + ir} ${cy - ir} L${cx + r} ${cy} L${cx + ir} ${cy + ir} L${cx} ${cy + r} L${cx - ir} ${cy + ir} L${cx - r} ${cy} L${cx - ir} ${cy - ir} Z`;
  return (
    <path
      d={d}
      fill={fill}
      fillOpacity={opacity}
      className="pfd-star-twinkle"
      style={{ transformOrigin: `${cx}px ${cy}px`, animationDelay: delay }}
    />
  );
}

/** Deterministic PRNG so SVG foil needle layouts stay identical across renders & hydration. */
function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface TinselSwatch {
  base: string;
  mid: string;
  shine: string;
}

const TINSEL_SWATCHES: readonly TinselSwatch[] = [
  { base: '#9B6B06', mid: '#EAB308', shine: '#FFF4B8' }, // Metallic Gold
  { base: '#7B8798', mid: '#CBD5E1', shine: '#FFFFFF' }, // Metallic Silver
  { base: '#8B0F20', mid: '#E11D38', shine: '#FFB4BF' }, // Metallic Crimson
  { base: '#065F3A', mid: '#10B981', shine: '#9BF6D1' }, // Metallic Emerald
  { base: '#14328A', mid: '#2563EB', shine: '#A6C8FF' }, // Metallic Royal Blue
  { base: '#7E115A', mid: '#D9269A', shine: '#FFB3E4' }, // Metallic Magenta
];

interface FoilPathLayer {
  color: string;
  width: number;
  opacity: number;
  d: string;
}

/**
 * Generate dense radiating shiny foil fringe strands along a parametric curve,
 * batched into `<path>` layers grouped by color & sheen tier for silky 60fps performance.
 * Also builds color-matched plush core segments so the tinsel looks lush & full like real foil garland.
 */
function buildCurveTinsel(
  pointAt: (t: number) => { x: number; y: number },
  steps: number,
  strandsPerStep: number,
  radius: number,
  palette: readonly TinselSwatch[],
  seed: number,
  segmentColors?: number
): {
  coreLayers: FoilPathLayer[];
  layers: FoilPathLayer[];
  glints: Array<{ x: number; y: number; r: number }>;
} {
  const rand = seededRand(seed);
  const buckets = new Map<string, FoilPathLayer>();
  const coreBuckets = new Map<string, FoilPathLayer>();
  const glints: Array<{ x: number; y: number; r: number }> = [];

  const pushTo = (
    map: Map<string, FoilPathLayer>,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    width: number,
    opacity: number
  ) => {
    const key = `${color}|${width}|${opacity}`;
    let layer = map.get(key);
    if (!layer) {
      layer = { color, width, opacity, d: '' };
      map.set(key, layer);
    }
    layer.d += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  let prevP: { x: number; y: number } | null = null;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = pointAt(t);
    const swatchIdx = segmentColors
      ? Math.min(palette.length - 1, Math.floor(t * segmentColors))
      : Math.floor(i / 6) % palette.length;
    const sw = palette[swatchIdx];

    if (prevP) {
      // Plush color-matched foil ribbon base gives real tinsel volume (no dark wire look)
      pushTo(coreBuckets, prevP.x, prevP.y + 0.8, p.x, p.y + 0.8, sw.base, radius * 0.72, 0.42);
      pushTo(coreBuckets, prevP.x, prevP.y, p.x, p.y, sw.mid, radius * 0.44, 0.62);
    }
    prevP = p;

    for (let k = 0; k < strandsPerStep; k++) {
      const angle = rand() * Math.PI * 2;
      const len = radius * (0.46 + rand() * 0.68);
      const jitterX = (rand() - 0.5) * 4.2;
      const jitterY = (rand() - 0.5) * 4.2;
      const x1 = p.x + jitterX;
      const y1 = p.y + jitterY;
      // Subtle gravity droop gives authentic fluffy foil tinsel physics
      const x2 = x1 + Math.cos(angle) * len;
      const y2 = y1 + Math.sin(angle) * len + 1.4;
      const tier = rand();
      if (tier < 0.34) {
        pushTo(buckets, x1, y1, x2, y2, sw.base, 1.55, 0.9);
      } else if (tier < 0.74) {
        pushTo(buckets, x1, y1, x2, y2, sw.mid, 1.4, 0.94);
      } else {
        pushTo(buckets, x1, y1, x2, y2, sw.shine, 1.0, 0.98);
      }
    }

    if (i % 7 === 0) {
      glints.push({
        x: p.x + (rand() - 0.5) * radius * 0.9,
        y: p.y + (rand() - 0.5) * radius * 0.85,
        r: 1.9 + rand() * 1.4,
      });
    }
  }

  return {
    coreLayers: Array.from(coreBuckets.values()),
    layers: Array.from(buckets.values()),
    glints,
  };
}

/**
 * Draped multi-color metallic foil tinsel corner swag ("พู่สายรุ้งปีใหม่")
 * tucked cleanly along the outer top edges of the viewport.
 */
export const NewYearCornerAccent = memo(function NewYearCornerAccent({
  className = '',
  flipX = false,
}: {
  className?: string;
  flipX?: boolean;
}) {
  const { outer, inner } = useMemo(() => {
    const outerData = buildCurveTinsel(
      (t) => ({
        x: 4 + t * 224,
        y: 8 + Math.sin(t * Math.PI * 0.85) * 16 - t * 4,
      }),
      20,
      5,
      14,
      [TINSEL_SWATCHES[0], TINSEL_SWATCHES[1], TINSEL_SWATCHES[2], TINSEL_SWATCHES[3]],
      flipX ? 702 : 701,
      4
    );
    const innerData = buildCurveTinsel(
      (t) => ({
        x: 11 + Math.sin(t * 2.2) * 5 + Math.pow(t, 1.4) * 10,
        y: 10 + t * 148,
      }),
      14,
      4,
      13,
      [TINSEL_SWATCHES[0], TINSEL_SWATCHES[4], TINSEL_SWATCHES[5]],
      flipX ? 902 : 901,
      3
    );
    return { outer: outerData, inner: innerData };
  }, [flipX]);

  return (
    <svg
      viewBox="0 0 260 175"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-visible ${flipX ? '-scale-x-100' : ''} ${className}`}
    >
      {/* Draped vertical tinsel tail along outer margin */}
      <g fill="none" strokeLinecap="round">
        {inner.coreLayers.map((layer, idx) => (
          <path
            key={`ivc-${idx}`}
            d={layer.d}
            fill="none"
            stroke={layer.color}
            strokeWidth={layer.width}
            strokeOpacity={layer.opacity}
          />
        ))}
        {inner.layers.map((layer, idx) => (
          <path
            key={`iv-${idx}`}
            d={layer.d}
            fill="none"
            stroke={layer.color}
            strokeWidth={layer.width}
            strokeOpacity={layer.opacity}
          />
        ))}
      </g>

      {/* Main horizontal shimmering metallic tinsel swag */}
      <g fill="none" strokeLinecap="round">
        {outer.coreLayers.map((layer, idx) => (
          <path
            key={`ohc-${idx}`}
            d={layer.d}
            fill="none"
            stroke={layer.color}
            strokeWidth={layer.width}
            strokeOpacity={layer.opacity}
          />
        ))}
        {outer.layers.map((layer, idx) => (
          <path
            key={`oh-${idx}`}
            d={layer.d}
            fill="none"
            stroke={layer.color}
            strokeWidth={layer.width}
            strokeOpacity={layer.opacity}
          />
        ))}
      </g>

      {/* Specular foil glint sparkles */}
      {outer.glints.map((g, i) => (
        <SparkStar key={`og-${i}`} cx={g.x} cy={g.y} r={g.r * 2.1} fill="#FFFFFF" opacity={0.96} delay={`${(i * 0.45).toFixed(2)}s`} />
      ))}
    </svg>
  );
});

/**
 * Festive shimmering metallic foil tinsel garland ("สายรุ้ง / พู่ปีใหม่")
 * draped gracefully beneath the floating header and mobile app bar.
 */
export const NewYearLightsGarland = memo(function NewYearLightsGarland({
  compact = false,
  className = '',
}: {
  compact?: boolean;
  className?: string;
}) {
  const width = compact ? 380 : 1240;
  const height = compact ? 34 : 44;
  const loops = compact ? 2 : 6;
  const steps = compact ? 26 : 54;
  const data = useMemo(
    () =>
      buildCurveTinsel(
        (t) => ({
          x: 4 + t * (width - 8),
          y: 7 + Math.pow(Math.abs(Math.sin(t * Math.PI * loops)), 0.78) * (compact ? 11 : 16),
        }),
        steps,
        compact ? 4 : 5,
        compact ? 9.6 : 12.2,
        TINSEL_SWATCHES,
        compact ? 313 : 515,
        6
      ),
    [compact, loops, steps, width]
  );

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className={`w-full ${compact ? 'h-[28px]' : 'h-[38px]'} overflow-visible ${className}`}
    >
      {/* Color-matched plush foil body underneath the shiny needles */}
      <g fill="none" strokeLinecap="round">
        {data.coreLayers.map((layer, idx) => (
          <path
            key={`gc-${idx}`}
            d={layer.d}
            fill="none"
            stroke={layer.color}
            strokeWidth={layer.width}
            strokeOpacity={layer.opacity}
          />
        ))}
        {data.layers.map((layer, idx) => (
          <path
            key={`gs-${idx}`}
            d={layer.d}
            fill="none"
            stroke={layer.color}
            strokeWidth={layer.width}
            strokeOpacity={layer.opacity}
          />
        ))}
      </g>
      {data.glints.map((g, i) => (
        <SparkStar
          key={`gl-${i}`}
          cx={g.x}
          cy={g.y}
          r={(compact ? 2.8 : 3.8) + (i % 2) * 1.2}
          fill="#FFFFFF"
          opacity={0.96}
          delay={`${((i * 0.35) % 2.4).toFixed(2)}s`}
        />
      ))}
    </svg>
  );
});

/**
 * Swaying metallic foil tinsel tassel drop ("พู่สายรุ้งห้อย")
 * suspended beneath the outer edges of the floating navbar.
 */
export const NewYearHangingStar = memo(function NewYearHangingStar({
  variant = 'gold',
  stringLength = 20,
  delay = '0s',
}: {
  variant?: 'gold' | 'pearl' | 'rose';
  stringLength?: number;
  delay?: string;
}) {
  const { sw, totalH, top, layers } = useMemo(() => {
    const primary: TinselSwatch =
      variant === 'gold'
        ? TINSEL_SWATCHES[0]
        : variant === 'pearl'
          ? TINSEL_SWATCHES[1]
          : TINSEL_SWATCHES[5];
    const secondary: TinselSwatch =
      variant === 'gold'
        ? TINSEL_SWATCHES[2]
        : variant === 'pearl'
          ? TINSEL_SWATCHES[4]
          : TINSEL_SWATCHES[0];

    const h = stringLength + 50;
    const t = stringLength;
    const rand = seededRand(variant === 'gold' ? 11 : variant === 'pearl' ? 22 : 33);

    const buckets = new Map<string, FoilPathLayer>();
    for (let i = 0; i < 16; i++) {
      const spread = (i / 15 - 0.5) * 20;
      const len = 26 + rand() * 16;
      const active = i % 3 === 0 ? secondary : primary;
      const tier = rand();
      const color = tier < 0.32 ? active.base : tier < 0.74 ? active.mid : active.shine;
      const width = tier > 0.74 ? 1.2 : 1.75;
      const opacity = tier > 0.74 ? 0.98 : 0.92;
      const key = `${color}|${width}|${opacity}`;
      let layer = buckets.get(key);
      if (!layer) {
        layer = { color, width, opacity, d: '' };
        buckets.set(key, layer);
      }
      const x1 = 15 + spread * 0.24;
      const y1 = t + 5;
      const x2 = 15 + spread * 1.08;
      const y2 = t + 5 + len;
      layer.d += `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }
    return { sw: primary, totalH: h, top: t, layers: Array.from(buckets.values()) };
  }, [stringLength, variant]);

  return (
    <svg
      width="30"
      height={totalH}
      viewBox={`0 0 30 ${totalH}`}
      fill="none"
      aria-hidden="true"
      className="pfd-ornament-sway overflow-visible"
      style={{ transformOrigin: '15px 0px', animationDelay: delay }}
    >
      {/* Thin hanging foil cord */}
      <line x1="15" y1="0" x2="15" y2={top + 4} stroke={sw.mid} strokeWidth="1.25" />
      <circle cx="15" cy={top + 4} r="3.6" fill={sw.mid} stroke={sw.shine} strokeWidth="0.95" />
      {/* Fluffy metallic tinsel tassel fringes */}
      <g fill="none" strokeLinecap="round">
        {layers.map((layer, idx) => (
          <path
            key={idx}
            d={layer.d}
            fill="none"
            stroke={layer.color}
            strokeWidth={layer.width}
            strokeOpacity={layer.opacity}
          />
        ))}
      </g>
      <SparkStar cx={15} cy={top + 17} r={3.8} fill="#FFFFFF" opacity={0.96} delay={delay} />
    </svg>
  );
});

/**
 * Subtle Thai Lai Kanok starlight geometric accents flanking the live Canvas 2D fireworks.
 */
export const NewYearFireworksLayer = memo(function NewYearFireworksLayer() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <svg viewBox="0 0 48 48" width="48" height="48" fill="none" className="hidden lg:block absolute top-18 left-[7%] opacity-40 dark:opacity-55">
        <SparkStar cx={24} cy={24} r={12} fill="#F4D890" delay="0.3s" />
      </svg>
      <svg viewBox="0 0 40 40" width="40" height="40" fill="none" className="hidden lg:block absolute top-28 right-[8%] opacity-40 dark:opacity-55">
        <SparkStar cx={20} cy={20} r={10} fill="#E69FB2" delay="1.4s" />
      </svg>
    </div>
  );
});

/**
 * Real Wat Arun Ratchawararam (Temple of Dawn) Chao Phraya Horizon:
 * Uses the user-provided Wat Arun photograph feathered softly at the top edge
 * so it integrates naturally with both light and dark modes, with subtle lanterns
 * and right-aligned royal Thai typography kept clear of the temple spire.
 */
export function NewYearHorizon({
  targetYear = 2027,
  className = '',
}: {
  targetYear?: number;
  className?: string;
}) {
  const buddhistYearThai = toThaiNumerals(targetYear + 543);
  const zodiac = getThaiZodiac(targetYear);

  const handleLaunchOverTemple = (e: MouseEvent<HTMLDivElement>) => {
    window.dispatchEvent(
      new CustomEvent('pfd-ny-launch-burst', {
        detail: { x: e.clientX, y: Math.max(80, e.clientY - 60) },
      })
    );
  };

  return (
    <div
      onClick={handleLaunchOverTemple}
      title="แตะเพื่อจุดพลุฉลองปีใหม่"
      className={`group relative w-full h-[240px] sm:h-[380px] lg:h-[500px] xl:h-[560px] overflow-hidden select-none cursor-pointer bg-[#0B132B] ${className}`}
      style={{
        WebkitMaskImage:
          'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.45) 8%, rgba(0,0,0,0.92) 20%, #000 30%, #000 100%)',
        maskImage:
          'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.45) 8%, rgba(0,0,0,0.92) 20%, #000 30%, #000 100%)',
      }}
    >
      {/* User-provided real Wat Arun Ratchawararam photograph */}
      <img
        src="/assets/aistudio/image_bd9c6865.png"
        alt="วัดอรุณราชวราราม ริมแม่น้ำเจ้าพระยา"
        referrerPolicy="no-referrer"
        loading="eager"
        className="absolute inset-0 w-full h-full object-cover object-[50%_54%] scale-[1.01] transition-transform duration-700 group-hover:scale-[1.02]"
      />

      {/* Soft bottom feather blending seamlessly into the Footer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(11,14,24,0.16) 0%, rgba(11,14,24,0) 42%, rgba(11,14,24,0.12) 78%, rgba(14,17,28,0.58) 100%)',
        }}
      />

      {/* Subtle golden Yi Peng sky lanterns drifting high in the dusk sky */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 420"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="pointer-events-none absolute inset-0 z-10 w-full h-full"
      >
        {[
          { x: 160, y: 128, s: 0.9, d: '0s' },
          { x: 340, y: 92, s: 0.72, d: '-1.8s' },
          { x: 760, y: 108, s: 0.68, d: '-3.2s' },
          { x: 960, y: 94, s: 0.78, d: '-1.1s' },
          { x: 1210, y: 118, s: 0.85, d: '-2.5s' },
        ].map((l, i) => (
          <g
            key={i}
            className="pfd-ny-lantern-rise"
            style={{ animationDelay: l.d }}
            transform={`translate(${l.x} ${l.y}) scale(${l.s})`}
          >
            <circle cx="0" cy="0" r="14" fill="#F8D26E" fillOpacity="0.22" />
            <path
              d="M-5 -7 Q0 -10 5 -7 L4 5 Q0 7 -4 5 Z"
              fill="#FAE092"
              stroke="#B88322"
              strokeWidth="0.6"
            />
            <ellipse cx="0" cy="4.6" rx="2.6" ry="0.9" fill="#FFFDF4" />
          </g>
        ))}
      </svg>

      {/* Clean royal Thai typography crest floating on the open right sky (clear of left-center Wat Arun spire) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-14 sm:top-20 lg:top-24 right-5 sm:right-10 lg:right-16 z-20 text-right space-y-0.5 sm:space-y-1 max-w-md"
      >
        <p className="font-thai-royal text-[11px] sm:text-xs font-semibold tracking-[0.18em] text-[#FCE39A] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
          สวัสดีปีใหม่ · {zodiac.th}
        </p>
        <p className="font-thai-royal text-2xl sm:text-4xl lg:text-[46px] font-bold tracking-[0.06em] text-[#FFF6DC] leading-none drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] tabular-nums">
          พ.ศ. {buddhistYearThai}
        </p>
        <p className="text-[10.5px] sm:text-xs font-medium tracking-[0.14em] text-[#F2E9D8]/92 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
          วัดอรุณราชวราราม · แม่น้ำเจ้าพระยา
        </p>
      </div>
    </div>
  );
}
