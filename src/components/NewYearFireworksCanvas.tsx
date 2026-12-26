import { useEffect, useRef } from 'react';

type ShellType =
  | 'brocade'
  | 'kamuro'
  | 'chrysanthemum'
  | 'tricolor'
  | 'crossette'
  | 'lotus'
  | 'crackle';

type Rgb = readonly [number, number, number];

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  wobblePhase: number;
  wobbleAmp: number;
  shellType: ShellType;
  color: string;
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
  crackleAt: number;
  splitAt: number;
  tx: number[];
  ty: number[];
  isSub: boolean;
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
}

type GlowKey = 'gold' | 'rose' | 'crimson' | 'emerald';

const SHELL_SEQUENCE: ShellType[] = [
  'kamuro',
  'lotus',
  'chrysanthemum',
  'tricolor',
  'brocade',
  'crossette',
  'crackle',
];

function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbMix(a: Rgb, b: Rgb, t: number): string {
  const r = (a[0] + (b[0] - a[0]) * t) | 0;
  const g = (a[1] + (b[1] - a[1]) * t) | 0;
  const bl = (a[2] + (b[2] - a[2]) * t) | 0;
  return `rgb(${r},${g},${bl})`;
}

/** Pre-rendered radial glow sprites (created once, zero createRadialGradient per frame). */
function createGlowSprite(innerHex: string): HTMLCanvasElement {
  const size = 128;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const c = off.getContext('2d');
  if (!c) return off;
  const half = size / 2;
  const g = c.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, innerHex);
  g.addColorStop(0.35, `${innerHex}99`);
  g.addColorStop(0.7, `${innerHex}24`);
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

const RGB_WHITE: Rgb = [255, 255, 255];
const RGB_WARM_WHITE: Rgb = [255, 251, 232];
const RGB_ROSE_WHITE: Rgb = [255, 247, 250];
const RGB_CRIMSON_HOT: Rgb = [255, 245, 245];
const RGB_NAVY_HOT: Rgb = [229, 238, 255];

/**
 * Optimized Hyper-Realistic Canvas 2D Chao Phraya Countdown Fireworks Engine.
 * - Pre-parsed RGB tuples (zero hex regex/parseInt allocations per frame)
 * - Pre-rendered radial glow sprites (zero createRadialGradient per frame)
 * - Swap-remove particle pools with strict memory caps
 * - Zero ctx.save()/restore() inside particle loops
 * - Tracked & cleared timeouts on unmount (zero leaks)
 * - Smart resize handling ignoring mobile URL-bar jitter
 */
