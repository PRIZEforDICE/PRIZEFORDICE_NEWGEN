import { motion, useScroll } from 'motion/react';
import {
  CSSProperties,
  Component,
  ErrorInfo,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { CURATED_EDITORIAL_IMAGES } from '../types';

export function SilkScrollProgress({ active = true }: { active?: boolean }) {
  const { scrollYProgress } = useScroll();

  if (!active) return null;
  return (
    <motion.div
      aria-hidden="true"
      data-scroll-progress="blog"
      style={{ scaleX: scrollYProgress, transformOrigin: 'left center' }}
      className="fixed top-0 inset-x-0 h-[2.5px] bg-gradient-to-r from-[#A52B35] via-[#C9A66B] to-[#A52B35] z-[70] pointer-events-none"
    />
  );
}

/**
 * Intentionally uses native 1:1 browser scrolling with zero wheel interception
 * so scrolling stays completely instant and lag-free on every device.
 */
export function useSilkyWheelScroll(_active = true) {
  // No-op: native scrolling eliminates wheel delay.
}

export class BlogErrorBoundary extends Component<
  { children: ReactNode; onReset?: () => void },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode; onReset?: () => void }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'เกิดข้อผิดพลาดในการแสดงผล' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[BlogTest ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white text-[#241C18] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[28px] border border-black/10 bg-[#FAFAFA] p-8 text-center">
            <p className="text-[11px] font-bold tracking-[0.22em] text-[#A52B35] uppercase mb-3">
              PRIZE FOR DICE · BLOG
            </p>
            <h1 className="text-xl font-bold mb-2">ไม่สามารถแสดงหน้านี้ได้ชั่วคราว</h1>
            <p className="text-sm text-[#52525B] mb-6 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onReset?.();
              }}
              className="px-6 py-2.5 rounded-full bg-[#241C18] text-white text-sm font-semibold hover:bg-[#A52B35] transition-colors cursor-pointer"
            >
              ลองโหลดใหม่อีกครั้ง
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function DiceBlockCursor({ active = true }: { active?: boolean }) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduceMotion) return;

    const root = document.documentElement;
    let rafId: number | null = null;
    let visible = false;
    let hovering = false;
    let pressed = false;
    let targetX = -120;
    let targetY = -120;
    let curX = -120;
    let curY = -120;
    let lastX = -120;
    let curTilt = 0;

    const isNativeCursorTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          'input, textarea, select, [contenteditable="true"], [contenteditable=""], iframe, video, audio'
        )
      );
    };

    const applyVisualState = () => {
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner) return;
      if (visible) {
        outer.style.opacity = '1';
        outer.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0) rotate(${curTilt.toFixed(1)}deg)`;
        const scale = pressed ? 0.84 : hovering ? 1.08 : 1;
        inner.style.transform = `scale(${scale})`;
      } else {
        outer.style.opacity = '0';
      }
    };

    const hideCursor = () => {
      if (!visible && !root.hasAttribute('data-dice-cursor')) return;
      visible = false;
      pressed = false;
      curTilt = 0;
      root.removeAttribute('data-dice-cursor');
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      applyVisualState();
    };

    const tick = () => {
      const dx = targetX - curX;
      const dy = targetY - curY;
      curX += dx * 0.28;
      curY += dy * 0.28;

      const velX = targetX - lastX;
      lastX = targetX;
      const targetTilt = Math.max(-18, Math.min(8, velX * 0.35));
      curTilt += (targetTilt - curTilt) * 0.22;

      applyVisualState();

      if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3 || Math.abs(curTilt) > 0.15) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        curX = targetX;
        curY = targetY;
        curTilt = 0;
        applyVisualState();
        rafId = null;
      }
    };

    const startLoop = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        hideCursor();
        return;
      }

      targetX = e.clientX;
      targetY = e.clientY;

      if (isNativeCursorTarget(e.target)) {
        curX = targetX;
        curY = targetY;
        lastX = targetX;
        hideCursor();
        return;
      }

      if (!visible) {
        // Snap immediately on first entry so cursor never flies in from (-120, -120)
        curX = targetX;
        curY = targetY;
        lastX = targetX;
        visible = true;
        root.setAttribute('data-dice-cursor', 'active');
      }

      const el = e.target instanceof Element ? e.target : null;
      hovering = Boolean(el?.closest('[data-blog-card-id], button, a, [role="button"]'));
      applyVisualState();
      startLoop();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        hideCursor();
        return;
      }
      if (isNativeCursorTarget(e.target)) {
        hideCursor();
        return;
      }
      pressed = true;
      applyVisualState();
    };

    const onPointerUp = () => {
      if (!pressed) return;
      pressed = false;
      applyVisualState();
    };

    const onMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) hideCursor();
    };

    const onVisibilityChange = () => {
      if (document.hidden) hideCursor();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', hideCursor, { passive: true });
    window.addEventListener('blur', hideCursor);
    document.addEventListener('mouseout', onMouseOut);
    document.addEventListener('mouseleave', hideCursor);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      hideCursor();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', hideCursor);
      window.removeEventListener('blur', hideCursor);
      document.removeEventListener('mouseout', onMouseOut);
      document.removeEventListener('mouseleave', hideCursor);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      ref={outerRef}
      aria-hidden="true"
      className="fixed top-0 left-0 pointer-events-none z-[9999] hidden lg:block opacity-0 will-change-transform"
      style={{ transform: 'translate3d(-120px, -120px, 0)' }}
    >
      <div
        ref={innerRef}
        className="w-[40px] h-[40px] -ml-[20px] -mt-[20px] rounded-[10px] bg-white/30 ring-1 ring-black/45 shadow-[0_4px_14px_rgba(0,0,0,0.22),inset_0_0_0_1.25px_rgba(255,255,255,0.85)] flex items-center justify-center will-change-transform"
      >
        <svg viewBox="0 0 36 36" className="w-[32px] h-[32px]" fill="none">
          <circle cx="10.5" cy="10.5" r="2.75" fill="rgba(255,255,255,0.92)" stroke="rgba(17,17,17,0.62)" strokeWidth="1" />
          <circle cx="25.5" cy="10.5" r="2.75" fill="rgba(255,255,255,0.92)" stroke="rgba(17,17,17,0.62)" strokeWidth="1" />
          <circle cx="18" cy="18" r="2.75" fill="rgba(255,255,255,0.92)" stroke="rgba(17,17,17,0.62)" strokeWidth="1" />
          <circle cx="10.5" cy="25.5" r="2.75" fill="rgba(255,255,255,0.92)" stroke="rgba(17,17,17,0.62)" strokeWidth="1" />
          <circle cx="25.5" cy="25.5" r="2.75" fill="rgba(255,255,255,0.92)" stroke="rgba(17,17,17,0.62)" strokeWidth="1" />
        </svg>
      </div>
    </div>
  );
}

export function SpinningPrismEmblem({
  variant = 'solid',
  reverse = false,
  className = '',
}: {
  variant?: 'solid' | 'outlined';
  reverse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center justify-center w-[0.46em] h-[0.46em] shrink-0 ${
        reverse ? 'animate-spin-slow-reverse' : 'animate-spin-slow'
      } ${className}`}
      aria-hidden="true"
    >
      {variant === 'solid' ? (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <rect
            x="14"
            y="14"
            width="36"
            height="36"
            rx="7"
            transform="rotate(45 32 32)"
            fill="#A52B35"
          />
          <circle cx="32" cy="32" r="4.5" fill="#FFFFFF" />
        </svg>
      ) : (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <rect
            x="14"
            y="14"
            width="36"
            height="36"
            rx="6"
            transform="rotate(45 32 32)"
            stroke="#F3E6C8"
            strokeWidth="2.9"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </span>
  );
}

