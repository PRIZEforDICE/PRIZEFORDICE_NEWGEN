import { useEffect, useRef } from 'react';

type ShellType =
  | 'kamuro'
  | 'brocade'
  | 'peony'
  | 'lotus'
  | 'tricolor'
  | 'palm'
  | 'chrysanthemum';

type Rgb = readonly [number, number, number];
type GlowKey = 'gold' | 'champagne' | 'rose' | 'crimson' | 'sapphire';

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  wobblePhase: number;
  wobbleAmp: number;
  shellType: ShellType;
  tx: number[];
  ty: number[];
  emberCooldown: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
  gravity: number;
  drag: number;
  hot: Rgb;
  mid: Rgb;
  cool: Rgb;
  strobe: boolean;
  strobeFreq: number;
  strobePhase: number;
  crackleAt: number;
  splitAt: number;
  tx: number[];
  ty: number[];
  isSub: boolean;
  tailGlow: number;
}

interface FlashHalo {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  spriteKey: GlowKey;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  spriteKey: GlowKey;
}

interface WaterReflection {
  x: number;
  width: number;
  alpha: number;
  spriteKey: GlowKey;
  phase: number;
}

const SHELL_SEQUENCE: ShellType[] = [
  'kamuro',
  'brocade',
  'peony',
  'lotus',
  'tricolor',
  'palm',
  'chrysanthemum',
];

function rgbMix(a: Rgb, b: Rgb, t: number): string {
  const r = (a[0] + (b[0] - a[0]) * t) | 0;
  const g = (a[1] + (b[1] - a[1]) * t) | 0;
  const bl = (a[2] + (b[2] - a[2]) * t) | 0;
  return `rgb(${r},${g},${bl})`;
}

/** Pre-rendered soft multi-stop optical glow sprite (zero per-frame gradient allocations). */
function createGlowSprite(inner: string, mid: string, outer: string): HTMLCanvasElement {
  const size = 128;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const c = off.getContext('2d');
  if (!c) return off;
  const half = size / 2;
  const g = c.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, inner);
  g.addColorStop(0.2, mid);
  g.addColorStop(0.56, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  return off;
}

function swapRemove<T>(arr: T[], i: number) {
  const last = arr.length - 1;
  if (i !== last) arr[i] = arr[last];
  arr.pop();
}

// Curated authentic pyrotechnic black-body color ramps
const HOT_WHITE: Rgb = [255, 253, 246];
const HOT_GOLD: Rgb = [255, 244, 206];
const GOLD_MID: Rgb = [248, 204, 102];
const GOLD_COOL: Rgb = [166, 98, 28];

const CHAMP_MID: Rgb = [252, 224, 152];
const CHAMP_COOL: Rgb = [148, 104, 52];

const ROSE_HOT: Rgb = [255, 238, 244];
const ROSE_MID: Rgb = [244, 134, 168];
const ROSE_COOL: Rgb = [142, 42, 76];

const CRIMSON_HOT: Rgb = [255, 226, 228];
const CRIMSON_MID: Rgb = [238, 66, 86];
const CRIMSON_COOL: Rgb = [122, 18, 36];

const SAPPHIRE_HOT: Rgb = [226, 240, 255];
const SAPPHIRE_MID: Rgb = [96, 154, 255];
const SAPPHIRE_COOL: Rgb = [24, 52, 128];

const EMERALD_MID: Rgb = [86, 214, 178];
const EMERALD_COOL: Rgb = [20, 92, 78];

export interface NewYearFireworksCanvasProps {
  /** Optional class override for positioning inside a specific container (default: fixed full-viewport background). */
  className?: string;
}

/**
 * Photorealistic Long-Exposure Chao Phraya River Fireworks Engine:
 * - Tapered two-pass luminous velocity streaks with incandescent star heads
 * - Authentic pyrotechnic shells: Golden Kamuro weeping willow, Brocade Crown,
 *   Peony, Thai Golden Lotus, Royal Tricolor, Golden Palm & Chrysanthemum
 * - Atmospheric sky flash + backlit drifting smoke haze
 * - Dynamic wave-rippled Chao Phraya River reflections mirroring bursts
 * - Interactive tap/click burst salvo via `pfd-ny-launch-burst` CustomEvent
 */
