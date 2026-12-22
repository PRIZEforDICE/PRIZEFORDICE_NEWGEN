import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { PointerEvent, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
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
      className="relative w-full pt-[max(72px,calc(62px+env(safe-area-inset-top)))] pb-2.5 px-3.5 sm:p-0 sm:h-[58svh] sm:min-h-[360px] sm:max-h-[560px] lg:h-[100svh] lg:min-h-[560px] lg:max-h-[1080px] overflow-hidden bg-gradient-to-br from-[#F3ECFF]/55 via-white/30 to-[#EBF5FF]/55 dark:from-[#16112B]/60 dark:via-[#100C1E]/45 dark:to-[#181534]/60 select-none touch-pan-y"
    >
      <h1 className="sr-only">
        PRIZE FOR DICE — รวมข่าวสาร ตารางงาน และข้อมูลวง DICE (SONRAY MUSIC) โดยแฟนคลับ
      </h1>

      {/* Prismatic ambient refraction orbs inside Hero for Glass depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-[6%] w-[260px] h-[260px] sm:w-[420px] sm:h-[420px] lg:w-[460px] lg:h-[460px] rounded-full opacity-75 dark:opacity-50"
        style={{
          background:
            'radial-gradient(circle, rgba(109,74,255,0.24) 0%, rgba(217,70,239,0.12) 48%, transparent 74%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[6%] right-[4%] w-[260px] h-[240px] sm:w-[420px] sm:h-[380px] lg:w-[480px] lg:h-[440px] rounded-full opacity-70 dark:opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(14,165,233,0.22) 0%, rgba(16,185,129,0.1) 46%, transparent 74%)',
        }}
      />

      {/* Responsive Slide Frame: natural 16:10 card on mobile, edge-to-edge on tablet/desktop */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={resetBannerPointer}
        className="relative w-full aspect-[16/10] min-h-[205px] max-h-[380px] rounded-2xl border border-white/70 dark:border-white/12 shadow-[0_18px_42px_-16px_rgba(73,48,168,0.28)] dark:shadow-[0_20px_48px_-16px_rgba(0,0,0,0.65)] sm:aspect-auto sm:min-h-0 sm:max-h-none sm:h-full sm:rounded-none sm:border-0 sm:shadow-none overflow-hidden"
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
          className="hidden sm:block pointer-events-none absolute inset-x-0 top-0 h-28 lg:h-36 bg-gradient-to-b from-[#6D4AFF]/10 via-transparent to-transparent"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute inset-x-0 bottom-0 h-28 lg:h-40 bg-gradient-to-t from-[#120D22]/22 via-[#120D22]/6 to-transparent dark:from-black/50 dark:via-black/18"
        />
      </div>

      {/* Slide Controls: neatly stacked below image on mobile (never covers artwork), floating overlay on tablet/desktop */}
      {banners.length > 1 && (
        <div className="mt-2 sm:mt-0 sm:pointer-events-none sm:absolute sm:inset-x-0 sm:bottom-5 lg:bottom-7 z-20 sm:px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
            <span className="pointer-events-auto inline-flex items-center sm:px-3 sm:py-1.5 sm:rounded-xl sm:bg-black/45 sm:backdrop-blur-xl sm:backdrop-saturate-150 sm:border sm:border-white/25 sm:shadow-[0_10px_24px_-8px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.2)] text-[11px] sm:text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9] sm:text-white/95 tabular-nums pl-0.5">
              {String(safeIndex + 1).padStart(2, '0')} / {String(banners.length).padStart(2, '0')}
            </span>

            <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 px-1.5 sm:px-2 py-1 sm:py-1.5 rounded-full sm:rounded-xl bg-[#1A1628]/82 sm:bg-black/45 backdrop-blur-xl backdrop-saturate-150 border border-white/18 sm:border-white/25 shadow-[0_10px_24px_-10px_rgba(20,16,38,0.34),inset_0_1px_0_rgba(255,255,255,0.18)]">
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
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white/12 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPaused ? <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label={isEn ? 'Previous banner' : 'แบนเนอร์ก่อนหน้า'}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white/12 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <div className="flex items-center gap-1 sm:gap-1.5 px-1">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={isEn ? `Select banner ${idx + 1}` : `เลือกแบนเนอร์ ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-[width,background-color,box-shadow] duration-300 cursor-pointer ${
                      idx === safeIndex
                        ? 'w-5 sm:w-7 bg-white shadow-[0_0_10px_rgba(255,255,255,0.65)]'
                        : 'w-1.5 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleNext}
                aria-label={isEn ? 'Next banner' : 'แบนเนอร์ถัดไป'}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white/12 hover:bg-white/25 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