const ALWAYS_PATH =
  'M 173.7 1.2 Q 175.4 0.0 179.6 0.5 Q 183.8 1.0 186.9 3.2 Q 190.0 5.3 190.5 38.9 Q 191.0 72.6 192.0 82.1 Q 193.0 91.7 195.2 97.8 Q 197.4 104.0 199.7 100.4 Q 202.0 96.8 204.0 88.7 Q 206.0 80.7 208.5 62.1 Q 211.0 43.6 211.0 25.5 Q 211.0 7.4 212.6 5.3 Q 214.2 3.1 219.4 3.1 Q 224.7 3.0 227.3 4.7 Q 230.0 6.3 231.0 38.9 Q 232.0 71.6 233.0 82.6 Q 234.0 93.7 235.7 98.8 Q 237.4 104.0 238.7 103.4 Q 240.0 102.8 243.0 95.2 Q 246.0 87.6 242.0 78.6 Q 238.0 69.7 237.5 58.1 Q 237.0 46.4 238.5 32.9 Q 240.0 19.3 243.1 11.2 Q 246.2 3.1 248.8 2.0 Q 251.4 1.0 256.1 2.0 Q 260.8 3.1 263.4 9.2 Q 266.0 15.3 265.0 30.9 Q 264.0 46.6 261.0 61.5 Q 258.0 76.4 258.7 79.2 Q 259.4 82.0 268.8 74.5 Q 278.2 67.0 287.6 63.9 Q 296.9 60.8 299.5 46.0 Q 302.0 31.2 304.1 26.7 Q 306.1 22.2 310.6 16.6 Q 315.2 11.1 323.2 7.1 Q 331.3 3.0 336.0 3.0 Q 340.7 3.0 345.3 4.6 Q 349.8 6.1 352.9 9.1 Q 355.9 12.2 357.5 16.3 Q 359.0 20.4 357.5 62.5 Q 356.0 104.6 357.7 108.3 Q 359.4 112.0 364.2 106.9 Q 369.0 101.8 374.5 88.7 Q 380.0 75.7 380.0 41.4 Q 380.1 7.2 383.9 5.6 Q 387.7 4.0 390.8 5.1 Q 393.8 6.1 395.9 8.7 Q 398.0 11.3 398.5 48.4 Q 399.0 85.6 400.5 92.7 Q 402.0 99.8 404.1 103.8 Q 406.1 107.8 407.8 108.9 Q 409.6 110.0 414.8 102.9 Q 420.0 95.8 423.5 83.7 Q 427.0 71.7 428.5 39.0 Q 430.0 6.2 433.7 4.6 Q 437.4 3.0 441.6 4.5 Q 445.8 6.1 446.9 7.3 Q 448.0 8.4 447.0 50.6 Q 446.0 92.8 452.0 87.3 Q 457.9 81.8 461.5 76.5 Q 465.2 71.1 468.9 71.1 Q 472.7 71.0 472.8 72.3 Q 473.0 73.6 459.5 88.9 Q 446.0 104.2 445.0 129.5 Q 444.0 154.7 442.5 161.2 Q 441.0 167.8 437.9 173.3 Q 434.9 178.8 428.3 183.9 Q 421.8 189.0 413.1 189.5 Q 404.4 190.0 401.3 187.9 Q 398.1 185.8 396.0 181.2 Q 394.0 176.6 394.0 170.5 Q 394.0 164.4 395.5 158.8 Q 397.0 153.2 402.6 144.2 Q 408.1 135.2 417.5 125.5 Q 426.9 115.8 426.9 111.0 Q 426.9 106.2 421.3 111.1 Q 415.8 116.0 411.2 117.0 Q 406.6 118.0 402.9 117.5 Q 399.3 117.0 395.7 115.4 Q 392.2 113.9 389.1 110.9 Q 386.1 107.8 384.0 100.0 Q 382.0 92.2 381.1 92.1 Q 380.3 92.0 376.1 102.4 Q 372.0 112.8 369.9 114.8 Q 367.8 116.9 365.2 118.0 Q 362.6 119.0 354.9 118.5 Q 347.2 118.0 343.7 115.4 Q 340.1 112.8 339.1 110.3 Q 338.0 107.7 337.3 87.3 Q 336.7 67.0 325.4 67.6 Q 314.1 68.2 312.5 88.4 Q 311.0 108.7 309.9 111.3 Q 308.9 113.8 303.8 117.4 Q 298.7 121.0 294.1 121.5 Q 289.4 122.0 285.8 121.0 Q 282.2 120.0 277.2 115.9 Q 272.1 111.8 269.6 104.8 Q 267.0 97.7 267.3 90.8 Q 267.6 84.0 261.3 86.6 Q 255.1 89.2 252.5 97.5 Q 250.0 105.8 245.4 109.9 Q 240.8 114.0 234.1 114.5 Q 227.4 115.0 224.3 113.5 Q 221.2 111.9 217.9 102.0 Q 214.6 92.0 213.8 95.9 Q 213.0 99.8 208.9 106.3 Q 204.8 112.9 201.2 114.5 Q 197.6 116.0 193.4 116.0 Q 189.3 116.0 185.7 114.4 Q 182.2 112.9 178.6 105.3 Q 175.0 97.7 173.5 84.6 Q 172.0 71.6 172.0 37.0 Q 172.0 2.4 173.7 1.2 Z M 499.8 2.0 Q 506.4 0.0 510.6 0.0 Q 514.7 0.0 519.7 2.0 Q 524.8 4.0 526.8 5.6 Q 528.9 7.2 530.9 11.2 Q 533.0 15.3 533.0 24.4 Q 533.0 33.6 530.5 42.4 Q 528.0 51.3 528.0 58.0 Q 528.0 64.8 523.6 65.4 Q 519.2 66.0 514.1 61.3 Q 509.0 56.7 512.0 41.6 Q 515.0 26.6 514.4 18.8 Q 513.8 11.0 508.5 12.6 Q 503.2 14.1 497.1 19.6 Q 491.1 25.2 487.6 31.2 Q 484.0 37.2 483.5 43.0 Q 483.0 48.7 487.1 57.3 Q 491.1 65.8 507.5 79.0 Q 523.9 92.2 525.0 97.4 Q 526.0 102.6 524.0 108.2 Q 521.9 113.8 518.4 117.4 Q 514.8 120.9 511.3 122.4 Q 507.7 124.0 500.1 124.5 Q 492.4 125.0 487.8 124.0 Q 483.2 123.0 477.2 118.9 Q 471.1 114.8 470.0 112.7 Q 469.0 110.6 469.0 103.9 Q 469.1 97.2 471.8 95.6 Q 474.4 94.0 480.1 95.0 Q 485.8 96.1 486.9 104.4 Q 488.0 112.8 491.2 114.9 Q 494.4 117.0 497.1 117.0 Q 499.8 117.0 503.3 113.9 Q 506.9 110.8 507.9 105.1 Q 509.0 99.3 504.9 94.2 Q 500.8 89.1 493.0 84.0 Q 485.2 78.9 478.1 71.9 Q 471.1 64.8 468.1 57.3 Q 465.0 49.7 465.0 43.1 Q 465.0 36.4 469.0 28.3 Q 473.1 20.2 477.6 15.6 Q 482.2 11.1 487.7 7.6 Q 493.2 4.0 499.8 2.0 Z M 56.3 7.0 Q 64.4 3.0 69.1 3.0 Q 73.7 3.0 78.2 4.5 Q 82.8 6.0 86.3 9.6 Q 89.9 13.2 90.9 16.2 Q 92.0 19.3 92.0 33.4 Q 92.0 47.6 90.5 61.0 Q 89.0 74.4 89.0 89.0 Q 89.0 103.6 90.0 107.2 Q 91.1 110.8 93.5 110.4 Q 95.8 109.9 98.4 106.8 Q 101.0 103.8 107.5 88.0 Q 114.1 72.2 117.5 71.7 Q 121.0 71.2 114.5 89.5 Q 108.0 107.8 105.4 111.8 Q 102.8 115.9 99.3 117.4 Q 95.7 119.0 90.0 119.0 Q 84.3 119.0 80.2 117.4 Q 76.2 115.9 74.6 114.3 Q 73.0 112.8 71.5 106.2 Q 70.0 99.6 70.5 83.4 Q 71.0 67.2 59.7 67.1 Q 48.4 67.0 47.2 83.3 Q 46.0 99.6 44.0 106.7 Q 41.9 113.8 39.8 115.9 Q 37.8 118.0 32.7 120.0 Q 27.7 122.0 21.5 121.0 Q 15.2 120.0 10.2 115.9 Q 5.1 111.8 3.1 106.8 Q 1.0 101.7 0.5 95.6 Q 0.0 89.4 1.0 84.8 Q 2.0 80.2 6.6 73.7 Q 11.2 67.1 15.7 65.1 Q 20.3 63.0 25.1 62.4 Q 29.9 61.8 31.5 50.1 Q 33.0 38.3 35.5 31.3 Q 38.0 24.2 43.1 17.7 Q 48.2 11.1 56.3 7.0 Z M 138.8 5.0 Q 142.4 4.0 151.6 6.0 Q 160.8 8.1 163.9 12.2 Q 167.0 16.2 167.0 20.9 Q 167.0 25.6 164.9 29.7 Q 162.8 33.9 160.6 33.9 Q 158.3 34.0 157.2 32.8 Q 156.0 31.7 156.0 26.0 Q 156.0 20.3 154.4 17.7 Q 152.9 15.2 151.5 14.6 Q 150.2 14.1 148.1 17.2 Q 146.0 20.3 144.0 37.9 Q 142.0 55.4 142.0 84.6 Q 142.0 113.7 156.8 114.3 Q 171.7 115.0 174.8 116.1 Q 177.8 117.1 178.9 119.4 Q 180.0 121.7 177.3 122.8 Q 174.6 124.0 156.0 123.5 Q 137.4 123.0 132.6 125.5 Q 127.7 128.0 124.0 128.0 Q 120.3 128.0 116.7 126.4 Q 113.2 124.9 112.6 123.2 Q 112.0 121.4 114.1 119.3 Q 116.2 117.1 119.6 115.8 Q 123.0 114.6 124.0 70.9 Q 125.0 27.3 128.1 18.7 Q 131.1 10.2 133.2 8.1 Q 135.2 6.0 138.8 5.0 Z M 255.3 21.3 Q 254.6 11.0 253.3 15.2 Q 252.0 19.4 252.7 33.7 Q 253.4 48.0 254.7 39.8 Q 256.0 31.6 255.3 21.3 Z M 72.8 12.2 Q 71.6 12.0 64.8 17.6 Q 58.1 23.2 54.6 29.7 Q 51.0 36.2 49.5 41.8 Q 48.0 47.4 48.1 54.2 Q 48.2 61.0 60.1 60.4 Q 72.0 59.8 73.0 36.1 Q 74.0 12.4 72.8 12.2 Z M 339.8 12.7 Q 338.6 12.0 333.3 15.6 Q 328.1 19.2 323.1 27.7 Q 318.0 36.2 316.0 45.8 Q 314.0 55.4 314.6 58.2 Q 315.2 61.0 327.1 60.4 Q 339.0 59.8 340.0 36.6 Q 341.0 13.4 339.8 12.7 Z M 295.3 71.8 Q 294.6 69.0 289.8 71.6 Q 285.1 74.2 281.6 82.2 Q 278.0 90.3 279.0 97.5 Q 280.0 104.8 283.2 109.4 Q 286.3 114.0 288.6 112.9 Q 290.9 111.8 292.4 106.8 Q 294.0 101.7 295.0 88.1 Q 296.0 74.6 295.3 71.8 Z M 27.3 70.2 Q 25.6 70.0 20.8 73.6 Q 16.1 77.2 13.5 84.3 Q 11.0 91.4 12.0 98.1 Q 13.0 104.8 16.2 109.4 Q 19.4 114.0 21.7 112.9 Q 23.9 111.8 25.5 107.2 Q 27.0 102.6 28.0 86.5 Q 29.0 70.4 27.3 70.2 Z M 426.3 139.3 Q 426.6 126.0 418.8 135.1 Q 411.1 144.2 407.6 152.7 Q 404.0 161.3 404.5 168.5 Q 405.0 175.8 408.7 179.4 Q 412.3 183.0 414.0 183.0 Q 415.8 183.0 417.3 181.4 Q 418.9 179.8 420.9 175.8 Q 423.0 171.7 424.5 162.1 Q 426.0 152.6 426.3 139.3 Z';