export function NewYearFireworksCanvas({ className }: NewYearFireworksCanvasProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const sprites: Record<GlowKey, HTMLCanvasElement> = {
      gold: createGlowSprite('rgba(255,248,220,0.95)', 'rgba(248,202,94,0.52)', 'rgba(182,114,24,0.1)'),
      champagne: createGlowSprite('rgba(255,252,238,0.92)', 'rgba(242,214,142,0.46)', 'rgba(164,122,48,0.08)'),
      rose: createGlowSprite('rgba(255,238,244,0.9)', 'rgba(242,126,162,0.46)', 'rgba(148,46,82,0.08)'),
      crimson: createGlowSprite('rgba(255,228,232,0.9)', 'rgba(232,68,86,0.46)', 'rgba(130,22,40,0.08)'),
      sapphire: createGlowSprite('rgba(226,240,255,0.9)', 'rgba(92,150,255,0.44)', 'rgba(26,56,140,0.08)'),
    };

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = 1;
    let rafId = 0;
    let resizeTimer: number | null = null;
    let scrollResumeTimer: number | null = null;
    let isScrolling = false;
    let lastTime = performance.now();
    let lastDrawTime = 0;
    let launchCooldown = 0.7;
    let salvoCounter = 0;
    let running = document.visibilityState === 'visible';
    let inView = true;
    let dark = document.documentElement.classList.contains('dark');
    let disposed = false;
    const isContainedCanvas = Boolean(className);
    const minFrameMs = isContainedCanvas ? 16 : 33;

    const pendingTimeouts = new Set<number>();
    const schedule = (fn: () => void, ms: number) => {
      if (disposed) return;
      const id = window.setTimeout(() => {
        pendingTimeouts.delete(id);
        if (!disposed && running) fn();
      }, ms);
      pendingTimeouts.add(id);
    };

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const flashes: FlashHalo[] = [];
    const smokes: SmokePuff[] = [];
    const reflections: WaterReflection[] = [];

    const applySize = () => {
      const parent = canvas.parentElement;
      const rect = parent ? parent.getBoundingClientRect() : null;
      const isContained = Boolean(className && rect && rect.width > 0 && rect.height > 0);
      width = isContained ? Math.round(rect!.width) : window.innerWidth;
      height = isContained ? Math.round(rect!.height) : window.innerHeight;
      const hwThreads = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
      const maxDpr = !isContained ? 1 : width < 640 ? 1 : hwThreads <= 4 ? 1 : 1.25;
      const resolutionScale = width > 1600 ? 1600 / width : 1;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * resolutionScale;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    applySize();

    const onResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        if (!disposed) applySize();
      }, 140);
    };

    const darkObserver = new MutationObserver(() => {
      dark = document.documentElement.classList.contains('dark');
    });
    darkObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const getMaxSparks = () =>
      isContainedCanvas
        ? width < 640
          ? 220
          : 340
        : width < 640
          ? 150
          : 240;

    const pushReflection = (x: number, spriteKey: GlowKey, strength: number) => {
      if (reflections.length >= 10) reflections.shift();
      reflections.push({
        x,
        width: 90 + Math.random() * 140,
        alpha: strength,
        spriteKey,
        phase: Math.random() * Math.PI * 2,
      });
    };

    const spawnSmokeRing = (x: number, y: number, spriteKey: GlowKey, count: number) => {
      for (let i = 0; i < count; i++) {
        if (smokes.length >= 34) break;
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.45;
        const sp = 0.25 + Math.random() * 0.55;
        smokes.push({
          x: x + Math.cos(a) * 16,
          y: y + Math.sin(a) * 16,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 0.12,
          radius: 26 + Math.random() * 34,
          alpha: dark ? 0.13 : 0.055,
          spriteKey,
        });
      }
    };

    const spawnBurst = (x: number, y: number, shellType: ShellType, power = 1) => {
      const isMobile = width < 640;
      const scale = (isMobile ? 0.62 : 1.0) * power;
      const maxSparks = getMaxSparks();

      const spriteKey: GlowKey =
        shellType === 'lotus'
          ? 'rose'
          : shellType === 'tricolor'
            ? 'crimson'
            : shellType === 'peony'
              ? 'sapphire'
              : shellType === 'brocade'
                ? 'champagne'
                : 'gold';

      if (flashes.length >= 12) flashes.shift();
      flashes.push({
        x,
        y,
        radius: 12,
        maxRadius: (isMobile ? 130 : 240) * power,
        alpha: dark ? 0.64 : 0.3,
        spriteKey,
      });
      if (isContainedCanvas) {
        pushReflection(x, spriteKey, dark ? 0.36 : 0.16);
      }
      spawnSmokeRing(x, y, spriteKey, isMobile ? 4 : 6);

      const addSpark = (s: Omit<Spark, 'age' | 'tx' | 'ty'>) => {
        if (sparks.length >= maxSparks) return;
        sparks.push({ ...s, age: 0, tx: [], ty: [] });
      };

      if (shellType === 'kamuro') {
        // Long weeping golden willow waterfall — signature Bangkok countdown shell
        const count = Math.round(115 * scale);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
          const ringBoost = i % 3 === 0 ? 1.0 : 0.45 + Math.random() * 0.55;
          const sp = (1.1 + 3.4 * ringBoost) * scale;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 0.25,
            maxAge: 135 + Math.random() * 62,
            size: isMobile ? 1.65 : 2.15,
            gravity: 0.052,
            drag: 0.986,
            hot: HOT_GOLD,
            mid: GOLD_MID,
            cool: GOLD_COOL,
            strobe: i % 4 === 0,
            strobeFreq: 0.024 + Math.random() * 0.025,
            strobePhase: Math.random() * 6.28,
            crackleAt: i % 14 === 0 ? 0.78 : 0,
            splitAt: 0,
            isSub: false,
            tailGlow: 0.68,
          });
        }
        return;
      }

      if (shellType === 'brocade') {
        // Wide symmetrical antique-gold brocade crown with shimmering pearl tips
        const count = Math.round(92 * scale);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.06;
          const sp = (2.6 + Math.random() * 1.9) * scale;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            maxAge: 112 + Math.random() * 44,
            size: isMobile ? 1.9 : 2.4,
            gravity: 0.042,
            drag: 0.982,
            hot: HOT_WHITE,
            mid: CHAMP_MID,
            cool: CHAMP_COOL,
            strobe: true,
            strobeFreq: 0.03 + Math.random() * 0.02,
            strobePhase: Math.random() * 6.28,
            crackleAt: i % 9 === 0 ? 0.74 : 0,
            splitAt: 0,
            isSub: false,
            tailGlow: 0.72,
          });
        }
        // Bright inner pearl pistil ring
        const innerCount = Math.round(28 * scale);
        for (let i = 0; i < innerCount; i++) {
          const a = (i / innerCount) * Math.PI * 2;
          const sp = 1.35 * scale;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            maxAge: 70 + Math.random() * 20,
            size: 1.85,
            gravity: 0.028,
            drag: 0.978,
            hot: HOT_WHITE,
            mid: ROSE_MID,
            cool: ROSE_COOL,
            strobe: true,
            strobeFreq: 0.04,
            strobePhase: Math.random() * 6.28,
            crackleAt: 0,
            splitAt: 0,
            isSub: false,
            tailGlow: 0.48,
          });
        }
        return;
      }

      if (shellType === 'tricolor') {
        // Thai Royal Flag concentric triple rings (Red / White / Royal Blue)
        const rings: Array<{ count: number; speed: number; hot: Rgb; mid: Rgb; cool: Rgb }> = [
          { count: Math.round(52 * scale), speed: 4.15 * scale, hot: CRIMSON_HOT, mid: CRIMSON_MID, cool: CRIMSON_COOL },
          { count: Math.round(42 * scale), speed: 2.95 * scale, hot: HOT_WHITE, mid: [252, 248, 240], cool: [184, 174, 160] },
          { count: Math.round(34 * scale), speed: 1.9 * scale, hot: SAPPHIRE_HOT, mid: SAPPHIRE_MID, cool: SAPPHIRE_COOL },
        ];
        for (const ring of rings) {
          for (let i = 0; i < ring.count; i++) {
            const a = (i / ring.count) * Math.PI * 2 + (Math.random() - 0.5) * 0.09;
            const sp = ring.speed * (0.94 + Math.random() * 0.12);
            addSpark({
              x,
              y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              maxAge: 88 + Math.random() * 34,
              size: isMobile ? 1.85 : 2.35,
              gravity: 0.036,
              drag: 0.979,
              hot: ring.hot,
              mid: ring.mid,
              cool: ring.cool,
              strobe: i % 5 === 0,
              strobeFreq: 0.032,
              strobePhase: Math.random() * 6.28,
              crackleAt: 0,
              splitAt: 0,
              isSub: false,
              tailGlow: 0.58,
            });
          }
        }
        return;
      }

      if (shellType === 'lotus') {
        // Authentic sculpted 8-petal Thai golden lotus blossom
        const petals = 8;
        const perPetal = isMobile ? 8 : 11;
        for (let p = 0; p < petals; p++) {
          const baseA = (p / petals) * Math.PI * 2;
          for (let j = 0; j < perPetal; j++) {
            const spread = (j / perPetal - 0.5) * 0.34;
            const a = baseA + spread;
            const sp = (1.65 + Math.sin((j / perPetal) * Math.PI) * 2.55) * scale;
            const isEdge = j === 0 || j === perPetal - 1;
            addSpark({
              x,
              y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              maxAge: 92 + Math.random() * 32,
              size: isMobile ? 1.8 : 2.25,
              gravity: 0.032,
              drag: 0.979,
              hot: ROSE_HOT,
              mid: isEdge ? EMERALD_MID : ROSE_MID,
              cool: isEdge ? EMERALD_COOL : ROSE_COOL,
              strobe: j % 3 === 0,
              strobeFreq: 0.028,
              strobePhase: Math.random() * 6.28,
              crackleAt: 0,
              splitAt: 0,
              isSub: false,
              tailGlow: 0.56,
            });
          }
        }
        // Golden stamen center
        for (let i = 0; i < Math.round(18 * scale); i++) {
          const a = (i / Math.round(18 * scale)) * Math.PI * 2;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * 1.15 * scale,
            vy: Math.sin(a) * 1.15 * scale,
            maxAge: 68 + Math.random() * 22,
            size: 2.1,
            gravity: 0.024,
            drag: 0.976,
            hot: HOT_WHITE,
            mid: GOLD_MID,
            cool: GOLD_COOL,
            strobe: true,
            strobeFreq: 0.036,
            strobePhase: Math.random() * 6.28,
            crackleAt: 0,
            splitAt: 0,
            isSub: false,
            tailGlow: 0.52,
          });
        }
        return;
      }

      if (shellType === 'peony') {
        // Vibrant sapphire-blue outer peony + warm champagne gold heart
        const outer = Math.round(68 * scale);
        for (let i = 0; i < outer; i++) {
          const a = (i / outer) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
          const sp = (3.1 + Math.random() * 0.9) * scale;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            maxAge: 88 + Math.random() * 34,
            size: isMobile ? 1.9 : 2.35,
            gravity: 0.036,
            drag: 0.979,
            hot: SAPPHIRE_HOT,
            mid: SAPPHIRE_MID,
            cool: SAPPHIRE_COOL,
            strobe: i % 4 === 0,
            strobeFreq: 0.035,
            strobePhase: Math.random() * 6.28,
            crackleAt: 0,
            splitAt: 0,
            isSub: false,
            tailGlow: 0.6,
          });
        }
        const inner = Math.round(38 * scale);
        for (let i = 0; i < inner; i++) {
          const a = (i / inner) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
          const sp = (1.5 + Math.random() * 0.7) * scale;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            maxAge: 74 + Math.random() * 26,
            size: 1.95,
            gravity: 0.03,
            drag: 0.978,
            hot: HOT_WHITE,
            mid: CHAMP_MID,
            cool: GOLD_COOL,
            strobe: true,
            strobeFreq: 0.04,
            strobePhase: Math.random() * 6.28,
            crackleAt: 0,
            splitAt: 0,
            isSub: false,
            tailGlow: 0.55,
          });
        }
        return;
      }

      if (shellType === 'palm') {
        // Thick golden coconut-palm fronds splitting into crossettes
        const fronds = Math.round(11 * scale);
        for (let i = 0; i < fronds; i++) {
          const a = (i / fronds) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
          const sp = (3.4 + Math.random() * 1.1) * scale;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 0.25,
            maxAge: 52 + Math.random() * 16,
            size: isMobile ? 2.5 : 3.1,
            gravity: 0.038,
            drag: 0.984,
            hot: HOT_WHITE,
            mid: GOLD_MID,
            cool: GOLD_COOL,
            strobe: false,
            strobeFreq: 0.02,
            strobePhase: 0,
            crackleAt: 0,
            splitAt: 0.76,
            isSub: false,
            tailGlow: 0.85,
          });
        }
        return;
      }

      // Chrysanthemum with warm gold outer tips and crimson-gold core
      const count = Math.round(86 * scale);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
        const inner = i % 3 === 0;
        const sp = (inner ? 1.85 + Math.random() * 0.85 : 3.1 + Math.random() * 1.35) * scale;
        addSpark({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          maxAge: 94 + Math.random() * 38,
          size: isMobile ? 1.8 : 2.25,
          gravity: 0.039,
          drag: 0.979,
          hot: HOT_GOLD,
          mid: inner ? CRIMSON_MID : GOLD_MID,
          cool: inner ? CRIMSON_COOL : GOLD_COOL,
          strobe: i % 3 === 0,
          strobeFreq: 0.03 + Math.random() * 0.02,
          strobePhase: Math.random() * 6.28,
          crackleAt: i % 11 === 0 ? 0.72 + Math.random() * 0.16 : 0,
          splitAt: 0,
          isSub: false,
          tailGlow: 0.65,
        });
      }
    };

    const launchRocket = (customX?: number, customTargetY?: number, forcedType?: ShellType) => {
      if (rockets.length >= 6) return;
      const sideBias =
        Math.random() < 0.42
          ? 0.1 + Math.random() * 0.28
          : Math.random() < 0.84
            ? 0.62 + Math.random() * 0.28
            : 0.38 + Math.random() * 0.24;
      const startX = customX ?? width * sideBias;
      const targetY = customTargetY ?? height * (0.1 + Math.random() * 0.26);
      const shellType = forcedType ?? SHELL_SEQUENCE[Math.floor(Math.random() * SHELL_SEQUENCE.length)];
      const speedY = -(8.6 + Math.random() * 2.8) * (height < 600 ? 0.72 : 1);
      rockets.push({
        x: startX,
        y: height + 10,
        vx: (Math.random() - 0.5) * 1.15,
        vy: speedY,
        targetY,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.14 + Math.random() * 0.22,
        shellType,
        tx: [],
        ty: [],
        emberCooldown: 0,
      });
    };

    // Grand opening Bangkok riverfront triple salvo
    launchRocket(width * 0.2, height * 0.21, 'kamuro');
    schedule(() => launchRocket(width * 0.5, height * 0.15, 'brocade'), 220);
    schedule(() => launchRocket(width * 0.8, height * 0.2, 'lotus'), 480);

    const onManualBurst = (ev: Event) => {
      const detail = (ev as CustomEvent<{ x?: number; y?: number }>).detail;
      const rect = canvas.getBoundingClientRect();
      const x =
        typeof detail?.x === 'number'
          ? Math.max(40, Math.min(width - 40, detail.x - rect.left))
          : width * 0.5;
      const y =
        typeof detail?.y === 'number'
          ? Math.max(50, Math.min(height * 0.48, detail.y - rect.top))
          : height * 0.22;
      spawnBurst(x, y, 'brocade', 1.08);
      schedule(() => spawnBurst(Math.max(70, x - 170), Math.max(60, y - 20), 'kamuro', 0.94), 150);
      schedule(() => spawnBurst(Math.min(width - 70, x + 170), Math.max(60, y - 14), 'lotus', 0.94), 300);
    };

    const tick = (now: number) => {
      if (!running || !inView || disposed || isScrolling) {
        rafId = 0;
        return;
      }
      if (lastDrawTime > 0 && now - lastDrawTime < minFrameMs) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastDrawTime = now;
      const dt = Math.min(0.055, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;
      const step = dt * 60;
      const maxSparks = getMaxSparks();
      const maxTrail = width < 640 ? 5 : 7;

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);

      // Soft backlit illuminated smoke haze
      for (let i = smokes.length - 1; i >= 0; i--) {
        const sm = smokes[i];
        sm.x += sm.vx * step;
        sm.y += sm.vy * step;
        sm.radius += 0.42 * step;
        sm.alpha *= Math.pow(0.968, step);
        if (sm.alpha < 0.005) {
          swapRemove(smokes, i);
          continue;
        }
        ctx.globalAlpha = sm.alpha;
        const d = sm.radius * 2;
        ctx.drawImage(sprites[sm.spriteKey], sm.x - sm.radius, sm.y - sm.radius, d, d);
      }

      launchCooldown -= dt;
      if (launchCooldown <= 0) {
        salvoCounter += 1;
        if (salvoCounter % 3 === 0) {
          launchRocket(width * (0.14 + Math.random() * 0.16), height * (0.16 + Math.random() * 0.12), 'kamuro');
          schedule(() => {
            launchRocket(
              width * (0.7 + Math.random() * 0.16),
              height * (0.14 + Math.random() * 0.12),
              salvoCounter % 6 === 0 ? 'tricolor' : salvoCounter % 9 === 0 ? 'peony' : 'brocade'
            );
          }, 220);
        } else {
          launchRocket();
        }
        launchCooldown = isContainedCanvas
          ? width < 640
            ? 2.2 + Math.random() * 1.2
            : 1.6 + Math.random() * 1.0
          : width < 640
            ? 3.0 + Math.random() * 1.6
            : 2.4 + Math.random() * 1.4;
      }

      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';

      // Wave-rippled Chao Phraya River reflections mirroring burst positions & colors
      if (isContainedCanvas) {
        for (let i = reflections.length - 1; i >= 0; i--) {
          const ref = reflections[i];
          ref.alpha *= Math.pow(0.95, step);
          ref.phase += 0.065 * step;
          if (ref.alpha < 0.007) {
            swapRemove(reflections, i);
            continue;
          }
          ctx.globalAlpha = ref.alpha * 0.58;
          ctx.drawImage(sprites[ref.spriteKey], ref.x - ref.width, height - 96, ref.width * 2, 160);
          // Horizontal wave-broken specular glints
          ctx.globalAlpha = ref.alpha * 0.44;
          for (let row = 0; row < 4; row++) {
            const ry = height - 12 - row * 11;
            const rw = ref.width * (0.55 + (3 - row) * 0.25) * (0.78 + 0.22 * Math.sin(ref.phase + row * 1.4));
            const rx = ref.x + Math.sin(ref.phase * 1.3 + row * 2.1) * 14 - rw * 0.5;
            ctx.fillStyle = ref.spriteKey === 'rose' ? '#F8A9C2' : ref.spriteKey === 'sapphire' ? '#8CB8FF' : ref.spriteKey === 'crimson' ? '#F06A7C' : '#F8DA86';
            ctx.fillRect(rx, ry, rw, 1.8);
          }
        }
      }

      // Burst sky bloom halos
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.radius += (f.maxRadius - f.radius) * 0.14 * step;
        f.alpha *= Math.pow(0.88, step);
        if (f.alpha < 0.008) {
          swapRemove(flashes, i);
          continue;
        }
        ctx.globalAlpha = f.alpha * 0.72;
        const d = f.radius * 2;
        ctx.drawImage(sprites[f.spriteKey], f.x - f.radius, f.y - f.radius, d, d);
      }

      // Rising ballistic mortar shells with hot ember spark tails
      ctx.lineCap = 'round';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.tx.push(r.x);
        r.ty.push(r.y);
        if (r.tx.length > 14) {
          r.tx.shift();
          r.ty.shift();
        }

        r.wobblePhase += 0.24 * step;
        r.x += (r.vx + Math.sin(r.wobblePhase) * r.wobbleAmp) * step;
        r.y += r.vy * step;
        r.vy += 0.068 * step;
        r.emberCooldown -= step;

        if (r.emberCooldown <= 0 && sparks.length < maxSparks) {
          r.emberCooldown = 1.6;
          sparks.push({
            x: r.x,
            y: r.y,
            vx: (Math.random() - 0.5) * 0.55,
            vy: 0.7 + Math.random() * 0.65,
            age: 0,
            maxAge: 26 + Math.random() * 14,
            size: 1.35,
            gravity: 0.025,
            drag: 0.96,
            hot: HOT_GOLD,
            mid: GOLD_MID,
            cool: GOLD_COOL,
            strobe: true,
            strobeFreq: 0.045,
            strobePhase: Math.random() * 6.28,
            crackleAt: 0,
            splitAt: 0,
            tx: [],
            ty: [],
            isSub: true,
            tailGlow: 0.35,
          });
        }

        const tlen = r.tx.length;
        if (tlen > 1) {
          // Outer warm comet trail
          ctx.strokeStyle = dark ? '#F7D27A' : '#B98723';
          ctx.lineWidth = 3.2;
          ctx.globalAlpha = dark ? 0.26 : 0.16;
          ctx.beginPath();
          ctx.moveTo(r.tx[0], r.ty[0]);
          for (let j = 1; j < tlen; j++) ctx.lineTo(r.tx[j], r.ty[j]);
          ctx.stroke();

          // Crisp hot inner comet core
          ctx.strokeStyle = '#FFF7DC';
          ctx.lineWidth = 1.4;
          ctx.globalAlpha = dark ? 0.85 : 0.55;
          ctx.stroke();
        }

        ctx.globalAlpha = dark ? 1 : 0.85;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -0.8) {
          spawnBurst(r.x, r.y, r.shellType);
          swapRemove(rockets, i);
        }
      }

      // Sparks — two-pass silky tapered streaks + incandescent star heads
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += step;
        const life = s.age / s.maxAge;
        if (life >= 1 || s.y > height + 36) {
          swapRemove(sparks, i);
          continue;
        }

        if (!s.isSub) {
          s.tx.push(s.x);
          s.ty.push(s.y);
          if (s.tx.length > maxTrail) {
            s.tx.shift();
            s.ty.shift();
          }
        }

        const dragStep = Math.pow(s.drag, step);
        s.vx *= dragStep;
        s.vy *= dragStep;
        s.vy += s.gravity * step;
        s.x += s.vx * step;
        s.y += s.vy * step;

        if (s.splitAt > 0 && life >= s.splitAt) {
          s.splitAt = 0;
          for (let k = 0; k < 5; k++) {
            if (sparks.length >= maxSparks) break;
            const ka = (k * Math.PI * 2) / 5 + Math.random() * 0.4;
            const ksp = 2.0 + Math.random() * 1.1;
            sparks.push({
              x: s.x,
              y: s.y,
              vx: Math.cos(ka) * ksp,
              vy: Math.sin(ka) * ksp,
              age: 0,
              maxAge: 52 + Math.random() * 20,
              size: 1.85,
              gravity: 0.044,
              drag: 0.978,
              hot: HOT_WHITE,
              mid: GOLD_MID,
              cool: GOLD_COOL,
              strobe: true,
              strobeFreq: 0.038,
              strobePhase: Math.random() * 6.28,
              crackleAt: 0,
              splitAt: 0,
              tx: [],
              ty: [],
              isSub: false,
              tailGlow: 0.65,
            });
          }
          swapRemove(sparks, i);
          continue;
        }

        if (s.crackleAt > 0 && life >= s.crackleAt) {
          s.crackleAt = 0;
          for (let k = 0; k < 3; k++) {
            if (sparks.length >= maxSparks) break;
            const ka = Math.random() * Math.PI * 2;
            sparks.push({
              x: s.x,
              y: s.y,
              vx: Math.cos(ka) * 1.35,
              vy: Math.sin(ka) * 1.35,
              age: 0,
              maxAge: 16 + Math.random() * 10,
              size: 1.4,
              gravity: 0.022,
              drag: 0.94,
              hot: HOT_WHITE,
              mid: CHAMP_MID,
              cool: GOLD_COOL,
              strobe: true,
              strobeFreq: 0.055,
              strobePhase: Math.random() * 6.28,
              crackleAt: 0,
              splitAt: 0,
              tx: [],
              ty: [],
              isSub: true,
              tailGlow: 0.4,
            });
          }
        }

        const color =
          life < 0.24
            ? rgbMix(s.hot, s.mid, life / 0.24)
            : rgbMix(s.mid, s.cool, Math.min(1, (life - 0.24) / 0.76));

        const fade = life < 0.68 ? 1 - life * 0.28 : ((1 - life) / 0.32) * 0.8;
        const flicker = s.strobe
          ? 0.4 + 0.6 * Math.sin(now * s.strobeFreq + s.strobePhase)
          : 1;
        const drawAlpha = Math.max(0, Math.min(1, fade * flicker * (dark ? 0.94 : 0.62)));

        const tlen = s.tx.length;
        if (tlen > 1) {
          ctx.strokeStyle = color;
          if (sparks.length <= 140) {
            // Soft outer luminous halo streak (only when particle load is light)
            ctx.lineWidth = Math.max(1.2, s.size * (1 - life * 0.28) * 1.45);
            ctx.globalAlpha = drawAlpha * s.tailGlow * 0.32;
            ctx.beginPath();
            ctx.moveTo(s.tx[0], s.ty[0]);
            for (let j = 1; j < tlen; j++) ctx.lineTo(s.tx[j], s.ty[j]);
            ctx.stroke();
          }

          // Crisp core trailing filament
          const startIdx = sparks.length <= 140 ? Math.floor(tlen * 0.35) : 0;
          ctx.lineWidth = Math.max(0.85, s.size * (1 - life * 0.3) * 0.85);
          ctx.globalAlpha = drawAlpha * s.tailGlow * 0.8;
          ctx.beginPath();
          ctx.moveTo(s.tx[startIdx], s.ty[startIdx]);
          for (let j = startIdx + 1; j < tlen; j++) ctx.lineTo(s.tx[j], s.ty[j]);
          ctx.stroke();
        }

        // Round incandescent spark tip
        ctx.globalAlpha = drawAlpha;
        ctx.fillStyle = life < 0.2 ? '#FFFFFF' : color;
        const r = Math.max(0.85, s.size * (1 - life * 0.32));
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (running && inView && !disposed && !isScrolling && rafId === 0) {
        lastTime = performance.now();
        lastDrawTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      if (isContainedCanvas) return;
      isScrolling = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (scrollResumeTimer !== null) window.clearTimeout(scrollResumeTimer);
      scrollResumeTimer = window.setTimeout(() => {
        scrollResumeTimer = null;
        isScrolling = false;
        ensureLoop();
      }, 160);
    };

    const onVisibility = () => {
      running = document.visibilityState === 'visible';
      if (running) {
        ensureLoop();
      } else if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    let io: IntersectionObserver | null = null;
    if (isContainedCanvas && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
          if (inView) {
            ensureLoop();
          } else if (rafId !== 0) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { rootMargin: '180px 0px' }
      );
      io.observe(canvas);
    }

    window.addEventListener('resize', onResize, { passive: true });
    if (!isContainedCanvas) {
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    window.addEventListener('pfd-ny-launch-burst', onManualBurst);
    document.addEventListener('visibilitychange', onVisibility);
    ensureLoop();

    return () => {
      disposed = true;
      running = false;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      if (scrollResumeTimer !== null) window.clearTimeout(scrollResumeTimer);
      pendingTimeouts.forEach((id) => window.clearTimeout(id));
      pendingTimeouts.clear();
      io?.disconnect();
      darkObserver.disconnect();
      window.removeEventListener('resize', onResize);
      if (!isContainedCanvas) {
        window.removeEventListener('scroll', onScroll);
      }
      window.removeEventListener('pfd-ny-launch-burst', onManualBurst);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [className]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={
        className ?? 'pointer-events-none fixed inset-0 z-0 opacity-95 transform-gpu'
      }
    />
  );
}
