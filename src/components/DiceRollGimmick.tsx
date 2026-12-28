import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Dices,
  Move3d,
  Sparkles,
} from 'lucide-react';
import { PointerEvent, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { DiceRollPick } from '../types/cms';
import { DICE_SPECTRUM, DiceFace, DiceMark } from './DiceMark';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';
import { SmartMedia } from './SmartMedia';

interface DiceRollGimmickProps {
  picks: DiceRollPick[];
  onNavigate: (path: string) => void;
}

const CUBE_ROTATIONS: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: -90, y: 0 },
  3: { x: 0, y: -90 },
  4: { x: 0, y: 90 },
  5: { x: 90, y: 0 },
  6: { x: 0, y: 180 },
};

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function DiceFacePips({
  face,
  isActive,
  variant,
}: {
  face: number;
  isActive: boolean;
  variant: 'violet' | 'cyan';
}) {
  const active = PIP_POSITIONS[face] ?? [4];
  const pipRing =
    variant === 'violet'
      ? 'ring-[#EBD5A7]/70 shadow-[0_0_16px_rgba(255,255,255,0.95),0_0_28px_rgba(165,43,53,0.85)]'
      : 'ring-sky-200/75 shadow-[0_0_16px_rgba(255,255,255,0.95),0_0_28px_rgba(14,165,233,0.85)]';

  return (
    <div className="relative grid grid-cols-3 grid-rows-3 gap-1.5 w-full h-full p-3 select-none">
      {/* Precision inner chamfer bevel */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-1.5 rounded-[14px] border transition-colors duration-300 ${
          isActive ? 'border-white/60' : 'border-white/25'
        }`}
      />
      {/* Diagonal glass specular reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[18px] bg-gradient-to-br from-white/35 via-transparent to-black/20"
      />
      {/* Engraved micro corner numeral */}
      <span className="pointer-events-none absolute top-1.5 left-2 text-[7px] font-mono font-bold tracking-widest text-white/65 tabular-nums">
        0{face}
      </span>

      {Array.from({ length: 9 }).map((_, idx) => {
        const lit = active.includes(idx);
        return (
          <div key={idx} className="relative z-10 flex items-center justify-center">
            {lit && (
              <span
                className={`w-2.5 h-2.5 rounded-full transition-[transform,background-color,box-shadow] duration-200 flex items-center justify-center ${
                  isActive
                    ? `bg-white ${pipRing} scale-105 ring-2`
                    : 'bg-white/92 shadow-[0_0_6px_rgba(255,255,255,0.65)] ring-1 ring-white/35'
                }`}
              >
                <span
                  className={`w-1 h-1 rounded-full ${
                    variant === 'violet' ? 'bg-[#F8EAE6]' : 'bg-[#F5EFDE]'
                  }`}
                />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function InteractiveCube({
  faceNumber,
  spinTurns,
  dragAngles,
  hoverTilt,
  isRolling,
  isDraggingCube,
  pulseKey,
  variant,
  isInView,
  delay = 0,
}: {
  faceNumber: DiceFace;
  spinTurns: number;
  dragAngles: { x: number; y: number };
  hoverTilt: { x: number; y: number };
  isRolling: boolean;
  isDraggingCube: boolean;
  pulseKey: number;
  variant: 'violet' | 'cyan';
  isInView: boolean;
  delay?: number;
}) {
  const cubeSize = 104;
  const half = cubeSize / 2;
  const coreSize = 48;
  const coreHalf = coreSize / 2;

  const targetRotation = CUBE_ROTATIONS[faceNumber] ?? CUBE_ROTATIONS[1];
  const direction = variant === 'violet' ? 1 : -1;
  const finalRotateX =
    targetRotation.x + spinTurns * 360 * direction + (isRolling ? 0 : dragAngles.x + hoverTilt.x);
  const finalRotateY =
    targetRotation.y + spinTurns * 360 + (isRolling ? 0 : dragAngles.y + hoverTilt.y);

  const coreFaceCls =
    variant === 'violet'
      ? 'from-[#F6E3B8]/85 via-[#A52B35]/78 to-[#7D1E26]/80 border-[#F5EAE4]/75 shadow-[0_0_18px_rgba(165,43,53,0.55)]'
      : 'from-[#DCEBE3]/85 via-[#1F4234]/78 to-[#B49A65]/75 border-[#F5EAE4]/75 shadow-[0_0_18px_rgba(31,66,52,0.55)]';

  const activeFaceCls =
    variant === 'violet'
      ? 'bg-gradient-to-br from-[#B8323D]/94 via-[#A52B35]/92 to-[#7A1D25]/92 border-2 border-[#F6E3B8]/85 shadow-[inset_0_0_18px_rgba(255,248,232,0.32),0_14px_30px_-8px_rgba(165,43,53,0.52)]'
      : 'bg-gradient-to-br from-[#2C5B47]/94 via-[#1F4234]/92 to-[#142B22]/92 border-2 border-[#DEC084]/85 shadow-[inset_0_0_18px_rgba(246,227,184,0.28),0_14px_30px_-8px_rgba(31,66,52,0.52)]';

  const passiveFaceCls =
    variant === 'violet'
      ? 'bg-gradient-to-br from-[#8F242D]/90 via-[#6E1A22]/92 to-[#4C1319]/88 border border-[#DEC084]/45 shadow-[inset_0_0_12px_rgba(246,227,184,0.18),0_10px_22px_-8px_rgba(76,19,25,0.45)]'
      : 'bg-gradient-to-br from-[#1F4234]/90 via-[#173328]/92 to-[#0F231B]/88 border border-[#DEC084]/45 shadow-[inset_0_0_12px_rgba(220,235,227,0.18),0_10px_22px_-8px_rgba(15,35,27,0.45)]';

  const ringBorderCls =
    variant === 'violet' ? 'border-[#A52B35]/45' : 'border-[#B49A65]/55';
  const shockwaveCls =
    variant === 'violet' ? 'border-[#A52B35]/75' : 'border-[#1F4234]/75';
  const shadowColor =
    variant === 'violet'
      ? 'radial-gradient(ellipse at center, rgba(165,43,53,0.46) 0%, rgba(180,154,101,0.18) 55%, transparent 82%)'
      : 'radial-gradient(ellipse at center, rgba(31,66,52,0.46) 0%, rgba(180,154,101,0.18) 55%, transparent 82%)';

  return (
    <div className="relative w-[72px] h-[78px] sm:w-[100px] sm:h-[112px] lg:w-[126px] lg:h-[146px] flex items-center justify-center shrink-0">
      <div
        className="relative w-[132px] h-[156px] flex flex-col items-center justify-center shrink-0 scale-[0.58] sm:scale-[0.78] lg:scale-[0.96] origin-center"
        style={{ perspective: '900px' }}
      >
        {/* Orbital Floor Pedestal Ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 w-36 h-36 flex items-center justify-center"
          style={{ transform: 'rotateX(74deg)' }}
        >
          <motion.div
            animate={isInView ? { rotate: variant === 'violet' ? 360 : -360 } : { rotate: 0 }}
            transition={
              isInView
                ? { duration: 22, repeat: Infinity, ease: 'linear' }
                : { duration: 0 }
            }
            className={`w-32 h-32 rounded-full border border-dashed ${ringBorderCls} flex items-center justify-center`}
          >
            <div className={`w-24 h-24 rounded-full border ${ringBorderCls}`} />
          </motion.div>
        </div>

        {/* Expanding Shockwave Pulse */}
        <motion.div
          key={`pulse-${variant}-${pulseKey}`}
          initial={{ scale: 0.4, opacity: 0.8 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }}
          style={{ transform: 'rotateX(74deg)' }}
          className={`pointer-events-none absolute bottom-6 w-24 h-24 rounded-full border-2 ${shockwaveCls}`}
        />

        {/* Parabolic Jump + Floating Physics Wrapper */}
        <motion.div
          animate={
            isRolling
              ? { y: [0, -38, 4, -8, 0], scale: [1, 1.07, 0.97, 1.02, 1] }
              : isInView
                ? { y: variant === 'violet' ? [0, -5, 0] : [-3, 3, -3] }
                : { y: 0, scale: 1 }
          }
          transition={
            isRolling
              ? {
                  duration: 0.85,
                  delay,
                  times: [0, 0.35, 0.65, 0.82, 1],
                  ease: [0.22, 1, 0.36, 1],
                }
              : isInView
                ? { duration: variant === 'violet' ? 4.2 : 4.8, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.2 }
          }
          style={{ transformStyle: 'preserve-3d' }}
          className="relative -mt-2"
        >
          <motion.div
            animate={{
              rotateX: finalRotateX,
              rotateY: finalRotateY,
            }}
            transition={
              isDraggingCube
                ? { type: 'spring', stiffness: 320, damping: 28, mass: 0.4 }
                : { type: 'spring', stiffness: 76, damping: 13, mass: 1.05, delay }
            }
            style={{
              width: `${cubeSize}px`,
              height: `${cubeSize}px`,
              transformStyle: 'preserve-3d',
            }}
            className="relative"
          >
            {/* Suspended Inner Glowing Crystal Core */}
            <div
              aria-hidden="true"
              style={{
                width: `${coreSize}px`,
                height: `${coreSize}px`,
                left: `${(cubeSize - coreSize) / 2}px`,
                top: `${(cubeSize - coreSize) / 2}px`,
                transformStyle: 'preserve-3d',
              }}
              className="pointer-events-none absolute"
            >
              {[
                `translateZ(${coreHalf}px)`,
                `rotateY(180deg) translateZ(${coreHalf}px)`,
                `rotateY(90deg) translateZ(${coreHalf}px)`,
                `rotateY(-90deg) translateZ(${coreHalf}px)`,
                `rotateX(90deg) translateZ(${coreHalf}px)`,
                `rotateX(-90deg) translateZ(${coreHalf}px)`,
              ].map((tr, i) => (
                <div
                  key={i}
                  style={{ transform: tr }}
                  className={`absolute inset-0 rounded-lg bg-gradient-to-br border ${coreFaceCls}`}
                />
              ))}
            </div>

            {/* Outer 6 Precision Die Faces */}
            {[
              { face: 1, transform: `translateZ(${half}px)` },
              { face: 6, transform: `rotateY(180deg) translateZ(${half}px)` },
              { face: 3, transform: `rotateY(90deg) translateZ(${half}px)` },
              { face: 4, transform: `rotateY(-90deg) translateZ(${half}px)` },
              { face: 2, transform: `rotateX(90deg) translateZ(${half}px)` },
              { face: 5, transform: `rotateX(-90deg) translateZ(${half}px)` },
            ].map((side) => {
              const isActiveFace = side.face === faceNumber;
              return (
                <div
                  key={side.face}
                  style={{ transform: side.transform, backfaceVisibility: 'hidden' }}
                  className={`absolute inset-0 rounded-[18px] transition-shadow duration-300 ${
                    isActiveFace ? activeFaceCls : passiveFaceCls
                  }`}
                >
                  <DiceFacePips face={side.face} isActive={isActiveFace} variant={variant} />
                </div>
              );
            })}
          </motion.div>
        </motion.div>

        {/* Dynamic Ground Glow Shadow */}
        <motion.div
          aria-hidden="true"
          animate={
            isRolling
              ? { scale: [1, 0.58, 1.08, 0.85, 1], opacity: [0.72, 0.28, 0.82, 0.55, 0.72] }
              : isInView
                ? { scale: [1, 0.92, 1], opacity: [0.68, 0.52, 0.68] }
                : { scale: 1, opacity: 0.6 }
          }
          transition={
            isRolling
              ? { duration: 0.85, delay, times: [0, 0.35, 0.65, 0.82, 1] }
              : isInView
                ? { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.2 }
          }
          className="pointer-events-none absolute bottom-4 w-24 h-4 rounded-full"
          style={{ background: shadowColor }}
        />
      </div>
    </div>
  );
}

export function DiceRollGimmick({ picks, onNavigate }: DiceRollGimmickProps) {
  const { isEn } = useLanguage();
  const [index, setIndex] = useState(0);
  const [primaryFace, setPrimaryFace] = useState<DiceFace>(() => {
    const firstFace = picks[0]?.face;
    return firstFace && firstFace >= 1 && firstFace <= 6 ? (firstFace as DiceFace) : 1;
  });
  const [companionFace, setCompanionFace] = useState<DiceFace>(5);
  const [spinTurns, setSpinTurns] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const [isRolling, setIsRolling] = useState(false);

  // Grab-to-spin 3D rotation + hover parallax
  const [dragAngles, setDragAngles] = useState({ x: -16, y: 20 });
  const [hoverTilt, setHoverTilt] = useState({ x: 0, y: 0 });
  const [isDraggingCube, setIsDraggingCube] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ax: number; ay: number; moved: boolean } | null>(
    null
  );
  const rollTimeoutRef = useRef<number | null>(null);
  const pointerRafRef = useRef<number | null>(null);
  const pendingPointerRef = useRef<{
    nx: number;
    ny: number;
    clientX: number;
    clientY: number;
  } | null>(null);

  const stageRef = useRef<HTMLElement | null>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(Boolean(entry?.isIntersecting));
      },
      { rootMargin: '120px 0px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (rollTimeoutRef.current) window.clearTimeout(rollTimeoutRef.current);
      if (pointerRafRef.current !== null) window.cancelAnimationFrame(pointerRafRef.current);
    };
  }, []);

  const pageContent = usePageContent('dice-roll', {
    eyebrow: 'INTERACTIVE 2-DICE STAGE · PRIZE FOR DICE',
    heading: isEn ? "Roll the Dice & Pick Today's Highlight!" : 'มาทอยลูกเต๋าคู่กับน้องเว็บไพรซ์กันค้าบ!',
    subtitle: isEn
      ? "Let's roll the dice together to discover a random DICE highlight for P'PRIZE."
      : 'ลองกดทอยลูกเต๋าคู่ 3 มิติ เพื่อสุ่มเปิดไฮไลต์น่ารัก ๆ ของน้องไดซ์กันเลยค้าบ',
  });

  const activePicks = picks;
  if (pageContent.isHidden || activePicks.length === 0) return null;

  const safeIndex = index % activePicks.length;
  const current = activePicks[safeIndex];
  const faceA = primaryFace;
  const faceB = companionFace;
  const totalSum = faceA + faceB;
  const isSpecialRoll = faceA === faceB || totalSum === 7;
  const activeSpectrum = DICE_SPECTRUM[faceA];

  const triggerRoll = (nextIndex: number) => {
    if (rollTimeoutRef.current) window.clearTimeout(rollTimeoutRef.current);
    setIsRolling(true);
    setDragAngles({ x: 0, y: 0 });
    setSpinTurns((prev) => prev + 2);
    setPulseKey((prev) => prev + 1);
    setIndex(nextIndex);
    setPrimaryFace((Math.floor(Math.random() * 6) + 1) as DiceFace);
    setCompanionFace((Math.floor(Math.random() * 6) + 1) as DiceFace);
    rollTimeoutRef.current = window.setTimeout(() => {
      setIsRolling(false);
    }, 920);
  };

  const handleRoll = () => {
    if (activePicks.length <= 1) {
      triggerRoll(0);
      return;
    }
    const candidates = activePicks
      .map((_, i) => i)
      .filter((i) => i !== safeIndex);
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    triggerRoll(next);
  };

  const handleStagePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is rejected on mobile
    }
    setIsDraggingCube(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ax: dragAngles.x,
      ay: dragAngles.y,
      moved: false,
    };
  };

  const handleStagePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pendingPointerRef.current = {
      nx: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
      ny: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
      clientX: e.clientX,
      clientY: e.clientY,
    };

    if (pointerRafRef.current !== null) return;
    pointerRafRef.current = window.requestAnimationFrame(() => {
      pointerRafRef.current = null;
      const latest = pendingPointerRef.current;
      if (!latest) return;
      setHoverTilt({ x: -latest.ny * 9, y: latest.nx * 11 });

      if (!dragStartRef.current) return;
      const dx = latest.clientX - dragStartRef.current.x;
      const dy = latest.clientY - dragStartRef.current.y;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        dragStartRef.current.moved = true;
      }
      setDragAngles({
        x: dragStartRef.current.ax - dy * 0.65,
        y: dragStartRef.current.ay + dx * 0.65,
      });
    });
  };

  const releaseStageDrag = (el: HTMLDivElement, pointerId?: number) => {
    dragStartRef.current = null;
    setIsDraggingCube(false);
    if (typeof pointerId === 'number') {
      try {
        if (typeof el.hasPointerCapture !== 'function' || el.hasPointerCapture(pointerId)) {
          el.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if not captured
      }
    }
  };

  const handleStagePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const wasClick = !dragStartRef.current.moved;
    releaseStageDrag(e.currentTarget, e.pointerId);
    if (wasClick) {
      handleRoll();
    }
  };

  const handleStagePointerCancel = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerRafRef.current !== null) {
      window.cancelAnimationFrame(pointerRafRef.current);
      pointerRafRef.current = null;
    }
    pendingPointerRef.current = null;
    setHoverTilt({ x: 0, y: 0 });
    releaseStageDrag(e.currentTarget, e.pointerId);
  };

  return (
    <section
      ref={stageRef}
      aria-label="INTERACTIVE DICE STAGE"
      className="pfd-cv-section relative w-full overflow-hidden bg-gradient-to-br from-[#FBF7F0]/45 via-transparent to-[#EBF2EE]/35 dark:from-[#0E1914]/55 dark:via-transparent dark:to-[#181214]/45 text-[#241C18] dark:text-[#F4F3F8] py-7 sm:py-12 lg:py-14 border-y border-[#E3D7C7]/75 dark:border-[#263B32]"
    >
      {/* Unified Festive Holiday Ambient Lighting (Pure radial gradients — smooth scroll) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-[8%] w-[560px] h-[460px] opacity-75 dark:opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(165,43,53,0.16) 0%, rgba(212,183,122,0.14) 46%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 right-[6%] w-[560px] h-[460px] opacity-75 dark:opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(31,66,52,0.18) 0%, rgba(212,183,122,0.14) 46%, transparent 72%)',
        }}
      />

      {/* Perspective Architectural Stage Floor Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] opacity-[0.20] dark:opacity-[0.16]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(165,43,53,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(31,66,52,0.26) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          transform: 'perspective(760px) rotateX(68deg) scale(1.45)',
          transformOrigin: 'bottom center',
          maskImage: 'linear-gradient(to top, black 12%, transparent 90%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 space-y-4 sm:space-y-6">
        {/* Clean Editorial Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-semibold tracking-[0.16em] sm:tracking-[0.2em] uppercase text-[#A52B35] dark:text-[#DEC084]">
              <DiceMark className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" pips={faceA} colorful />
              <DiceMark className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" pips={faceB} colorful />
              <span className="truncate">{pageContent.eyebrow}</span>
            </div>
            <h2 className="text-lg sm:text-2xl lg:text-3xl font-bold tracking-tight text-[#241C18] dark:text-[#F4F3F8]">
              {pageContent.heading}
            </h2>
            {pageContent.subtitle && (
              <p className="hidden sm:block text-xs sm:text-sm text-[#62544A] dark:text-[#BEB3A2] leading-[1.6] max-w-[65ch]">
                {pageContent.subtitle}
              </p>
            )}
          </div>

          {/* Random Roll Pool Badge */}
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl pfd-glass-btn text-xs font-semibold text-[#1F4234] dark:text-[#EBD5A7] shrink-0">
            <Dices className="w-4 h-4 text-[#A52B35] dark:text-[#DEC084]" />
            <span className="tabular-nums">
              {isEn
                ? `Randomizing 1 of ${activePicks.length} highlights`
                : `สุ่มเปิดจากไฮไลต์ทั้งหมด ${activePicks.length} รายการ`}
            </span>
          </div>
        </div>

        {/* Paired Main Stage: Compact Dual 3D Dice + Harmonized Highlight Card side-by-side */}
        <div className="grid grid-cols-12 gap-2.5 sm:gap-5 lg:gap-6 items-stretch">
          {/* Left Stage: Compact Dual 3D Prism Dice paired with the card */}
          <div className="col-span-5 lg:col-span-5 min-w-0 flex">
            <div className="relative overflow-hidden w-full rounded-2xl sm:rounded-3xl pfd-xmas-card p-2.5 sm:p-4 lg:p-5 flex flex-col items-center justify-between gap-2 sm:gap-3.5">
              <span aria-hidden="true" className="pointer-events-none absolute top-0 inset-x-0 h-[3px] pfd-candy-stripe" />
              <div
                onPointerDown={handleStagePointerDown}
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerCancel={handleStagePointerCancel}
                onPointerLeave={() => {
                  if (pointerRafRef.current !== null) {
                    window.cancelAnimationFrame(pointerRafRef.current);
                    pointerRafRef.current = null;
                  }
                  pendingPointerRef.current = null;
                  setHoverTilt({ x: 0, y: 0 });
                  if (isDraggingCube) {
                    setIsDraggingCube(false);
                    dragStartRef.current = null;
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleRoll();
                  }
                }}
                aria-label={
                  isEn
                    ? 'Drag to spin both 3D dice or click to roll'
                    : 'ลากค้างเพื่อหมุนดูลูกเต๋า 2 ลูกแบบ 3 มิติ หรือคลิกเพื่อทอย'
                }
                className={`relative w-full flex-1 flex flex-col items-center justify-center select-none touch-none ${
                  isDraggingCube ? 'cursor-grabbing' : 'cursor-grab'
                } focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A52B35] rounded-2xl`}
              >
                {/* Dual Dice Cluster: compact stack on narrow phones, side-by-side from sm+ */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 lg:gap-4 py-1">
                  <InteractiveCube
                    faceNumber={faceA}
                    spinTurns={spinTurns}
                    dragAngles={dragAngles}
                    hoverTilt={hoverTilt}
                    isRolling={isRolling}
                    isDraggingCube={isDraggingCube}
                    pulseKey={pulseKey}
                    variant="violet"
                    isInView={isInView}
                    delay={0}
                  />
                  <InteractiveCube
                    faceNumber={faceB}
                    spinTurns={spinTurns}
                    dragAngles={{ x: -dragAngles.x * 0.85, y: dragAngles.y + 18 }}
                    hoverTilt={{ x: hoverTilt.x, y: -hoverTilt.y }}
                    isRolling={isRolling}
                    isDraggingCube={isDraggingCube}
                    pulseKey={pulseKey}
                    variant="cyan"
                    isInView={isInView}
                    delay={0.07}
                  />
                </div>

                {/* Compact Roll Result Bar */}
                <div className="mt-1 inline-flex flex-wrap items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl pfd-glass-subtle text-[10px] sm:text-xs font-semibold max-w-full">
                  <span className="inline-flex items-center gap-1 text-[#A52B35] dark:text-[#DEC084]">
                    <DiceMark className="w-3 h-3 sm:w-3.5 sm:h-3.5" pips={faceA} colorful />
                    <span className="tabular-nums">{faceA}</span>
                  </span>
                  <span className="text-[#9C8B7A]">+</span>
                  <span className="inline-flex items-center gap-1 text-[#1F4234] dark:text-[#96CBB3]">
                    <DiceMark className="w-3 h-3 sm:w-3.5 sm:h-3.5" pips={faceB} colorful />
                    <span className="tabular-nums">{faceB}</span>
                  </span>
                  <span className="text-[#9C8B7A]">=</span>
                  <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-gradient-to-r from-[#A52B35] via-[#B49A65] to-[#1F4234] text-white font-bold tabular-nums">
                    {totalSum}
                  </span>
                  {isSpecialRoll && (
                    <span className="w-full sm:w-auto text-center text-[9px] sm:text-[10.5px] font-bold text-[#A52B35] dark:text-[#DEC084]">
                      {faceA === faceB ? '★ DOUBLE!' : '★ LUCKY 7!'}
                    </span>
                  )}
                </div>
              </div>

              {/* Compact Roll Button paired inside the dice card */}
              <div className="w-full flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleRoll}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-full bg-gradient-to-r from-[#A52B35] via-[#8F2A33] to-[#1F4234] hover:opacity-95 text-white text-[11px] sm:text-xs font-bold shadow-[0_10px_24px_-8px_rgba(165,43,53,0.48)] transition-transform active:scale-95 cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isEn ? 'ROLL DICE' : 'ทอยลูกเต๋า'}</span>
                  <Sparkles className="hidden sm:inline w-3 h-3 shrink-0" />
                </button>
                <p className="hidden sm:flex items-center justify-center gap-1 text-[10.5px] text-[#62544A] dark:text-[#BEB3A2] text-center">
                  <Move3d className="w-3 h-3 text-[#A52B35] dark:text-[#DEC084] shrink-0" />
                  <span className="truncate">
                    {isEn ? 'Drag to spin 3D or tap to roll' : 'ลากหมุนดู 3D หรือกดเพื่อทอย'}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Right Stage: Matched Harmonized Spotlight Reveal Card */}
          <div className="col-span-7 lg:col-span-7 min-w-0 flex">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.985 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full rounded-2xl sm:rounded-3xl pfd-xmas-card p-3 sm:p-5 lg:p-6 grid grid-cols-1 md:grid-cols-12 gap-2.5 sm:gap-4 lg:gap-5 items-stretch overflow-hidden"
              >
                {/* Top Holiday Candy-Stripe Accent Bar */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 inset-x-0 h-[3px] pfd-candy-stripe"
                />

                {/* Subtle matching corner aura */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 w-44 h-44 rounded-full opacity-15"
                  style={{
                    background: `radial-gradient(circle, ${activeSpectrum.hex} 0%, transparent 70%)`,
                  }}
                />

                {current.accentImage && (
                  <div className="md:col-span-5 aspect-[16/10] md:aspect-auto md:min-h-[190px] rounded-xl sm:rounded-2xl overflow-hidden border border-[#E3D7C7]/80 dark:border-[#D4B77A]/20 bg-[#FBF5EE]/65 dark:bg-[#0F1A16]/75 relative group">
                    <SmartMedia
                      src={current.accentImage}
                      alt={current.title}
                      optWidth={480}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                )}

                <div
                  className={`${
                    current.accentImage ? 'md:col-span-7' : 'md:col-span-12'
                  } relative z-10 min-w-0 flex flex-col justify-between gap-2.5 sm:gap-4 pt-0.5`}
                >
                  <div className="space-y-1.5 sm:space-y-2.5 min-w-0">
                    <div className={`flex flex-wrap items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-semibold tracking-wider ${activeSpectrum.text}`}>
                      <DiceMark className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" pips={faceA} colorful />
                      <span className="tabular-nums">FACE 0{faceA}</span>
                      <span aria-hidden="true" className="opacity-35">
                        ·
                      </span>
                      <span className="truncate">{current.category}</span>
                    </div>

                    <h3 className="text-sm sm:text-xl lg:text-2xl font-bold leading-snug text-[#241C18] dark:text-[#F4F3F8] line-clamp-2 [text-wrap:balance]">
                      {current.title}
                    </h3>

                    <p className="text-[11px] sm:text-sm text-[#62544A] dark:text-[#BEB3A2] leading-[1.55] sm:leading-[1.7] line-clamp-2 sm:line-clamp-3">
                      {current.note}
                    </p>
                  </div>

                  <div className="pt-2.5 sm:pt-3.5 border-t border-[#E3D7C7] dark:border-[#263B32] flex items-center justify-between gap-2">
                    {current.targetPath.startsWith('http') ? (
                      <a
                        href={current.targetPath}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-flex items-center gap-1 sm:gap-2 px-3 sm:px-5 py-1.5 sm:py-2 rounded-full bg-gradient-to-r ${activeSpectrum.gradient} hover:opacity-92 text-white text-[11px] sm:text-xs font-bold shadow-md transition-opacity cursor-pointer max-w-full min-w-0`}
                      >
                        <span className="truncate">{current.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigate(current.targetPath)}
                        className={`inline-flex items-center gap-1 sm:gap-2 px-3 sm:px-5 py-1.5 sm:py-2 rounded-full bg-gradient-to-r ${activeSpectrum.gradient} hover:opacity-92 text-white text-[11px] sm:text-xs font-bold shadow-md transition-opacity cursor-pointer max-w-full min-w-0`}
                      >
                        <span className="truncate">{current.ctaLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                      </button>
                    )}

                    <span className="text-[10px] sm:text-xs font-mono tabular-nums text-[#62544A] dark:text-[#BEB3A2] shrink-0">
                      {String(safeIndex + 1).padStart(2, '0')}/{String(activePicks.length).padStart(2, '0')}
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <PageCustomBlocks pageKey="dice-roll" onNavigate={onNavigate} />
      </div>
    </section>
  );
}