export function AlwaysWordmarkSvg({
  variant = 'solid',
  className = '',
}: {
  variant?: 'solid' | 'outlined';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 534 190"
      className={`inline-block w-[3.86em] h-[0.89em] shrink-0 align-baseline ${className}`}
      aria-label="ALWAYS"
    >
      <path
        d={ALWAYS_PATH}
        fillRule="evenodd"
        clipRule="evenodd"
        fill={variant === 'solid' ? '#241C18' : 'none'}
        stroke={variant === 'outlined' ? 'rgba(255,255,255,0.98)' : 'none'}
        strokeWidth={variant === 'outlined' ? 2.55 : 0}
        vectorEffect={variant === 'outlined' ? 'non-scaling-stroke' : undefined}
      />
    </svg>
  );
}

const DICE_PATHS = {
  d: 'M 14 38 L 208 38 C 324 38 372 132 372 296 C 372 460 324 559 208 559 L 14 559 Q 1 559 1 546 L 1 51 Q 1 38 14 38 Z M 115 152 L 115 446 L 208 446 C 248 446 268 392 268 296 C 268 200 248 152 208 152 Z',
  iDot: 'M 374 18 L 496 2 Q 506 1 506 11 L 506 108 L 375 162 Z',
  iStem: 'M 375 180 L 506 124 L 506 546 Q 506 559 494 559 L 384 559 Q 372 559 372 546 Z',
  c: 'M 514 152 L 752 10 Q 773 1 794 10 L 1025 150 Q 1033 156 1033 166 L 1033 246 Q 1033 256 1023 256 L 936 256 Q 926 256 926 246 L 926 206 L 773 118 L 604 214 L 604 384 L 773 480 L 926 392 L 926 352 Q 926 342 936 342 L 1023 342 Q 1033 342 1033 352 L 1033 432 Q 1033 442 1025 448 L 794 582 Q 773 591 752 582 L 514 444 Q 506 438 506 428 L 506 166 Q 506 158 514 152 Z',
  eTop: 'M 1044 38 L 1326 38 Q 1338 38 1338 50 L 1338 141 Q 1338 153 1326 153 L 1154 153 L 1154 238 Q 1154 248 1144 248 L 1044 248 Q 1033 248 1033 238 L 1033 50 Q 1033 38 1044 38 Z',
  eMid: 'M 1162 256 L 1283 256 Q 1293 256 1293 266 L 1293 328 Q 1293 338 1283 338 L 1162 338 Q 1152 338 1152 328 L 1152 266 Q 1152 256 1162 256 Z',
  eBot: 'M 1044 347 L 1144 347 Q 1154 347 1154 357 L 1154 446 L 1320 446 Q 1330 446 1330 456 L 1330 547 Q 1330 559 1318 559 L 1044 559 Q 1033 559 1033 547 L 1033 357 Q 1033 347 1044 347 Z',
};

