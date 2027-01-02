import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Clock,
  Disc3,
  Film,
  Heart,
  MapPin,
  Play,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { cmsStore } from '../services/cmsStore';
import {
  ArtistMember,
  DiceRollPick,
  HeroBannerItem,
  LOCKED_COPYRIGHT,
  ScheduleEvent,
  TodayUpdateItem,
  WorkCategoryBlock,
  WorkItem,
} from '../types/cms';
import {
  getAdaptiveLogoClass,
  resolveAppAssetUrl,
  resolveOptimizedImageUrl,
} from '../utils/assetUrl';
import { DiceMark } from './DiceMark';
import { useBodyScrollLock } from './ModalPortal';
import { NativeQuickActionsStrip } from './NativeQuickActionsStrip';
import {
  getYouTubeThumbnailUrl,
  isAnyVideoUrl,
  isSafeHttpOrRelativeUrl,
} from './SmartMedia';
import { useSeasonalTheme } from '../hooks/useSeasonalTheme';
import { WinterGreetingStrip } from './WinterIllustrations';
import { DiceMerchSection } from './DiceMerchSection';
import { WithDiceWithLoveSection } from './WithDiceWithLoveSection';
import {
  getTodayIsoBkk,
  getUpcomingScheduleEvents,
  isScheduleEventToday,
} from '../utils/upcomingSchedule';

interface NativeMobileHomeProps {
  banners: HeroBannerItem[];
  todayUpdates: TodayUpdateItem[];
  dicePicks: DiceRollPick[];
  schedules: ScheduleEvent[];
  workBlocks: WorkCategoryBlock[];
  works: WorkItem[];
  members: ArtistMember[];
  artistLogo?: string;
  socialLinks: { label: string; handle: string; url: string }[];
  onNavigate: (href: string, targetId?: string) => void;
}

function triggerHaptic(ms = 6) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore unsupported vibration APIs
  }
}


function resolveUpdateMediaThumb(item: TodayUpdateItem): string {
  const rawImage = (item.image || '').trim();
  const explicitVideo = (item.videoUrl || '').trim();
  if (rawImage && !isAnyVideoUrl(rawImage)) {
    return resolveOptimizedImageUrl(rawImage, 640);
  }
  const ytThumb = getYouTubeThumbnailUrl(explicitVideo || rawImage);
  if (ytThumb) return ytThumb;
  return '';
}

function resolveUnitAccent(ev: ScheduleEvent): { dot: string; label: string; text: string } {
  const raw = `${(ev.artistTokens || []).join(' ')} ${ev.relatedArtist || ''} ${ev.title || ''}`.toUpperCase();
  if (raw.includes('DICERED')) {
    return {
      dot: 'bg-rose-500',
      label: 'DICERED',
      text: 'text-rose-600 dark:text-rose-400',
    };
  }
  if (raw.includes('DICEBLUE')) {
    return {
      dot: 'bg-sky-500',
      label: 'DICEBLUE',
      text: 'text-sky-600 dark:text-sky-400',
    };
  }
  return {
    dot: 'bg-[#6D4AFF]',
    label: 'DICE',
    text: 'text-[#6D4AFF] dark:text-[#B9A7FF]',
  };
}

