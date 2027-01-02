import { motion } from 'motion/react';
import { CalendarDays, ChevronLeft, ChevronRight, Newspaper, Pause, Play, Sparkles } from 'lucide-react';
import { PointerEvent, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useSeasonalTheme } from '../hooks/useSeasonalTheme';
import { cmsStore } from '../services/cmsStore';
import { HeroBannerItem } from '../types/cms';
import {
  getAdaptiveLogoClass,
  resolveAppAssetUrl,
  resolveOptimizedImageSrcSet,
  resolveOptimizedImageUrl,
} from '../utils/assetUrl';
import { isSafeHttpOrRelativeUrl, isVideoMediaUrl } from './SmartMedia';

interface HeroBannerProps {
  banners: HeroBannerItem[];
  onNavigateInternal?: (path: string) => void;
}

const AUTO_SLIDE_INTERVAL_MS = 5500;

export function HeroBanner({ banners, onNavigateInternal }: HeroBannerProps) {
  const { isEn } = useLanguage();
  const { isNewYear, isWinter, targetYear, buddhistYearThai, thaiZodiac } = useSeasonalTheme();
  const [bannerSizing, setBannerSizing] = useState(() => {
    const s = cmsStore.getSiteSettings().mediaSizing;
    return {
      maxHeight: s?.heroBannerMaxHeight ?? 0,
      objectFit: (s?.heroBannerObjectFit ?? 'cover') as 'cover' | 'contain',
    };
  });

  useEffect(() => {
    const sync = () => {
      const s = cmsStore.getSiteSettings().mediaSizing;
      setBannerSizing({
        maxHeight: s?.heroBannerMaxHeight ?? 0,
        objectFit: s?.heroBannerObjectFit === 'contain' ? 'contain' : 'cover',
      });
    };
    window.addEventListener('pfd-cms-updated', sync);
    return () => window.removeEventListener('pfd-cms-updated', sync);
  }, []);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);
  const activePointerId = useRef<number | null>(null);
  const didSwipe = useRef(false);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    if (banners.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setActiveIndex((prev) => (prev + 1) % banners.length);
    }, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [banners.length, isPaused]);

  const safeIndex = banners.length > 0 ? activeIndex % banners.length : 0;

  useEffect(() => {
    banners.forEach((banner, idx) => {
      const video = videoRefs.current[banner.id];
      if (!video) return;
      if (idx === safeIndex) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [banners, safeIndex]);

  if (banners.length === 0) {
    return null;
  }

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % banners.length);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) {
      activePointerId.current = null;
      pointerStartX.current = null;
      pointerStartY.current = null;
      return;
    }
    activePointerId.current = e.pointerId;
    pointerStartX.current = e.clientX;
    pointerStartY.current = e.clientY;
    didSwipe.current = false;
  };

  const resetBannerPointer = () => {
    activePointerId.current = null;
    pointerStartX.current = null;
    pointerStartY.current = null;
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (
      activePointerId.current !== e.pointerId ||
      pointerStartX.current === null ||
      pointerStartY.current === null ||
      banners.length <= 1
    ) {
      resetBannerPointer();
      return;
    }
    const deltaX = e.clientX - pointerStartX.current;
    const deltaY = e.clientY - pointerStartY.current;
    resetBannerPointer();
    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      didSwipe.current = true;
      if (deltaX < 0) handleNext();
      else handlePrev();
    }
  };

  return (
    <section
      id="top"
      data-pfd-hero-section="true"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      style={bannerSizing.maxHeight > 0 ? { maxHeight: `${bannerSizing.maxHeight}px` } : undefined}
      className={`relative w-full pt-[max(72px,calc(62px+env(safe-area-inset-top)))] pb-2.5 px-3.5 sm:p-0 sm:h-[58svh] sm:min-h-[360px] sm:max-h-[560px] lg:h-[100svh] lg:min-h-[560px] lg:max-h-[1080px] overflow-hidden select-none touch-pan-y ${
        isNewYear
          ? 'bg-gradient-to-br from-[#F7EFE3]/80 via-[#FAF9FC]/55 to-[#EAEFE9]/75 dark:from-[#0B0E18]/92 dark:via-[#121524]/80 dark:to-[#1C141C]/88'
          : isWinter
            ? 'bg-gradient-to-br from-[#F7EFE3]/80 via-[#FAF9FC]/55 to-[#EAEFE9]/75 dark:from-[#14121C]/90 dark:via-[#121E18]/75 dark:to-[#1C1414]/85'
            : 'bg-[#FAF9FC] dark:bg-[#0F0E15]'
      }`}
    >
      <h1 className="sr-only">
        PRIZE FOR DICE — รวมข่าวสาร ตารางงาน และข้อมูลวง DICE (SONRAY MUSIC) โดยแฟนคลับ
      </h1>

      {/* Seasonal ambient warmth orbs (hidden in normal theme) */}
      {(isNewYear || isWinter) && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-[6%] w-[260px] h-[260px] sm:w-[420px] sm:h-[420px] lg:w-[460px] lg:h-[460px] rounded-full opacity-75 dark:opacity-55"
            style={{
              background: isNewYear
                ? 'radial-gradient(circle, rgba(226,188,100,0.22) 0%, rgba(201,123,141,0.14) 50%, transparent 74%)'
                : 'radial-gradient(circle, rgba(109,74,255,0.18) 0%, rgba(124,92,255,0.14) 48%, transparent 74%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[6%] right-[4%] w-[260px] h-[240px] sm:w-[420px] sm:h-[380px] lg:w-[480px] lg:h-[440px] rounded-full opacity-75 dark:opacity-50"
            style={{
              background: isNewYear
                ? 'radial-gradient(circle, rgba(36,48,86,0.22) 0%, rgba(226,188,100,0.16) 46%, transparent 74%)'
                : 'radial-gradient(circle, rgba(73,48,168,0.2) 0%, rgba(124,92,255,0.12) 46%, transparent 74%)',
            }}
          />
        </>
      )}

      {/* Responsive Slide Frame: natural 16:10 card on mobile, edge-to-edge on tablet/desktop */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={resetBannerPointer}
        className="relative w-full aspect-[16/10] min-h-[205px] max-h-[380px] rounded-2xl border border-[#E6E3EF]/90 dark:border-[#B9A7FF]/20 shadow-[0_18px_42px_-16px_rgba(73,48,168,0.22)] dark:shadow-[0_20px_48px_-16px_rgba(0,0,0,0.65)] sm:aspect-auto sm:min-h-0 sm:max-h-none sm:h-full sm:rounded-none sm:border-0 sm:shadow-none overflow-hidden"
      >
        <motion.div
          animate={{ x: `-${safeIndex * 100}%` }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          style={{ willChange: 'transform' }}
          className="flex w-full h-full"
        >
          {banners.map((banner, idx) => {
            const rawLink = (banner.linkUrl || '').trim();
            const normalizedLink = /^www\./i.test(rawLink) ? `https://${rawLink}` : rawLink;
            const isExternal = normalizedLink.startsWith('http');
            const safeHref = isSafeHttpOrRelativeUrl(normalizedLink) ? normalizedLink : '/';
            const isVideo = isVideoMediaUrl(banner.image);
            const isCurrent = idx === safeIndex;
            const shouldAttachVideo = isCurrent;
            const directUrl = resolveAppAssetUrl(banner.image);
            const fastBannerUrl = resolveOptimizedImageUrl(banner.image, 800);
            const fallbackBannerUrl = resolveOptimizedImageUrl(banner.image, 1600);
            const bannerSrcSet = resolveOptimizedImageSrcSet(banner.image, 800);
            const isUnifiedLogo = directUrl.includes('PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png');

            return (
              <a
                key={banner.id}
                href={safeHref}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                tabIndex={isCurrent ? 0 : -1}
                aria-hidden={!isCurrent}
                aria-label={banner.imageAlt}
                onClick={(e) => {
                  if (didSwipe.current) {
                    e.preventDefault();
                    didSwipe.current = false;
                    return;
                  }
                  if (!isExternal && onNavigateInternal) {
                    e.preventDefault();
                    onNavigateInternal(safeHref);
                  }
                }}
                className={`relative w-full h-full shrink-0 flex items-center justify-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6D4AFF] ${
                  isUnifiedLogo ? 'px-5 sm:px-8' : ''
                }`}
              >
                {isVideo ? (
                  <video
                    ref={(el) => {
                      videoRefs.current[banner.id] = el;
                    }}
                    src={shouldAttachVideo ? directUrl : undefined}
                    aria-label={banner.imageAlt}
                    muted
                    autoPlay={isCurrent}
                    loop
                    playsInline
                    preload={isCurrent ? 'metadata' : 'none'}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.012]"
                  />
                ) : isUnifiedLogo ? (
                  <div className="pfd-glass-surface rounded-2xl sm:rounded-[32px] lg:rounded-[36px] px-6 py-4 sm:px-12 sm:py-9 lg:px-14 lg:py-11 flex items-center justify-center transition-transform duration-500 group-hover:scale-[1.015]">
                    <img
                      key={fastBannerUrl}
                      src={fastBannerUrl}
                      srcSet={bannerSrcSet}
                      sizes={bannerSrcSet ? '100vw' : undefined}
                      alt={banner.imageAlt}
                      referrerPolicy="no-referrer"
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      fetchPriority={idx === 0 ? 'high' : 'low'}
                      decoding="async"
                      draggable={false}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.dataset.fallbackApplied !== '1' && directUrl && img.src !== directUrl) {
                          img.dataset.fallbackApplied = '1';
                          img.removeAttribute('srcset');
                          img.src = directUrl;
                        }
                      }}
                      className={`w-full h-full max-w-[185px] sm:max-w-[340px] lg:max-w-[460px] max-h-[108px] sm:max-h-[210px] lg:max-h-[290px] object-contain object-center transition-transform duration-700 ease-out group-hover:scale-[1.03] ${getAdaptiveLogoClass(banner.image)}`}
                    />
                  </div>
                ) : (
                  <img
                    key={directUrl}
                    src={directUrl}
                    alt={banner.imageAlt}
                    referrerPolicy="no-referrer"
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    fetchPriority={idx === 0 ? 'high' : 'low'}
                    decoding="async"
                    draggable={false}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (
                        img.dataset.fallbackApplied !== '1' &&
                        fallbackBannerUrl &&
                        img.src !== fallbackBannerUrl
                      ) {
                        img.dataset.fallbackApplied = '1';
                        img.src = fallbackBannerUrl;
                      }
                    }}
                    className={`w-full h-full ${
                      bannerSizing.objectFit === 'contain' ? 'object-contain' : 'object-cover'
                    } object-center transition-transform duration-700 ease-out group-hover:scale-[1.012]`}
                  />
                )}
              </a>
            );
          })}
        </motion.div>

        {/* Subtle Top & Bottom Scrims (full contrast on tablet/desktop where navbar & controls float over media) */}
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute inset-x-0 top-0 h-28 lg:h-36 bg-gradient-to-b from-[#4930A8]/14 via-transparent to-transparent"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute inset-x-0 bottom-0 h-28 lg:h-40 bg-gradient-to-t from-[#0F0E15]/30 via-[#0F0E15]/8 to-transparent dark:from-black/55 dark:via-black/22"
        />
      </div>

      {/* Bottom Quick-Action CTAs + Slide Controls: below image on mobile (never covers artwork), anchored cleanly at bottom edge on tablet/desktop */}
      <div className="mt-2.5 sm:mt-0 sm:pointer-events-none sm:absolute sm:inset-x-0 sm:bottom-5 lg:bottom-7 z-20 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
            {banners.length > 1 && (
              <div className="pointer-events-auto inline-flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center sm:px-3 sm:py-1.5 sm:rounded-xl sm:bg-[#1A1726]/70 sm:backdrop-blur-md sm:border sm:border-[#B9A7FF]/35 sm:shadow-[0_10px_24px_-8px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.16)] text-[11px] sm:text-xs font-semibold text-[#5C586C] dark:text-[#A19DB2] sm:text-[#F4F3F8] tabular-nums pl-0.5">
                  {String(safeIndex + 1).padStart(2, '0')} / {String(banners.length).padStart(2, '0')}
                </span>
                {isNewYear ? (
                  <>
                    <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1A1328]/88 backdrop-blur-md border border-[#E6C77A]/55 font-thai-royal text-[10.5px] font-semibold tracking-[0.08em] text-[#F9E8BC] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.45)]">
                      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#F5D687]" fill="currentColor" aria-hidden="true">
                        <path d="M8 0L9.4 6.6L16 8L9.4 9.4L8 16L6.6 9.4L0 8L6.6 6.6Z" />
                      </svg>
                      {isEn ? `Happy New Year ${targetYear}` : `สวัสดีปีใหม่ ${thaiZodiac} พ.ศ. ${buddhistYearThai}`}
                    </span>
                    <span className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#9E2436]/12 dark:bg-[#E6C77A]/16 border border-[#C9A24E]/45 font-thai-royal text-[9.5px] font-semibold tracking-[0.06em] text-[#8E2436] dark:text-[#F5DC9A]">
                      <svg viewBox="0 0 16 16" className="w-2.5 h-2.5" fill="currentColor" aria-hidden="true">
                        <path d="M8 0L9.4 6.6L16 8L9.4 9.4L8 16L6.6 9.4L0 8L6.6 6.6Z" />
                      </svg>
                      {isEn ? `New Year ${targetYear}` : `${thaiZodiac} ${buddhistYearThai}`}
                    </span>
                  </>
                ) : isWinter ? (
                  <>
                    <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#6D4AFF]/88 backdrop-blur-md border border-[#B9A7FF]/45 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#FFF8EE] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.35)]">
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#F6E4B7]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                        <path d="M12 2V22M3.3 7L20.7 17M20.7 7L3.3 17M12 6L9.5 8.5M12 6L14.5 8.5M12 18L9.5 15.5M12 18L14.5 15.5" />
                      </svg>
                      Winter &amp; Christmas 2026
                    </span>
                    <span className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#6D4AFF]/12 dark:bg-[#B9A7FF]/15 border border-[#6D4AFF]/25 dark:border-[#B9A7FF]/30 text-[9.5px] font-semibold tracking-[0.12em] uppercase text-[#6D4AFF] dark:text-[#B9A7FF]">
                      <svg viewBox="0 0 24 24" className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
                        <path d="M12 2V22M3.3 7L20.7 17M20.7 7L3.3 17" />
                      </svg>
                      Winter 2026
                    </span>
                  </>
                ) : null}
              </div>
            )}

            {banners.length > 1 && (
              <div className="sm:hidden pointer-events-auto flex items-center gap-1 px-1.5 py-1 rounded-full bg-[#1A1726]/85 border border-[#B9A7FF]/28 shadow-[0_10px_24px_-10px_rgba(15,14,21,0.42)]">
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  aria-label={
                    isEn
                      ? isPaused
                        ? 'Resume auto-slide'
                        : 'Pause auto-slide'
                      : isPaused
                        ? 'เล่นสไลด์อัตโนมัติ'
                        : 'หยุดสไลด์ชั่วคราว'
                  }
                  className="w-7 h-7 rounded-lg bg-white/12 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={isEn ? 'Previous banner' : 'แบนเนอร์ก่อนหน้า'}
                  className="w-7 h-7 rounded-lg bg-white/12 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <div className="flex items-center gap-1 px-1">
                  {banners.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={isEn ? `Select banner ${idx + 1}` : `เลือกแบนเนอร์ ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-[width,background-color] duration-300 cursor-pointer ${
                        idx === safeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/45'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={isEn ? 'Next banner' : 'แบนเนอร์ถัดไป'}
                  className="w-7 h-7 rounded-lg bg-white/12 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Primary Quick Action CTAs */}
          <nav
            aria-label={isEn ? 'Quick actions' : 'ทางลัดหลัก'}
            className="pointer-events-auto grid grid-cols-3 sm:flex items-center gap-1.5 sm:gap-2"
          >
            <a
              href="/schedule"
              onClick={(e) => {
                if (onNavigateInternal && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  onNavigateInternal('/schedule');
                }
              }}
              className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-4 rounded-xl bg-[#6D4AFF] hover:bg-[#8E202A] text-white text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_10px_24px_-8px_rgba(109,74,255,0.6)] border border-[#E6C77A]/35 transition-colors whitespace-nowrap"
            >
              <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Schedule' : 'ดูตารางงาน'}</span>
            </a>

            <a
              href="/HNY2027/"
              className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-4 rounded-xl bg-[#0C1B38]/92 hover:bg-[#142A52] text-[#F9E8BC] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_10px_24px_-8px_rgba(7,16,34,0.65)] border border-[#C5B6FF]/50 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C5B6FF] shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Campaign' : 'ร่วมแคมเปญ'}</span>
            </a>

            <a
              href="#today-update"
              onClick={(e) => {
                const target = document.getElementById('today-update');
                if (target) {
                  e.preventDefault();
                  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else if (
                  onNavigateInternal &&
                  !e.metaKey &&
                  !e.ctrlKey &&
                  !e.shiftKey &&
                  !e.altKey
                ) {
                  e.preventDefault();
                  onNavigateInternal('/schedule');
                }
              }}
              className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-4 rounded-xl bg-[#FFFBF4]/92 sm:bg-[#1A1726]/75 hover:bg-white sm:hover:bg-[#1A1726]/90 sm:backdrop-blur-md text-[#4930A8] sm:text-[#F4F3F8] dark:bg-[#1A1726]/85 dark:text-[#F4F3F8] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_10px_24px_-8px_rgba(15,14,21,0.35)] border border-[#CEC9DE] sm:border-[#B9A7FF]/35 transition-colors whitespace-nowrap"
            >
              <Newspaper className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{isEn ? 'Updates' : 'อัปเดตล่าสุด'}</span>
            </a>
          </nav>

          {banners.length > 1 && (
            <div className="hidden sm:flex pointer-events-auto items-center gap-1.5 sm:gap-2 px-2 py-1.5 rounded-xl bg-[#1A1726]/70 backdrop-blur-md border border-[#B9A7FF]/35 shadow-[0_10px_24px_-10px_rgba(15,14,21,0.42),inset_0_1px_0_rgba(255,255,255,0.14)] shrink-0">
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={
                  isEn
                    ? isPaused
                      ? 'Resume auto-slide'
                      : 'Pause auto-slide'
                    : isPaused
                      ? 'เล่นสไลด์อัตโนมัติ'
                      : 'หยุดสไลด์ชั่วคราว'
                }
                className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label={isEn ? 'Previous banner' : 'แบนเนอร์ก่อนหน้า'}
                className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 px-1">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={isEn ? `Select banner ${idx + 1}` : `เลือกแบนเนอร์ ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-[width,background-color,box-shadow] duration-300 cursor-pointer ${
                      idx === safeIndex
                        ? 'w-6 bg-white shadow-[0_0_10px_rgba(255,255,255,0.65)]'
                        : 'w-1.5 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleNext}
                aria-label={isEn ? 'Next banner' : 'แบนเนอร์ถัดไป'}
                className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