export function DiceWordmarkSvg({
  variant = 'solid',
  className = '',
  solidColor = '#A52B35',
}: {
  variant?: 'solid' | 'outlined';
  className?: string;
  solidColor?: string;
}) {
  const fill = variant === 'solid' ? solidColor : 'none';
  const stroke = variant === 'outlined' ? 'rgba(255,255,255,0.98)' : 'none';
  const strokeWidth = variant === 'outlined' ? 4.2 : 0;
  const vectorEffect = variant === 'outlined' ? 'non-scaling-stroke' : undefined;

  return (
    <svg
      viewBox="0 0 1340 593"
      className={`inline-block w-[2.18em] h-[0.97em] shrink-0 align-baseline ${className}`}
      aria-label="DICE"
    >
      <path d={DICE_PATHS.d} fillRule="evenodd" fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={DICE_PATHS.iDot} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={DICE_PATHS.iStem} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={DICE_PATHS.c} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={DICE_PATHS.eTop} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={DICE_PATHS.eMid} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={DICE_PATHS.eBot} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
    </svg>
  );
}

// Custom geometric PRIZE wordmark built in the EXACT same visual grammar as DiceWordmarkSvg
// (sharing the slanted diagonal I and split-bar E straight from the DICE logo system).
const PRIZE_PATHS = {
  p: 'M 14 38 L 222 38 C 324 38 370 100 370 202 C 370 302 324 366 222 366 L 122 366 L 122 546 Q 122 559 109 559 L 14 559 Q 1 559 1 546 L 1 51 Q 1 38 14 38 Z M 122 146 L 122 258 L 214 258 C 248 258 264 238 264 202 C 264 166 248 146 214 146 Z',
  r: 'M 398 38 L 604 38 C 708 38 756 96 756 196 C 756 266 728 314 676 338 L 762 542 Q 767 559 750 559 L 642 559 Q 630 559 625 546 L 558 358 L 518 358 L 518 546 Q 518 559 505 559 L 398 559 Q 385 559 385 546 L 385 51 Q 385 38 398 38 Z M 518 146 L 518 250 L 600 250 C 634 250 650 232 650 198 C 650 164 634 146 600 146 Z',
  iDot: 'M 784 18 L 906 2 Q 916 1 916 11 L 916 108 L 785 162 Z',
  iStem: 'M 785 180 L 916 124 L 916 546 Q 916 559 904 559 L 794 559 Q 782 559 782 546 Z',
  z: 'M 950 38 L 1280 38 Q 1293 38 1293 51 L 1293 134 Q 1293 144 1285 154 L 1094 446 L 1280 446 Q 1293 446 1293 459 L 1293 546 Q 1293 559 1280 559 L 948 559 Q 935 559 935 546 L 935 462 Q 935 452 943 442 L 1134 150 L 950 150 Q 937 150 937 137 L 937 51 Q 937 38 950 38 Z',
  eTop: 'M 1326 38 L 1608 38 Q 1620 38 1620 50 L 1620 141 Q 1620 153 1608 153 L 1436 153 L 1436 238 Q 1436 248 1426 248 L 1326 248 Q 1315 248 1315 238 L 1315 50 Q 1315 38 1326 38 Z',
  eMid: 'M 1444 256 L 1565 256 Q 1575 256 1575 266 L 1575 328 Q 1575 338 1565 338 L 1444 338 Q 1434 338 1434 328 L 1434 266 Q 1434 256 1444 256 Z',
  eBot: 'M 1326 347 L 1426 347 Q 1436 347 1436 357 L 1436 446 L 1602 446 Q 1612 446 1612 456 L 1612 547 Q 1612 559 1600 559 L 1326 559 Q 1315 559 1315 547 L 1315 357 Q 1315 347 1326 347 Z',
};