export function NativeMobileHome({
  banners,
  todayUpdates,
  dicePicks,
  schedules,
  workBlocks,
  works,
  members,
  artistLogo,
  socialLinks,
  onNavigate,
}: NativeMobileHomeProps) {
  const { isEn } = useLanguage();
  const { isNewYear, isWinter, targetYear, buddhistYearThai, thaiZodiac } = useSeasonalTheme();

  // Hero carousel state
  const [heroIndex, setHeroIndex] = useState(0);
  const pointerStartXRef = useRef<number | null>(null);
  const pointerStartYRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  // Today Update detail sheet
  const [activeUpdate, setActiveUpdate] = useState<TodayUpdateItem | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>(() =>
    cmsStore.getLikedIds('today-update')
  );
  const updateDragControls = useDragControls();
  useBodyScrollLock(Boolean(activeUpdate));

  // Interactive compact Dice Roller
  const [diceIdx, setDiceIdx] = useState(0);
  const [isRolling, setIsRolling] = useState(false);
  const rollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setHeroIndex((prev) => (prev + 1) % banners.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const safeHeroIndex = banners.length > 0 ? heroIndex % banners.length : 0;

  const handleHeroPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    pointerStartXRef.current = e.clientX;
    pointerStartYRef.current = e.clientY;
    didSwipeRef.current = false;
  };

  const handleHeroPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (
      pointerStartXRef.current === null ||
      pointerStartYRef.current === null ||
      banners.length <= 1
    ) {
      pointerStartXRef.current = null;
      pointerStartYRef.current = null;
      return;
    }
    const dx = e.clientX - pointerStartXRef.current;
    const dy = e.clientY - pointerStartYRef.current;
    pointerStartXRef.current = null;
    pointerStartYRef.current = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      didSwipeRef.current = true;
      setHeroIndex((prev) =>
        dx < 0 ? (prev + 1) % banners.length : (prev - 1 + banners.length) % banners.length
      );
    }
  };

  // Strictly 2 upcoming schedules (including today if not completed/cancelled)
  const todayIsoBkk = getTodayIsoBkk();
  const upcomingSchedules = useMemo(
    () => getUpcomingScheduleEvents(schedules, todayIsoBkk, { limit: 2 }),
    [schedules, todayIsoBkk]
  );

  // Featured & recent works for horizontal album shelf
  const showcaseWorks = useMemo(() => {
    const featured = works.filter((w) => w.featuredOnHome || w.isFeatured);
    const others = works.filter((w) => !w.featuredOnHome && !w.isFeatured);
    return [...featured, ...others].slice(0, 12);
  }, [works]);

  const currentPick = dicePicks.length > 0 ? dicePicks[diceIdx % dicePicks.length] : null;
  const activeDiceFace = ((((currentPick?.face ?? 1) - 1) % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6;

  const handleRollDice = () => {
    if (dicePicks.length === 0 || isRolling) return;
    triggerHaptic(10);
    setIsRolling(true);
    if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
    rollTimerRef.current = window.setTimeout(() => {
      rollTimerRef.current = null;
      setDiceIdx((prev) => {
        if (dicePicks.length <= 1) return 0;
        let next = Math.floor(Math.random() * dicePicks.length);
        if (next === prev) next = (prev + 1) % dicePicks.length;
        return next;
      });
      setIsRolling(false);
    }, 360);
  };

  const handleToggleLike = (item: TodayUpdateItem) => {
    triggerHaptic(6);
    const nextLiked = cmsStore.toggleLikedLocal('today-update', item.id);
    setLikedIds((prev) => ({ ...prev, [item.id]: nextLiked }));
    void cmsStore.recordEngagement({
      scope: 'today-update',
      id: item.id,
      action: nextLiked ? 'like' : 'unlike',
      baselineLikes: item.likesCount,
      baselineViews: item.viewsCount,
    });
  };

  const handleOpenUpdateSheet = (item: TodayUpdateItem) => {
    triggerHaptic(5);
    setActiveUpdate(item);
    try {
      const key = `pfd_viewed_tu_${item.id}`;
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, '1');
        void cmsStore.recordEngagement({
          scope: 'today-update',
          id: item.id,
          action: 'view',
          baselineLikes: item.likesCount,
          baselineViews: item.viewsCount,
        });
      }
    } catch {
      // Ignore storage error
    }
  };

  const handleSheetDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 520) {
      setActiveUpdate(null);
    }
  };

  const openHref = (rawUrl: string) => {
    const safe = isSafeHttpOrRelativeUrl(rawUrl) ? rawUrl : '/';
    onNavigate(safe);
  };

  const appCardClass =
    'bg-white/95 dark:bg-[#15131E]/95 border border-[#EAE0D2]/85 dark:border-white/[0.08] shadow-[0_8px_24px_-14px_rgba(24,18,12,0.14)] dark:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.55)]';

  return (
    <div className="lg:hidden pt-[calc(52px+env(safe-area-inset-top)+24px)] pb-8 space-y-6">
      {/* 1. App Story Hero Carousel */}
      {banners.length > 0 && (
        <section aria-label={isEn ? 'Featured banners' : 'ไฮไลต์หน้าแรก'} className="px-4">
          <div
            onPointerDown={handleHeroPointerDown}
            onPointerUp={handleHeroPointerUp}
            onPointerCancel={() => {
              pointerStartXRef.current = null;
              pointerStartYRef.current = null;
            }}
            className="relative w-full aspect-[16/9.6] rounded-[26px] overflow-hidden bg-[#101B16] ring-1 ring-black/[0.06] dark:ring-white/[0.1] shadow-[0_18px_36px_-18px_rgba(18,14,10,0.34)] dark:shadow-[0_22px_44px_-18px_rgba(0,0,0,0.72)] touch-pan-y select-none"
          >
            <motion.div
              animate={{ x: `-${safeHeroIndex * 100}%` }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex w-full h-full"
            >
              {banners.map((banner, idx) => {
                const safeHref = isSafeHttpOrRelativeUrl(banner.linkUrl) ? banner.linkUrl : '/';
                const isExternal = safeHref.startsWith('http');
                const directUrl = resolveAppAssetUrl(banner.image);
                const optUrl = resolveOptimizedImageUrl(banner.image, 800);
                const isVideo = isAnyVideoUrl(banner.image);
                const isUnifiedLogo = directUrl.includes('PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png');

                return (
                  <a
                    key={banner.id}
                    href={safeHref}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    onClick={(e) => {
                      if (didSwipeRef.current) {
                        e.preventDefault();
                        didSwipeRef.current = false;
                        return;
                      }
                      if (!isExternal) {
                        e.preventDefault();
                        onNavigate(safeHref);
                      }
                    }}
                    className={`relative w-full h-full shrink-0 flex items-center justify-center ${
                      isUnifiedLogo
                        ? 'bg-[linear-gradient(135deg,#F7EFE8_0%,#FFFFFF_52%,#EAF2EE_100%)] dark:bg-[linear-gradient(135deg,#12231C_0%,#0E1A15_55%,#241315_100%)] px-8'
                        : ''
                    }`}
                  >
                    {isVideo ? (
                      <video
                        src={idx === safeHeroIndex ? directUrl : undefined}
                        muted
                        autoPlay={idx === safeHeroIndex}
                        loop
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={isUnifiedLogo ? optUrl : directUrl}
                        alt={banner.imageAlt}
                        referrerPolicy="no-referrer"
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        draggable={false}
                        onError={(e) => {
                          const el = e.currentTarget;
                          if (el.dataset.fb !== '1' && directUrl && el.src !== directUrl) {
                            el.dataset.fb = '1';
                            el.src = directUrl;
                          }
                        }}
                        className={
                          isUnifiedLogo
                            ? `w-[72%] max-w-[230px] h-auto max-h-[110px] object-contain ${getAdaptiveLogoClass(banner.image)}`
                            : 'w-full h-full object-cover'
                        }
                      />
                    )}
                    {!isUnifiedLogo && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/28 to-transparent"
                      />
                    )}
                  </a>
                );
              })}
            </motion.div>

            {/* Translucent native pill dot indicators */}
            {banners.length > 1 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/28 backdrop-blur-md pointer-events-none">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={isEn ? `Slide ${idx + 1}` : `สไลด์ ${idx + 1}`}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setHeroIndex(idx);
                    }}
                    className={`pointer-events-auto h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === safeHeroIndex
                        ? 'w-5 bg-white shadow-xs'
                        : 'w-1.5 bg-white/55'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. Quick-Launch App Icon Dock (Wrapped Gift Tags) */}
      <NativeQuickActionsStrip onNavigate={(href) => onNavigate(href)} />

      {/* 2.5 Seasonal Showcase Card & Live Countdown (Winter only) */}
      {isWinter && (
        <div className="-mt-1">
          <WinterGreetingStrip isEn={isEn} />
        </div>
      )}

      {/* 2.6 #WithDICEWithLove Campaign Card (links to /HNY2027/ when unlocked) */}
      <WithDiceWithLoveSection variant="mobile" />

      {/* 3. Today Updates — Sleek Swipeable Feed Cards */}
      {todayUpdates.length > 0 && (
        <section aria-label="TODAY UPDATE" className="space-y-3">
          <div className="px-4 flex items-baseline justify-between gap-2">
            <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#1D1714] dark:text-[#FAF5EE]">
              {isEn ? 'Latest Updates' : 'อัปเดตล่าสุด'}
            </h2>
            <span className="text-[12px] font-medium text-[#7A6B5D] dark:text-[#A99F8E] tabular-nums">
              {todayUpdates.length} {isEn ? 'stories' : 'รายการ'}
            </span>
          </div>

          <div className="pfd-no-scrollbar flex items-stretch gap-3.5 overflow-x-auto px-4 pb-1 snap-x snap-mandatory scroll-px-4">
            {todayUpdates.map((item) => {
              const thumb = resolveUpdateMediaThumb(item);
              const isVideo = Boolean(item.videoUrl || isAnyVideoUrl(item.image) || item.mediaType === 'video');
              const isLiked = Boolean(likedIds[item.id]);
              const tagLabel = (item.tags?.[0] || 'UPDATE').replace(/^#/, '');

              return (
                <article
                  key={item.id}
                  onClick={() => handleOpenUpdateSheet(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenUpdateSheet(item);
                    }
                  }}
                  className={`pfd-native-tap active:scale-[0.985] transition-transform duration-150 ${appCardClass} snap-start shrink-0 w-[78vw] max-w-[300px] rounded-[24px] overflow-hidden flex flex-col cursor-pointer`}
                >
                  <div className="relative aspect-[16/9.6] w-full bg-[#101B16] overflow-hidden">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.imageAlt || item.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          const img = e.currentTarget;
                          const direct = resolveAppAssetUrl(item.image);
                          if (img.dataset.fb !== '1' && direct && img.src !== direct && !isAnyVideoUrl(direct)) {
                            img.dataset.fb = '1';
                            img.src = direct;
                          } else {
                            img.style.display = 'none';
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#4930A8] to-[#0E1915] text-white/75">
                        <Film className="w-7 h-7" />
                      </div>
                    )}
                    {isVideo && (
                      <span className="absolute right-3 bottom-3 w-9 h-9 rounded-full bg-black/55 backdrop-blur-md text-white flex items-center justify-center ring-1 ring-white/25">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-[#7A6B5D] dark:text-[#A99F8E] truncate">
                        <span className="font-semibold text-[#6D4AFF] dark:text-[#E5C582]">
                          {tagLabel}
                        </span>
                        {item.publishedDate && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">{item.publishedDate}</span>
                          </>
                        )}
                      </p>
                      <h3 className="text-[14.5px] font-bold leading-[1.35] text-[#221A15] dark:text-[#F8F3EC] line-clamp-2">
                        {item.title}
                      </h3>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#F0E7DB] dark:border-white/[0.07]">
                      <span className="text-[11.5px] font-medium text-[#7A6B5D] dark:text-[#A99F8E] truncate">
                        {item.authorName || 'PRIZE FOR DICE'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleLike(item);
                        }}
                        aria-label={isLiked ? 'Unlike' : 'Like'}
                        className={`inline-flex items-center justify-center gap-1 min-w-[44px] min-h-[36px] px-2 -mr-2 rounded-full text-[11.5px] font-semibold tabular-nums cursor-pointer active:scale-90 transition-transform ${
                          isLiked
                            ? 'text-rose-500'
                            : 'text-[#7A6B5D] dark:text-[#A99F8E]'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                        <span>{item.likesCount + (isLiked ? 1 : 0)}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Upcoming Schedule — Clean Inset Grouped List (Strictly 2 Upcoming Events) */}
      <section aria-label={isEn ? 'Upcoming Schedule' : 'ตารางงานที่กำลังจะมาถึง'} className="px-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#1D1714] dark:text-[#FAF5EE]">
            {isEn ? 'Upcoming Schedule' : 'ตารางงานใกล้ถึง'}
          </h2>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(5);
              onNavigate('/schedule');
            }}
            className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[#6D4AFF] dark:text-[#E5C582] min-h-[44px] px-1 -mr-1 cursor-pointer active:opacity-70"
          >
            <span>{isEn ? 'See all' : 'ดูทั้งหมด'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className={`${appCardClass} rounded-[24px] overflow-hidden`}>
          {upcomingSchedules.length === 0 ? (
            <div className="px-5 py-7 text-center space-y-2">
              <p className="text-[13px] font-semibold text-[#2E251F] dark:text-[#EAE2D6]">
                {isEn ? 'No upcoming events yet' : 'ยังไม่มีตารางงานที่กำลังจะมาถึง'}
              </p>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(5);
                  onNavigate('/schedule');
                }}
                className="inline-flex items-center gap-1 min-h-[40px] px-4 rounded-full bg-[#F5ECE1] dark:bg-white/[0.08] text-[12px] font-semibold text-[#6D4AFF] dark:text-[#E5C582] cursor-pointer"
              >
                <span>{isEn ? 'Open full calendar' : 'เปิดปฏิทินทั้งหมด'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            upcomingSchedules.map((ev, idx) => {
              const unit = resolveUnitAccent(ev);
              const isTodayEv = isScheduleEventToday(ev, todayIsoBkk);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(5);
                    onNavigate('/schedule', ev.id);
                  }}
                  className={`pfd-native-tap active:bg-[#F7EFE6] dark:active:bg-white/[0.05] w-full min-h-[82px] px-4 py-3.5 flex items-center gap-3.5 text-left transition-colors cursor-pointer ${
                    idx > 0 ? 'border-t border-[#F0E7DB] dark:border-white/[0.07]' : ''
                  }`}
                >
                  {/* Crisp Date Badge */}
                  <div
                    className={`w-[50px] h-[54px] rounded-[16px] flex flex-col items-center justify-center shrink-0 tabular-nums ${
                      isTodayEv
                        ? 'bg-[#6D4AFF] text-white shadow-[0_8px_18px_-10px_rgba(109,74,255,0.65)]'
                        : 'bg-[#F6EFE6] dark:bg-white/[0.07] text-[#1E1814] dark:text-[#F5EFE6]'
                    }`}
                  >
                    <span
                      className={`text-[9px] font-bold tracking-[0.08em] uppercase leading-none ${
                        isTodayEv ? 'text-white/90' : 'text-[#6D4AFF] dark:text-[#E5C582]'
                      }`}
                    >
                      {isTodayEv ? 'TODAY' : ev.monthShort}
                    </span>
                    <span className="text-[20px] font-bold leading-tight mt-0.5">
                      {ev.dayNumber}
                    </span>
                  </div>

                  {/* Event Details */}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[14px] font-bold text-[#221A15] dark:text-[#F8F3EC] leading-snug line-clamp-1">
                      {ev.title}
                    </p>
                    <p className="text-[11.5px] text-[#6B5B4E] dark:text-[#B5AB99] flex items-center gap-1.5 truncate">
                      <span className={`font-semibold ${unit.text}`}>{unit.label}</span>
                      {ev.timeDisplay && (
                        <>
                          <span aria-hidden="true">·</span>
                          <Clock className="w-3 h-3 shrink-0 opacity-70" />
                          <span className="truncate tabular-nums">{ev.timeDisplay}</span>
                        </>
                      )}
                    </p>
                    {ev.location && ev.location !== '-' && (
                      <p className="text-[11px] text-[#7C6D5F] dark:text-[#A09684] flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 shrink-0 opacity-70" />
                        <span className="truncate">{ev.location}</span>
                      </p>
                    )}
                  </div>

                  <ChevronRight className="w-4 h-4 text-[#B9A996] dark:text-[#5B7268] shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* 5. Compact Daily Dice Utility Card */}
      {currentPick && (
        <section aria-label={isEn ? 'Daily DICE pick' : 'ทอยลูกเต๋าสุ่มเมนู'} className="px-4">
          <div className={`${appCardClass} relative overflow-hidden rounded-[24px] p-3.5 flex items-center gap-3.5`}>
            <button
              type="button"
              onClick={handleRollDice}
              aria-label={isEn ? 'Roll dice' : 'ทอยลูกเต๋า'}
              className="pfd-native-tap active:scale-95 transition-transform w-[72px] h-[72px] rounded-[20px] bg-gradient-to-br from-[#FBF4EB] to-[#F1E6D8] dark:from-[#1B2F27] dark:to-[#13221C] ring-1 ring-[#E7D8C4] dark:ring-white/[0.1] flex flex-col items-center justify-center gap-1 shrink-0 cursor-pointer"
            >
              <motion.span
                animate={{ rotate: isRolling ? 360 : 0, scale: isRolling ? 0.88 : 1 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              >
                <DiceMark className="w-7 h-7" pips={activeDiceFace} colorful />
              </motion.span>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#4930A8] dark:text-[#E5C582]">
                <RefreshCw className={`w-2.5 h-2.5 ${isRolling ? 'animate-spin' : ''}`} />
                <span>{isEn ? 'Roll' : 'ทอย'}</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(5);
                openHref(currentPick.targetPath);
              }}
              className="pfd-native-tap active:opacity-80 min-w-0 flex-1 text-left space-y-0.5 cursor-pointer py-1"
            >
              <p className="text-[11px] font-semibold text-[#6D4AFF] dark:text-[#E5C582] truncate">
                {currentPick.category}
              </p>
              <p className="text-[14.5px] font-bold text-[#221A15] dark:text-[#F8F3EC] leading-snug line-clamp-2">
                {currentPick.title}
              </p>
              <p className="text-[11.5px] font-semibold text-[#6E5F52] dark:text-[#B5AB99] inline-flex items-center gap-0.5 pt-0.5">
                <span className="truncate">{currentPick.ctaLabel || (isEn ? 'Explore' : 'เปิดดู')}</span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              </p>
            </button>
          </div>
        </section>
      )}

      {/* 6. Works & Discography — Horizontal Album Shelf */}
      {showcaseWorks.length > 0 && (
        <section aria-label={isEn ? 'Works & Albums' : 'ผลงานเพลงและอัลบั้ม'} className="space-y-3">
          <div className="px-4 flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#1D1714] dark:text-[#FAF5EE]">
              {isEn ? 'Music & Albums' : 'ผลงานเพลง & อัลบั้ม'}
            </h2>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(5);
                onNavigate('/works');
              }}
              className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[#6D4AFF] dark:text-[#E5C582] min-h-[44px] px-1 -mr-1 cursor-pointer active:opacity-70"
            >
              <span>{isEn ? 'See all' : 'ดูทั้งหมด'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="pfd-no-scrollbar flex items-start gap-3.5 overflow-x-auto px-4 snap-x snap-mandatory scroll-px-4">
            {showcaseWorks.map((work) => {
              const cover = work.thumbnail || work.images?.[0] || '';
              const coverOpt = cover ? resolveOptimizedImageUrl(cover, 360) : '';
              return (
                <button
                  key={work.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(5);
                    onNavigate(`/works/${work.categorySlug}`, work.id);
                  }}
                  className="pfd-native-tap active:scale-[0.97] transition-transform duration-150 snap-start shrink-0 w-[142px] text-left space-y-2 cursor-pointer"
                >
                  <div className="relative aspect-square w-full rounded-[20px] overflow-hidden bg-[#EFE5D9] dark:bg-[#1F1B30] ring-1 ring-black/[0.05] dark:ring-white/[0.08] shadow-[0_12px_24px_-14px_rgba(24,18,12,0.28)]">
                    {coverOpt ? (
                      <img
                        src={coverOpt}
                        alt={work.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          const el = e.currentTarget;
                          const direct = resolveAppAssetUrl(cover);
                          if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                            el.dataset.fb = '1';
                            el.src = direct;
                          } else {
                            el.style.display = 'none';
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#6D4AFF] dark:text-[#E5C582]">
                        <Disc3 className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <div className="space-y-0.5 px-0.5">
                    <p className="text-[13px] font-bold text-[#221A15] dark:text-[#F8F3EC] leading-snug line-clamp-1">
                      {work.title}
                    </p>
                    <p className="text-[11px] text-[#7A6B5D] dark:text-[#A99F8E] truncate tabular-nums">
                      {work.category}
                      {work.releaseDate ? ` · ${work.releaseDate.slice(0, 4)}` : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sleek Paired Shortcut Row */}
          <div className="px-4 grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(5);
                onNavigate('/dicetube');
              }}
              className={`pfd-native-tap active:scale-[0.98] transition-transform ${appCardClass} rounded-[20px] p-3.5 flex items-center gap-3 text-left cursor-pointer min-h-[68px]`}
            >
              <span className="w-10 h-10 rounded-[14px] bg-[#FDF1F2] dark:bg-rose-950/50 text-[#B42D39] dark:text-rose-300 flex items-center justify-center shrink-0">
                <Film className="w-[19px] h-[19px]" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#221A15] dark:text-[#F8F3EC] truncate">
                  DICETUBE
                </p>
                <p className="text-[11px] text-[#7A6B5D] dark:text-[#A99F8E] truncate">
                  {isEn ? 'Videos & MV' : 'คลังวิดีโอ & MV'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(5);
                onNavigate(workBlocks[1]?.href || '/works/albums');
              }}
              className={`pfd-native-tap active:scale-[0.98] transition-transform ${appCardClass} rounded-[20px] p-3.5 flex items-center gap-3 text-left cursor-pointer min-h-[68px]`}
            >
              <span className="w-10 h-10 rounded-[14px] bg-[#EDF5F1] dark:bg-[#193027] text-[#1F4E3C] dark:text-[#96CEB5] flex items-center justify-center shrink-0">
                <Disc3 className="w-[19px] h-[19px]" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#221A15] dark:text-[#F8F3EC] truncate">
                  {isEn ? 'Albums' : 'อัลบั้มทั้งหมด'}
                </p>
                <p className="text-[11px] text-[#7A6B5D] dark:text-[#A99F8E] truncate tabular-nums">
                  {works.length} {isEn ? 'tracks & items' : 'รายการ'}
                </p>
              </div>
            </button>
          </div>
        </section>
      )}

      {/* 7. DICE Members — Circular Story Rail + Group Info Pair */}
      <section aria-label={isEn ? 'DICE Members' : 'สมาชิกวง DICE'} className="space-y-3">
        <div className="px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {artistLogo ? (
              <img
                src={resolveOptimizedImageUrl(artistLogo, 220)}
                alt="DICE"
                className={`h-[18px] w-auto object-contain shrink-0 ${getAdaptiveLogoClass(artistLogo)}`}
              />
            ) : (
              <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#1D1714] dark:text-[#FAF5EE]">
                DICE
              </h2>
            )}
            <span className="text-[12.5px] font-medium text-[#7A6B5D] dark:text-[#A99F8E] tabular-nums">
              · {members.length} {isEn ? 'members' : 'สมาชิก'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(5);
              onNavigate('/dice/members');
            }}
            className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-[#6D4AFF] dark:text-[#E5C582] min-h-[44px] px-1 -mr-1 cursor-pointer active:opacity-70"
          >
            <span>{isEn ? 'Profiles' : 'ประวัติทั้งหมด'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="pfd-no-scrollbar flex items-start gap-3.5 overflow-x-auto px-4 snap-x snap-mandatory scroll-px-4">
          {members.map((member) => {
            const photoOpt = member.photo ? resolveOptimizedImageUrl(member.photo, 200) : '';
            const ringClass =
              member.unit === 'DICERED'
                ? 'from-rose-400 to-rose-600'
                : member.unit === 'DICEBLUE'
                  ? 'from-[#3A7B60] to-[#4930A8]'
                  : 'from-[#B8323E] to-[#D4B06A]';

            return (
              <button
                key={member.id}
                type="button"
                onClick={() => {
                  triggerHaptic(5);
                  onNavigate('/dice/members');
                }}
                className="pfd-native-tap active:scale-95 transition-transform duration-150 snap-start shrink-0 w-[76px] flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <span className={`p-[2.5px] rounded-full bg-gradient-to-br ${ringClass} shadow-[0_6px_14px_-8px_rgba(24,18,12,0.3)]`}>
                  <span className="block w-[58px] h-[58px] rounded-full overflow-hidden bg-[#EFE5D9] dark:bg-[#1F1B30] border-2 border-[#FAF6F0] dark:border-[#0B1310]">
                    {photoOpt ? (
                      <img
                        src={photoOpt}
                        alt={member.stageName}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          const el = e.currentTarget;
                          const direct = resolveAppAssetUrl(member.photo);
                          if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                            el.dataset.fb = '1';
                            el.src = direct;
                          } else {
                            el.style.display = 'none';
                          }
                        }}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="w-full h-full flex items-center justify-center text-xs font-bold text-[#6D4AFF]">
                        {member.stageName.slice(0, 2)}
                      </span>
                    )}
                  </span>
                </span>
                <span className="text-[11.5px] font-semibold text-[#22212A] dark:text-[#F1E9DD] truncate max-w-full">
                  {member.stageName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Paired DICE Info Cards */}
        <div className="px-4 grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(5);
              onNavigate('/dice/information');
            }}
            className={`pfd-native-tap active:scale-[0.98] transition-transform ${appCardClass} rounded-[20px] p-4 text-left space-y-2 cursor-pointer`}
          >
            <span className="w-9 h-9 rounded-[12px] bg-[#F7EEE6] dark:bg-[#1C2F27] text-[#6D4AFF] dark:text-[#E5C582] flex items-center justify-center">
              <BookOpen className="w-[18px] h-[18px]" />
            </span>
            <div className="space-y-0.5">
              <p className="text-[13px] font-bold text-[#221A15] dark:text-[#F8F3EC] leading-snug">
                {isEn ? 'DICE History' : 'ประวัติและข้อมูลวง'}
              </p>
              <p className="text-[11px] text-[#7A6B5D] dark:text-[#A99F8E] line-clamp-1">
                {isEn ? 'Debut & facts' : 'เดบิวต์และข้อเท็จจริง'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(5);
              onNavigate('/dice/about');
            }}
            className={`pfd-native-tap active:scale-[0.98] transition-transform ${appCardClass} rounded-[20px] p-4 text-left space-y-2 cursor-pointer`}
          >
            <span className="w-9 h-9 rounded-[12px] bg-[#FCF4E3] dark:bg-amber-950/45 text-[#9A6E1C] dark:text-amber-300 flex items-center justify-center">
              <Sparkles className="w-[18px] h-[18px]" />
            </span>
            <div className="space-y-0.5">
              <p className="text-[13px] font-bold text-[#221A15] dark:text-[#F8F3EC] leading-snug">
                {isEn ? 'About DICE' : 'ความหมายของ DICE'}
              </p>
              <p className="text-[11px] text-[#7A6B5D] dark:text-[#A99F8E] line-clamp-1">
                {isEn ? 'Concept & fandom' : 'คอนเซ็ปต์และ PRIZE'}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* 7.5 Official DICE Merchandise — Swipeable Shelf (below Artist Information) */}
      <DiceMerchSection variant="mobile" />

      {/* 8. Official Socials & Quiet App Footer */}
      <footer className="px-4 pt-1 pb-2 space-y-3 text-center">
        {socialLinks.length > 0 && (
          <div className="pfd-no-scrollbar flex items-center justify-center gap-2 overflow-x-auto py-0.5">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="pfd-native-tap pfd-glass-btn shrink-0 inline-flex items-center gap-1 min-h-[34px] px-3 rounded-full text-[11px] font-semibold text-[#4930A8] dark:text-[#DFD5FF]"
              >
                <span>{social.label}</span>
                <ArrowUpRight className="w-3 h-3 opacity-70" />
              </a>
            ))}
          </div>
        )}
        {(isNewYear || isWinter) && (
          <p
            className={`text-[10px] tracking-[0.12em] ${
              isNewYear
                ? 'font-thai-royal text-[#8E2436] dark:text-[#ECCF84]'
                : 'font-xmas-serif uppercase tracking-[0.2em] text-[#6D4AFF] dark:text-[#B9A7FF]'
            }`}
          >
            {isNewYear
              ? isEn
                ? `Happy New Year ${targetYear} · PRIZE FOR DICE`
                : `สวัสดีปีใหม่ ${thaiZodiac} พ.ศ. ${buddhistYearThai} · PRIZE FOR DICE`
              : 'Winter & Christmas 2026 · PRIZE FOR DICE'}
          </p>
        )}
        <p className="text-[10.5px] text-[#7C6D5F] dark:text-[#9E9482]">
          {LOCKED_COPYRIGHT}
        </p>
      </footer>

      {/* Native Today Update Detail Bottom Sheet */}
      <AnimatePresence>
        {activeUpdate && (
          <div className="fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              key="native-update-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setActiveUpdate(null)}
              className="absolute inset-0 bg-black/45 backdrop-blur-xs"
            />
            <motion.div
              key="native-update-sheet"
              role="dialog"
              aria-modal="true"
              aria-label={activeUpdate.title}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              drag="y"
              dragControls={updateDragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={handleSheetDragEnd}
              className="pfd-glass-modal relative z-10 max-h-[85dvh] flex flex-col rounded-t-[32px] overflow-hidden pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-18px_48px_-12px_rgba(0,0,0,0.28)]"
            >
              <div
                onPointerDown={(e) => updateDragControls.start(e)}
                className="touch-none select-none shrink-0"
              >
                <div className="pt-3 pb-2 flex justify-center">
                  <span className="w-10 h-1.5 rounded-full bg-[#D0C2B0] dark:bg-white/25" />
                </div>
                <div className="px-5 pb-3 flex items-center justify-between gap-2">
                  <p className="text-[12px] font-bold text-[#6D4AFF] dark:text-[#E5C582] truncate">
                    {(activeUpdate.tags?.[0] || 'UPDATE').replace(/^#/, '')}
                    {activeUpdate.publishedDate ? ` · ${activeUpdate.publishedDate}` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveUpdate(null)}
                    onPointerDown={(e) => e.stopPropagation()}
                    aria-label={isEn ? 'Close' : 'ปิด'}
                    className="pfd-native-tap active:scale-90 transition-transform w-10 h-10 rounded-full bg-[#F3EAE0] dark:bg-white/[0.1] text-[#3B2E26] dark:text-[#F4ECE0] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="pfd-native-scroll flex-1 overflow-y-auto overscroll-contain px-4 pb-4 space-y-4">
                {resolveUpdateMediaThumb(activeUpdate) && (
                  <div className="aspect-[16/9.5] w-full rounded-2xl overflow-hidden bg-[#101B16]">
                    <img
                      src={resolveUpdateMediaThumb(activeUpdate)}
                      alt={activeUpdate.imageAlt || activeUpdate.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="text-[17px] font-bold leading-snug text-[#22212A] dark:text-[#FAF4EC]">
                    {activeUpdate.title}
                  </h3>
                  {activeUpdate.summary && (
                    <p className="text-[13.5px] leading-relaxed text-[#5D4F45] dark:text-[#C2B8A6]">
                      {activeUpdate.summary}
                    </p>
                  )}
                  <p className="text-[11.5px] text-[#756558] dark:text-[#AFA593] pt-1">
                    {activeUpdate.authorName || 'PRIZE FOR DICE'}
                    {activeUpdate.readTime ? ` · ${activeUpdate.readTime}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(activeUpdate)}
                    className={`pfd-native-tap min-h-[46px] px-4 rounded-2xl border inline-flex items-center justify-center gap-1.5 text-xs font-bold tabular-nums cursor-pointer ${
                      likedIds[activeUpdate.id]
                        ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-500/40 text-rose-600 dark:text-rose-300'
                        : 'bg-[#F5ECE1] dark:bg-[#262236] border-[#DFCEB7] dark:border-white/10 text-[#43372E] dark:text-[#E8DFD2]'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${likedIds[activeUpdate.id] ? 'fill-current' : ''}`}
                    />
                    <span>
                      {activeUpdate.likesCount + (likedIds[activeUpdate.id] ? 1 : 0)}
                    </span>
                  </button>

                  {activeUpdate.linkUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = activeUpdate.linkUrl;
                        setActiveUpdate(null);
                        openHref(target);
                      }}
                      className="pfd-native-tap flex-1 min-h-[46px] px-5 rounded-2xl bg-[#6D4AFF] hover:bg-[#8E202A] text-white text-[13px] font-bold inline-flex items-center justify-center gap-1.5 shadow-[0_10px_24px_-10px_rgba(109,74,255,0.55)] cursor-pointer"
                    >
                      <span>{isEn ? 'Open Details' : 'เปิดดูเพิ่มเติม'}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