export function NewYearFireworksCanvas() {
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
      gold: createGlowSprite('#FFE49A'),
      rose: createGlowSprite('#F69DB5'),
      crimson: createGlowSprite('#EC5366'),
      emerald: createGlowSprite('#4CC4AF'),
    };

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 1.75);
    let rafId = 0;
    let resizeTimer: number | null = null;
    let lastTime = performance.now();
    let launchCooldown = 0.6;
    let salvoCounter = 0;
    let running = document.visibilityState === 'visible';
    let dark = document.documentElement.classList.contains('dark');
    let disposed = false;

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
      width = window.innerWidth;
      height = window.innerHeight;
      const hwThreads = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
      const maxDpr = width < 640 ? 1 : hwThreads <= 4 ? 1 : 1.25;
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
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      // Ignore tiny mobile browser address-bar height jitter while scrolling
      if (nextW === width && Math.abs(nextH - height) < 48) return;
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        if (!disposed) applySize();
      }, 120);
    };

    const darkObserver = new MutationObserver(() => {
      dark = document.documentElement.classList.contains('dark');
    });
    darkObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    const getMaxSparks = () => (width < 640 ? 340 : 680);

    const pushReflection = (x: number, spriteKey: GlowKey, strength: number) => {
      if (reflections.length >= 8) reflections.shift();
      reflections.push({
        x,
        width: 110 + Math.random() * 130,
        alpha: strength,
        spriteKey,
      });
    };

    const spawnSmokeRing = (x: number, y: number, spriteKey: GlowKey, count: number) => {
      for (let i = 0; i < count; i++) {
        if (smokes.length >= 26) break;
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 0.35 + Math.random() * 0.6;
        smokes.push({
          x: x + Math.cos(a) * 14,
          y: y + Math.sin(a) * 14,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 0.14,
          radius: 20 + Math.random() * 24,
          alpha: dark ? 0.085 : 0.04,
          spriteKey,
        });
      }
    };

    const spawnBurst = (x: number, y: number, shellType: ShellType) => {
      const isMobile = width < 640;
      const scale = isMobile ? 0.64 : 0.96;
      const maxSparks = getMaxSparks();

      const spriteKey: GlowKey =
        shellType === 'lotus' ? 'rose' : shellType === 'tricolor' ? 'crimson' : 'gold';

      if (flashes.length >= 10) flashes.shift();
      flashes.push({
        x,
        y,
        radius: 10,
        maxRadius: isMobile ? 112 : 196,
        alpha: dark ? 0.48 : 0.24,
        spriteKey,
      });
      pushReflection(x, spriteKey, dark ? 0.24 : 0.11);
      spawnSmokeRing(x, y, spriteKey, isMobile ? 4 : 6);

      const addSpark = (s: Omit<Spark, 'age' | 'tx' | 'ty'>) => {
        if (sparks.length >= maxSparks) return;
        sparks.push({ ...s, age: 0, tx: [], ty: [] });
      };

      if (shellType === 'tricolor') {
        const rings: Array<{ count: number; speed: number; hot: Rgb; mid: Rgb; cool: Rgb }> = [
          {
            count: Math.round(48 * scale),
            speed: 4.1 * scale,
            hot: RGB_CRIMSON_HOT,
            mid: hexToRgb(dark ? '#EF3B4F' : '#B91C2C'),
            cool: [123, 17, 32],
          },
          {
            count: Math.round(38 * scale),
            speed: 2.9 * scale,
            hot: RGB_WHITE,
            mid: hexToRgb(dark ? '#FFF9EE' : '#E2D4B7'),
            cool: [182, 168, 145],
          },
          {
            count: Math.round(30 * scale),
            speed: 1.85 * scale,
            hot: RGB_NAVY_HOT,
            mid: hexToRgb(dark ? '#4F7CFF' : '#1E3A8A'),
            cool: [16, 32, 79],
          },
        ];
        for (const ring of rings) {
          for (let i = 0; i < ring.count; i++) {
            const a = (i / ring.count) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
            const sp = ring.speed * (0.9 + Math.random() * 0.18);
            addSpark({
              x,
              y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              maxAge: 74 + Math.random() * 32,
              size: isMobile ? 1.9 : 2.3,
              gravity: 0.036,
              drag: 0.978,
              hot: ring.hot,
              mid: ring.mid,
              cool: ring.cool,
              strobe: i % 5 === 0,
              crackleAt: 0,
              splitAt: 0,
              isSub: false,
            });
          }
        }
        return;
      }

      if (shellType === 'kamuro') {
        const count = Math.round(80 * scale);
        const midRgb = hexToRgb(dark ? '#F6D373' : '#C3942D');
        const coolRgb = hexToRgb(dark ? '#A86E1D' : '#7D5112');
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
          const sp = (1.1 + Math.random() * 3.1) * scale;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            maxAge: 108 + Math.random() * 44,
            size: isMobile ? 1.7 : 2.05,
            gravity: 0.056,
            drag: 0.985,
            hot: RGB_WARM_WHITE,
            mid: midRgb,
            cool: coolRgb,
            strobe: i % 6 === 0,
            crackleAt: i % 10 === 0 ? 0.78 : 0,
            splitAt: 0,
            isSub: false,
          });
        }
        return;
      }

      if (shellType === 'brocade') {
        const count = Math.round(68 * scale);
        const midRgb = hexToRgb(dark ? '#F8DE8D' : '#C9962B');
        const coolRgb = hexToRgb(dark ? '#C07B23' : '#854E14');
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
          const sp = (2.1 + Math.random() * 2.15) * scale;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            maxAge: 90 + Math.random() * 40,
            size: isMobile ? 2.0 : 2.4,
            gravity: 0.044,
            drag: 0.981,
            hot: RGB_WHITE,
            mid: midRgb,
            cool: coolRgb,
            strobe: true,
            crackleAt: 0,
            splitAt: 0,
            isSub: false,
          });
        }
        return;
      }

      if (shellType === 'lotus') {
        const petals = 8;
        const perPetal = isMobile ? 7 : 10;
        const calyxMid = hexToRgb(dark ? '#4DC4AE' : '#1A6E61');
        const calyxCool: Rgb = [19, 74, 65];
        const petalMid = hexToRgb(dark ? '#F497B0' : '#C04E6D');
        const petalCool: Rgb = [125, 40, 66];
        for (let p = 0; p < petals; p++) {
          const baseA = (p / petals) * Math.PI * 2;
          for (let j = 0; j < perPetal; j++) {
            const spread = (j / perPetal - 0.5) * 0.34;
            const a = baseA + spread;
            const sp = (1.6 + Math.sin((j / perPetal) * Math.PI) * 2.45) * scale;
            const isCalyx = j === 0 || j === perPetal - 1;
            addSpark({
              x,
              y,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              maxAge: 80 + Math.random() * 28,
              size: isMobile ? 1.85 : 2.2,
              gravity: 0.032,
              drag: 0.978,
              hot: RGB_ROSE_WHITE,
              mid: isCalyx ? calyxMid : petalMid,
              cool: isCalyx ? calyxCool : petalCool,
              strobe: j % 3 === 0,
              crackleAt: 0,
              splitAt: 0,
              isSub: false,
            });
          }
        }
        const coreMid = hexToRgb(dark ? '#FBE08C' : '#C69329');
        const coreCool: Rgb = [154, 103, 25];
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * 1.15 * scale,
            vy: Math.sin(a) * 1.15 * scale,
            maxAge: 58 + Math.random() * 18,
            size: 2.05,
            gravity: 0.025,
            drag: 0.975,
            hot: RGB_WHITE,
            mid: coreMid,
            cool: coreCool,
            strobe: true,
            crackleAt: 0,
            splitAt: 0,
            isSub: false,
          });
        }
        return;
      }

      if (shellType === 'crossette') {
        const count = Math.round(12 * scale);
        const midRgb = hexToRgb(dark ? '#F7D77F' : '#C2902B');
        const coolRgb: Rgb = [157, 105, 27];
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
          const sp = (3.4 + Math.random() * 0.9) * scale;
          addSpark({
            x,
            y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            maxAge: 42 + Math.random() * 14,
            size: isMobile ? 2.4 : 2.9,
            gravity: 0.032,
            drag: 0.982,
            hot: RGB_WHITE,
            mid: midRgb,
            cool: coolRgb,
            strobe: false,
            crackleAt: 0,
            splitAt: 0.72,
            isSub: false,
          });
        }
        return;
      }

      // Chrysanthemum & Crackle
      const count = Math.round(64 * scale);
      const innerMid = hexToRgb(dark ? '#F39CB2' : '#BC4D6B');
      const innerCool: Rgb = [125, 39, 66];
      const outerMid = hexToRgb(dark ? '#F7DA88' : '#C3942C');
      const outerCool: Rgb = [138, 86, 22];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
        const inner = i % 3 === 0;
        const sp = (inner ? 1.7 + Math.random() * 0.9 : 2.8 + Math.random() * 1.45) * scale;
        addSpark({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          maxAge: 74 + Math.random() * 34,
          size: isMobile ? 1.85 : 2.2,
          gravity: 0.038,
          drag: 0.976,
          hot: RGB_WARM_WHITE,
          mid: inner ? innerMid : outerMid,
          cool: inner ? innerCool : outerCool,
          strobe: shellType === 'crackle' || i % 4 === 0,
          crackleAt: shellType === 'crackle' && i % 2 === 0 ? 0.68 + Math.random() * 0.2 : 0,
          splitAt: 0,
          isSub: false,
        });
      }
    };

    const launchRocket = (customX?: number, customTargetY?: number, forcedType?: ShellType) => {
      if (rockets.length >= 5) return;
      const sideBias =
        Math.random() < 0.45
          ? 0.08 + Math.random() * 0.26
          : Math.random() < 0.85
            ? 0.66 + Math.random() * 0.26
            : 0.36 + Math.random() * 0.28;
      const startX = customX ?? width * sideBias;
      const targetY = customTargetY ?? height * (0.11 + Math.random() * 0.26);
      const shellType = forcedType ?? SHELL_SEQUENCE[Math.floor(Math.random() * SHELL_SEQUENCE.length)];
      const speedY = -(8.4 + Math.random() * 2.8) * (height < 700 ? 0.84 : 1);
      rockets.push({
        x: startX,
        y: height + 12,
        vx: (Math.random() - 0.5) * 1.4,
        vy: speedY,
        targetY,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 0.16 + Math.random() * 0.24,
        shellType,
        color: dark ? '#FFE4A0' : '#B98723',
        tx: [],
        ty: [],
        emberCooldown: 0,
      });
    };

    // Grand opening triple salvo
    launchRocket(width * 0.17, height * 0.2, 'lotus');
    schedule(() => launchRocket(width * 0.5, height * 0.15, 'kamuro'), 280);
    schedule(() => launchRocket(width * 0.83, height * 0.19, 'tricolor'), 560);

    const onManualBurst = (ev: Event) => {
      const detail = (ev as CustomEvent<{ x?: number; y?: number }>).detail;
      const x = typeof detail?.x === 'number' ? detail.x : width * 0.5;
      const y = typeof detail?.y === 'number' ? detail.y : height * 0.2;
      spawnBurst(x, y, 'tricolor');
      schedule(() => spawnBurst(Math.max(80, x - 180), Math.max(75, y - 24), 'kamuro'), 160);
      schedule(() => spawnBurst(Math.min(width - 80, x + 180), Math.max(75, y - 16), 'lotus'), 320);
    };

    const tick = (now: number) => {
      if (!running || disposed) return;
      const dt = Math.min(0.045, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const step = dt * 60;
      const maxSparks = getMaxSparks();
      const maxTrail = width < 640 ? 5 : 7;

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);

      // Soft illuminated smoke puffs (cached sprite draw, zero gradient allocations)
      for (let i = smokes.length - 1; i >= 0; i--) {
        const sm = smokes[i];
        sm.x += sm.vx * step;
        sm.y += sm.vy * step;
        sm.radius += 0.35 * step;
        sm.alpha *= Math.pow(0.96, step);
        if (sm.alpha < 0.006) {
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
        if (salvoCounter % 4 === 0) {
          launchRocket(width * (0.14 + Math.random() * 0.14), height * (0.16 + Math.random() * 0.12), 'kamuro');
          schedule(() => {
            launchRocket(
              width * (0.72 + Math.random() * 0.14),
              height * (0.15 + Math.random() * 0.12),
              salvoCounter % 8 === 0 ? 'tricolor' : 'lotus'
            );
          }, 240);
        } else {
          launchRocket();
        }
        launchCooldown = width < 640 ? 1.7 + Math.random() * 1.2 : 1.05 + Math.random() * 1.0;
      }

      const useLighter = dark && (flashes.length > 0 || sparks.length > 0 || reflections.length > 0);
      if (useLighter) ctx.globalCompositeOperation = 'lighter';

      // Bottom Chao Phraya reflection pulses (cached radial sprite)
      for (let i = reflections.length - 1; i >= 0; i--) {
        const ref = reflections[i];
        ref.alpha *= Math.pow(0.94, step);
        if (ref.alpha < 0.008) {
          swapRemove(reflections, i);
          continue;
        }
        ctx.globalAlpha = ref.alpha;
        ctx.drawImage(sprites[ref.spriteKey], ref.x - ref.width, height - 76, ref.width * 2, 140);
      }

      // Burst bloom halos (cached radial sprite)
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.radius += (f.maxRadius - f.radius) * 0.16 * step;
        f.alpha *= Math.pow(0.86, step);
        if (f.alpha < 0.01) {
          swapRemove(flashes, i);
          continue;
        }
        ctx.globalAlpha = f.alpha * 0.65;
        const d = f.radius * 2;
        ctx.drawImage(sprites[f.spriteKey], f.x - f.radius, f.y - f.radius, d, d);
      }

      // Rising ballistic shells
      ctx.lineCap = 'round';
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.tx.push(r.x);
        r.ty.push(r.y);
        if (r.tx.length > 10) {
          r.tx.shift();
          r.ty.shift();
        }

        r.wobblePhase += 0.25 * step;
        r.x += (r.vx + Math.sin(r.wobblePhase) * r.wobbleAmp) * step;
        r.y += r.vy * step;
        r.vy += 0.068 * step;
        r.emberCooldown -= step;

        if (r.emberCooldown <= 0 && sparks.length < maxSparks) {
          r.emberCooldown = 2.0;
          sparks.push({
            x: r.x,
            y: r.y,
            vx: (Math.random() - 0.5) * 0.65,
            vy: 0.6 + Math.random() * 0.55,
            age: 0,
            maxAge: 20 + Math.random() * 10,
            size: 1.25,
            gravity: 0.028,
            drag: 0.96,
            hot: RGB_WARM_WHITE,
            mid: [230, 180, 82],
            cool: [150, 89, 24],
            strobe: false,
            crackleAt: 0,
            splitAt: 0,
            tx: [],
            ty: [],
            isSub: true,
          });
        }

        const tlen = r.tx.length;
        if (tlen > 1) {
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 2.0;
          ctx.globalAlpha = dark ? 0.68 : 0.45;
          ctx.beginPath();
          ctx.moveTo(r.tx[0], r.ty[0]);
          for (let j = 1; j < tlen; j++) ctx.lineTo(r.tx[j], r.ty[j]);
          ctx.stroke();
        }

        ctx.globalAlpha = dark ? 0.98 : 0.8;
        ctx.fillStyle = '#FFFDF2';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -0.8) {
          spawnBurst(r.x, r.y, r.shellType);
          swapRemove(rockets, i);
        }
      }

      // Sparks (no save/restore, pre-parsed RGB tuples, swap-remove)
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
          const midRgb = hexToRgb(dark ? '#F7DA88' : '#C2902B');
          for (let k = 0; k < 4; k++) {
            if (sparks.length >= maxSparks) break;
            const ka = (k * Math.PI) / 2 + Math.random() * 0.5;
            const ksp = 2.0 + Math.random() * 0.9;
            sparks.push({
              x: s.x,
              y: s.y,
              vx: Math.cos(ka) * ksp,
              vy: Math.sin(ka) * ksp,
              age: 0,
              maxAge: 42 + Math.random() * 16,
              size: 1.7,
              gravity: 0.044,
              drag: 0.976,
              hot: RGB_WHITE,
              mid: midRgb,
              cool: [152, 99, 26],
              strobe: true,
              crackleAt: 0,
              splitAt: 0,
              tx: [],
              ty: [],
              isSub: false,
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
              vx: Math.cos(ka) * 1.4,
              vy: Math.sin(ka) * 1.4,
              age: 0,
              maxAge: 14 + Math.random() * 8,
              size: 1.35,
              gravity: 0.02,
              drag: 0.94,
              hot: RGB_WHITE,
              mid: [255, 244, 200],
              cool: [229, 176, 76],
              strobe: true,
              crackleAt: 0,
              splitAt: 0,
              tx: [],
              ty: [],
              isSub: true,
            });
          }
        }

        const color =
          life < 0.22
            ? rgbMix(s.hot, s.mid, life / 0.22)
            : rgbMix(s.mid, s.cool, Math.min(1, (life - 0.22) / 0.78));

        const fade = life < 0.7 ? 1 - life * 0.35 : ((1 - life) / 0.3) * 0.75;
        const flicker = s.strobe ? 0.45 + 0.55 * Math.sin(now * 0.032 + i * 2.7) : 1;
        const drawAlpha = Math.max(0, Math.min(1, fade * flicker * (dark ? 0.88 : 0.62)));

        const tlen = s.tx.length;
        if (tlen > 1) {
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(0.8, s.size * (1 - life * 0.35) * 0.82);
          ctx.globalAlpha = drawAlpha * 0.5;
          ctx.beginPath();
          ctx.moveTo(s.tx[0], s.ty[0]);
          for (let j = 1; j < tlen; j++) ctx.lineTo(s.tx[j], s.ty[j]);
          ctx.stroke();
        }

        ctx.globalAlpha = drawAlpha;
        ctx.fillStyle = life < 0.16 ? '#FFFFFF' : color;
        const r = Math.max(0.85, s.size * (1 - life * 0.32));
        ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      running = document.visibilityState === 'visible';
      if (running) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      } else {
        window.cancelAnimationFrame(rafId);
      }
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pfd-ny-launch-burst', onManualBurst);
    document.addEventListener('visibilitychange', onVisibility);
    if (running) rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      running = false;
      window.cancelAnimationFrame(rafId);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      pendingTimeouts.forEach((id) => window.clearTimeout(id));
      pendingTimeouts.clear();
      darkObserver.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pfd-ny-launch-burst', onManualBurst);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-95 transform-gpu"
    />
  );
}