export function PrizeWordmarkSvg({
  variant = 'solid',
  className = '',
  solidColor = '#A52B35',
}: {
  variant?: 'solid' | 'outlined';
  className?: string;
  solidColor?: string;
}) {
  const fill = variant === 'solid' ? solidColor : 'none';
  const stroke = variant === 'outlined' ? 'rgba(255,255,255,0.98)' : 'none';
  const strokeWidth = variant === 'outlined' ? 4.2 : 0;
  const vectorEffect = variant === 'outlined' ? 'non-scaling-stroke' : undefined;

  return (
    <svg
      viewBox="0 0 1622 593"
      className={`inline-block w-[2.68em] h-[0.97em] shrink-0 align-baseline ${className}`}
      aria-label="PRIZE"
    >
      <path d={PRIZE_PATHS.p} fillRule="evenodd" fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={PRIZE_PATHS.r} fillRule="evenodd" fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={PRIZE_PATHS.iDot} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={PRIZE_PATHS.iStem} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={PRIZE_PATHS.z} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={PRIZE_PATHS.eTop} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={PRIZE_PATHS.eMid} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={PRIZE_PATHS.eBot} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
    </svg>
  );
}

// Dice-inspired geometric vector wordmarks for ALWAYS and FOR sharing the exact
// 593-tall baseline/cap-height, chamfered/hexagonal geometry, and split-bar motif of DICE.
const ALWAYS_DICE_PATHS = {
  a: 'M 112 38 L 228 38 Q 240 38 244 50 L 336 546 Q 338 559 324 559 L 226 559 Q 215 559 212 546 L 196 446 L 144 446 L 128 546 Q 125 559 114 559 L 16 559 Q 2 559 4 546 L 96 50 Q 100 38 112 38 Z M 162 200 L 138 342 L 202 342 L 178 200 Z',
  lStem: 'M 382 38 L 478 38 Q 490 38 490 50 L 490 434 Q 490 446 478 446 L 382 446 Q 370 446 370 434 L 370 50 Q 370 38 382 38 Z',
  lBar: 'M 382 456 L 628 456 Q 640 456 640 468 L 640 547 Q 640 559 628 559 L 382 559 Q 370 559 370 547 L 370 468 Q 370 456 382 456 Z',
  w: 'M 672 38 L 768 38 Q 779 38 781 50 L 814 388 L 866 138 Q 869 126 881 126 L 915 126 Q 927 126 930 138 L 982 388 L 1015 50 Q 1017 38 1028 38 L 1124 38 Q 1136 38 1134 51 L 1054 547 Q 1052 559 1040 559 L 948 559 Q 936 559 934 547 L 898 342 L 862 547 Q 860 559 848 559 L 756 559 Q 744 559 742 547 L 662 51 Q 660 38 672 38 Z',
  a2: 'M 1274 38 L 1390 38 Q 1402 38 1406 50 L 1498 546 Q 1500 559 1486 559 L 1388 559 Q 1377 559 1374 546 L 1358 446 L 1306 446 L 1290 546 Q 1287 559 1276 559 L 1178 559 Q 1164 559 1166 546 L 1258 50 Q 1262 38 1274 38 Z M 1324 200 L 1300 342 L 1364 342 L 1340 200 Z',
  y: 'M 1532 38 L 1630 38 Q 1640 38 1644 48 L 1682 222 L 1720 48 Q 1724 38 1734 38 L 1832 38 Q 1844 38 1840 51 L 1738 348 L 1738 547 Q 1738 559 1726 559 L 1638 559 Q 1626 559 1626 547 L 1626 348 L 1524 51 Q 1520 38 1532 38 Z',
  s: 'M 1938 38 L 2116 38 Q 2128 38 2136 46 L 2166 76 Q 2174 84 2174 96 L 2174 188 Q 2174 200 2162 200 L 2070 200 Q 2058 200 2058 188 L 2058 144 L 1986 144 L 1986 232 L 2126 268 Q 2174 282 2174 334 L 2174 494 Q 2174 508 2164 518 L 2130 550 Q 2120 559 2106 559 L 1928 559 Q 1916 559 1906 550 L 1878 522 Q 1870 514 1870 502 L 1870 398 Q 1870 386 1882 386 L 1974 386 Q 1986 386 1986 398 L 1986 452 L 2058 452 L 2058 358 L 1918 320 Q 1870 306 1870 256 L 1870 100 Q 1870 86 1880 76 L 1912 46 Q 1922 38 1938 38 Z',
};

export function AlwaysDiceWordmarkSvg({
  variant = 'solid',
  className = '',
  solidColor = '#241C18',
}: {
  variant?: 'solid' | 'outlined';
  className?: string;
  solidColor?: string;
}) {
  const fill = variant === 'solid' ? solidColor : 'none';
  const stroke = variant === 'outlined' ? 'rgba(255,255,255,0.98)' : 'none';
  const strokeWidth = variant === 'outlined' ? 4.2 : 0;
  const vectorEffect = variant === 'outlined' ? 'non-scaling-stroke' : undefined;

  return (
    <svg
      viewBox="0 0 2180 593"
      className={`inline-block w-[3.56em] h-[0.97em] shrink-0 align-baseline ${className}`}
      aria-label="ALWAYS"
    >
      <path d={ALWAYS_DICE_PATHS.a} fillRule="evenodd" fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={ALWAYS_DICE_PATHS.lStem} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={ALWAYS_DICE_PATHS.lBar} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={ALWAYS_DICE_PATHS.w} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={ALWAYS_DICE_PATHS.a2} fillRule="evenodd" fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={ALWAYS_DICE_PATHS.y} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={ALWAYS_DICE_PATHS.s} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
    </svg>
  );
}

const FOR_DICE_PATHS = {
  fTop: 'M 14 38 L 288 38 Q 300 38 300 50 L 300 141 Q 300 153 288 153 L 122 153 L 122 238 Q 122 248 112 248 L 12 248 Q 1 248 1 238 L 1 50 Q 1 38 14 38 Z',
  fMid: 'M 130 258 L 252 258 Q 262 258 262 268 L 262 332 Q 262 342 252 342 L 130 342 Q 120 342 120 332 L 120 268 Q 120 258 130 258 Z',
  fBot: 'M 12 348 L 112 348 Q 122 348 122 358 L 122 547 Q 122 559 110 559 L 13 559 Q 1 559 1 547 L 1 358 Q 1 348 12 348 Z',
  o: 'M 340 152 L 542 22 Q 562 10 582 22 L 784 152 Q 792 158 792 168 L 792 428 Q 792 438 784 444 L 582 574 Q 562 586 542 574 L 340 444 Q 332 438 332 428 L 332 168 Q 332 158 340 152 Z M 442 220 L 562 142 L 682 220 L 682 376 L 562 454 L 442 376 Z',
  r: 'M 839 38 L 1044 38 C 1118 38 1152 94 1152 188 C 1152 260 1124 312 1072 336 L 1156 543 Q 1161 559 1144 559 L 1040 559 Q 1028 559 1024 546 L 966 362 L 938 362 L 938 547 Q 938 559 926 559 L 839 559 Q 826 559 826 547 L 826 50 Q 826 38 839 38 Z M 938 144 L 938 256 L 1018 256 C 1044 256 1056 236 1056 200 C 1056 164 1044 144 1018 144 Z',
};

export function ForDiceWordmarkSvg({
  variant = 'solid',
  className = '',
  solidColor = '#241C18',
}: {
  variant?: 'solid' | 'outlined';
  className?: string;
  solidColor?: string;
}) {
  const fill = variant === 'solid' ? solidColor : 'none';
  const stroke = variant === 'outlined' ? 'rgba(255,255,255,0.98)' : 'none';
  const strokeWidth = variant === 'outlined' ? 4.2 : 0;
  const vectorEffect = variant === 'outlined' ? 'non-scaling-stroke' : undefined;

  return (
    <svg
      viewBox="0 0 1162 593"
      className={`inline-block w-[1.89em] h-[0.97em] shrink-0 align-baseline ${className}`}
      aria-label="FOR"
    >
      <path d={FOR_DICE_PATHS.fTop} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={FOR_DICE_PATHS.fMid} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={FOR_DICE_PATHS.fBot} fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={FOR_DICE_PATHS.o} fillRule="evenodd" fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
      <path d={FOR_DICE_PATHS.r} fillRule="evenodd" fill={fill} stroke={stroke} strokeWidth={strokeWidth} vectorEffect={vectorEffect} />
    </svg>
  );
}

export function SequentialUnderlineText({
  text,
  thickness = 'normal',
  className = '',
}: {
  text: string;
  thickness?: 'thin' | 'normal' | 'thick';
  className?: string;
}) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const [lines, setLines] = useState<Array<{ left: number; top: number; width: number }>>([]);

  const measure = useCallback(() => {
    const el = rootRef.current;
    if (!el || typeof document === 'undefined') return;
    const textNode = el.firstChild;
    if (!textNode) return;
    try {
      const range = document.createRange();
      range.selectNodeContents(textNode);
      const rects = Array.from(range.getClientRects());
      const rootRect = el.getBoundingClientRect();
      const grouped: Array<{ left: number; top: number; right: number; bottom: number }> = [];
      for (const r of rects) {
        if (r.width < 2 || r.height < 2) continue;
        const last = grouped[grouped.length - 1];
        if (last && Math.abs(last.top - r.top) < 8) {
          last.left = Math.min(last.left, r.left);
          last.right = Math.max(last.right, r.right);
          last.bottom = Math.max(last.bottom, r.bottom);
        } else {
          grouped.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
        }
      }
      setLines(
        grouped.map((g) => ({
          left: Math.max(0, g.left - rootRect.left),
          top: Math.max(0, g.bottom - rootRect.top - 1),
          width: Math.max(0, g.right - g.left),
        }))
      );
    } catch {
      setLines([]);
    }
  }, []);

  useEffect(() => {
    measure();
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, measure]);

  const heightClass =
    thickness === 'thick' ? 'h-[2.75px]' : thickness === 'thin' ? 'h-[1.25px]' : 'h-[1.85px]';

  return (
    <span ref={rootRef} className={`cc-seq-root ${className}`}>
      {text}
      {lines.map((line, i) => {
        const style = {
          '--seq-l': `${line.left}px`,
          '--seq-t': `${line.top}px`,
          '--seq-w': `${line.width}px`,
          '--seq-enter': `${i * 110}ms`,
          '--seq-leave': `${Math.max(0, (lines.length - 1 - i) * 70)}ms`,
          '--seq-dur': '880ms',
          '--seq-leave-dur': '0.68s',
        } as CSSProperties;
        return (
          <span
            key={`${line.top}-${i}`}
            aria-hidden="true"
            className={`cc-seq-line ${heightClass}`}
            style={style}
          />
        );
      })}
    </span>
  );
}

// Backward-compatible alias
export const SequentialUnderlineTitle = SequentialUnderlineText;

export function SafeEditorialImage({
  src,
  alt,
  className = '',
  loading = 'lazy',
}: {
  src?: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fallbackUrl = CURATED_EDITORIAL_IMAGES[0].url;
  const effectiveSrc = !src || failed ? fallbackUrl : src;

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [effectiveSrc]);

  return (
    <img
      ref={imgRef}
      src={effectiveSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => {
        setFailed(true);
        setLoaded(true);
      }}
      className={`w-full h-full object-cover transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        loaded || loading === 'eager' ? 'opacity-100' : 'opacity-0'
      } ${className}`}
    />
  );
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex =
    /(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\[[^\]]+\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-[#241C18]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      tokens.push(
        <del key={key++} className="line-through text-[#71717A]">
          {token.slice(2, -2)}
        </del>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const label = linkMatch[1];
        const href = linkMatch[2];
        const isSafe = /^(https?:\/\/|\/)/i.test(href);
        if (isSafe) {
          tokens.push(
            <a
              key={key++}
              href={href}
              target={href.startsWith('http') ? '_blank' : undefined}
              rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="text-[#A52B35] underline underline-offset-4 hover:text-[#241C18] transition-colors"
            >
              {label}
            </a>
          );
        } else {
          tokens.push(label);
        }
      } else {
        tokens.push(token);
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function MarkdownRichBody({ content }: { content: string }) {
  const safeContent = String(content || '').trim();
  if (!safeContent) return null;

  const blocks = safeContent.split(/\n{2,}/);

  return (
    <div className="space-y-7 text-[16.5px] md:text-[17.5px] leading-[1.9] text-[#2F2722]">
      {blocks.map((rawBlock, idx) => {
        const block = rawBlock.trim();
        if (!block) return null;

        if (block === '---') {
          return (
            <div key={idx} className="my-12 flex items-center justify-center gap-4" aria-hidden="true">
              <span className="h-px w-16 bg-[#D2C7B6]" />
              <span className="w-1.5 h-1.5 rotate-45 bg-[#B0935A]" />
              <span className="h-px w-16 bg-[#D2C7B6]" />
            </div>
          );
        }

        const imgMatch = /^!\[(.*?)\]\(([^)\s]+)\)$/.exec(block);
        if (imgMatch) {
          const alt = imgMatch[1] || 'Editorial illustration';
          const url = imgMatch[2].trim();
          return (
            <figure key={idx} className="my-10">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#ECE5D9]">
                <SafeEditorialImage src={url} alt={alt} />
              </div>
              {alt && (
                <figcaption className="mt-3 bt-font-serif italic text-[14px] text-center text-[#6B6056]">
                  {alt}
                </figcaption>
              )}
            </figure>
          );
        }

        if (block.startsWith('## ')) {
          return (
            <h2
              key={idx}
              className="pt-6 text-[24px] md:text-[30px] font-bold tracking-[-0.02em] leading-[1.28] text-[#1F1A17] border-t border-[#E1D8CA]"
            >
              {renderInlineMarkdown(block.slice(3))}
            </h2>
          );
        }

        if (block.startsWith('### ')) {
          return (
            <h3
              key={idx}
              className="pt-2 text-[19px] md:text-[22px] font-semibold tracking-[-0.015em] leading-[1.35] text-[#1B3B2E]"
            >
              {renderInlineMarkdown(block.slice(4))}
            </h3>
          );
        }

        if (block.startsWith('> ')) {
          const quoteText = block
            .split('\n')
            .map((l) => l.replace(/^>\s?/, ''))
            .join(' ');
          return (
            <blockquote
              key={idx}
              className="my-10 py-8 px-4 sm:px-8 border-y border-[#C9B99F] text-center bt-font-serif italic text-[22px] md:text-[26px] leading-[1.52] text-[#1F1A17]"
            >
              {renderInlineMarkdown(quoteText)}
            </blockquote>
          );
        }

        if (block.startsWith('[center] ')) {
          return (
            <p key={idx} className="text-center font-medium text-[#1F1A17] py-2">
              {renderInlineMarkdown(block.slice(9))}
            </p>
          );
        }

        if (block.startsWith('[right] ')) {
          return (
            <p key={idx} className="text-right text-sm text-[#6B6056]">
              {renderInlineMarkdown(block.slice(8))}
            </p>
          );
        }

        const lines = block.split('\n').map((l) => l.trim());
        if (lines.every((l) => /^[-*]\s+/.test(l))) {
          return (
            <ul key={idx} className="space-y-2.5 pl-5 list-disc marker:text-[#A52B35]">
              {lines.map((line, li) => (
                <li key={li} className="leading-[1.82]">
                  {renderInlineMarkdown(line.replace(/^[-*]\s+/, ''))}
                </li>
              ))}
            </ul>
          );
        }

        if (lines.every((l) => /^\d+\.\s+/.test(l))) {
          return (
            <ol key={idx} className="space-y-2.5 pl-5 list-decimal marker:font-semibold marker:text-[#A52B35]">
              {lines.map((line, li) => (
                <li key={li} className="leading-[1.82]">
                  {renderInlineMarkdown(line.replace(/^\d+\.\s+/, ''))}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p
            key={idx}
            className={`leading-[1.9] whitespace-pre-line ${
              idx === 0 ? 'text-[17.5px] md:text-[18.5px] text-[#1F1A17] font-medium' : ''
            }`}
          >
            {renderInlineMarkdown(block)}
          </p>
        );
      })}
    </div>
  );
}
