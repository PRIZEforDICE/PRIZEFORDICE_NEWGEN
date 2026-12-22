import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Disc3,
  ExternalLink,
  Film,
  ListMusic,
  Music,
  Play,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useTouchBlockPreview } from '../hooks/useTouchBlockPreview';
import { cmsStore } from '../services/cmsStore';
import { WorkCategoryBlock, WorkItem, WorkSectionSlug } from '../types/cms';
import { resolveAppAssetUrl, resolveOptimizedImageUrl, resolveTrimmedLogoUrl } from '../utils/assetUrl';
import { DiceMark } from './DiceMark';
import { MediaPlate } from './MediaPlate';
import { ModalPortal } from './ModalPortal';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';
import { SmartMedia } from './SmartMedia';

const DEFAULT_DICETUBE_LOGO = '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png';
const DICETUBE_URL = '/dicetube';

interface WorksSectionProps {
  blocks: WorkCategoryBlock[];
  items: WorkItem[];
  activeSlug?: WorkSectionSlug;
  selectedWork: WorkItem | null;
  onSelectWork: (item: WorkItem | null) => void;
  onNavigateWorks: (path: string) => void;
  isFullPage?: boolean;
}

const SLUG_ICONS: Record<WorkSectionSlug, typeof Music> = {
  music: Music,
  albums: Disc3,
};

export function WorksSection({
  blocks,
  items,
  activeSlug,
  selectedWork,
  onSelectWork,
  onNavigateWorks,
  isFullPage = false,
}: WorksSectionProps) {
  const { isEn } = useLanguage();
  const [siteBrand, setSiteBrand] = useState(() => {
    const s = cmsStore.getSiteSettings();
    return {
      dicetubeLight: s.dicetubeLogo?.trim() || DEFAULT_DICETUBE_LOGO,
      dicetubeDark: s.dicetubeLogoDark?.trim() || s.dicetubeLogo?.trim() || DEFAULT_DICETUBE_LOGO,
      dicetubeScale: Math.max(0.7, Math.min(1.4, (s.mediaSizing?.dicetubeLogoScale ?? 100) / 100)),
    };
  });

  useEffect(() => {
    const sync = () => {
      const s = cmsStore.getSiteSettings();
      setSiteBrand({
        dicetubeLight: s.dicetubeLogo?.trim() || DEFAULT_DICETUBE_LOGO,
        dicetubeDark: s.dicetubeLogoDark?.trim() || s.dicetubeLogo?.trim() || DEFAULT_DICETUBE_LOGO,
        dicetubeScale: Math.max(0.7, Math.min(1.4, (s.mediaSizing?.dicetubeLogoScale ?? 100) / 100)),
      });
    };
    window.addEventListener('pfd-cms-updated', sync);
    return () => window.removeEventListener('pfd-cms-updated', sync);
  }, []);

  const [activeModalMedia, setActiveModalMedia] = useState<string | null>(null);
  const { isArmed, handleBlockAction, handleExternalLinkAction } = useTouchBlockPreview(activeSlug ?? 'hub');
  const activeBlock = useMemo(
    () => blocks.find((b) => b.slug === activeSlug),
    [blocks, activeSlug]
  );
  const pageContent = usePageContent('works', {
    eyebrow: 'WORKS & DISCOGRAPHY',
    heading: isEn ? 'DICE Songs & Albums' : 'ผลงานเพลงและอัลบั้มของน้องไดซ์',
    subtitle: isFullPage
      ? isEn
        ? 'Hey P’PRIZE! Explore all DICE singles in All Song and full albums here — plus head to DICETUBE for videos.'
        : 'สวัสดีพี่ไพรซ์ค้าบ มาฟังผลงานเพลงครบทุกซิงเกิลและอัลบั้มของน้องไดซ์กันได้เลย ส่วนคลังวิดีโอแยกไปรับชมต่อที่ DICETUBE นะค้าบ'
      : isEn
        ? 'Hey P’PRIZE! Explore all DICE singles in All Song and full albums here.'
        : 'สวัสดีพี่ไพรซ์ค้าบ มาฟังผลงานเพลงครบทุกซิงเกิลและอัลบั้มของน้องไดซ์กันได้เลยค้าบ',
  });

  const filteredWorks = useMemo(() => {
    if (!activeSlug) {
      if (isFullPage) return items;
      const homeSelected = items.filter((w) => w.featuredOnHome === true);
      if (homeSelected.length > 0) return homeSelected;
      const fallbackFeatured = items.filter((w) => w.isFeatured);
      return (fallbackFeatured.length > 0 ? fallbackFeatured : items).slice(0, 3);
    }
    return items.filter((w) => w.categorySlug === activeSlug);
  }, [items, activeSlug, isFullPage]);

  const showCategoryHub = isFullPage && !activeSlug;

  if (pageContent.isHidden) return null;

  return (
    <section
      id="works"
      className={
        isFullPage
          ? 'pt-20 sm:pt-28 pb-12 sm:pb-16'
          : 'pfd-cv-section py-9 sm:py-16 border-t border-white/55 dark:border-white/10'
      }
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.35 }}
        className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-8"
      >
        {/* Page / Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-5">
          <div className="space-y-1.5 sm:space-y-2 max-w-2xl">
            {activeBlock ? (
              <button
                type="button"
                onClick={() => onNavigateWorks('/works')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isEn ? 'Back to All Works' : 'กลับไปหน้ารวมเมนูผลงาน'}</span>
              </button>
            ) : (
              <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-fuchsia-600 dark:text-fuchsia-400">
                <DiceMark className="w-4 h-4" pips={4} colorful />
                <span>{pageContent.eyebrow}</span>
              </p>
            )}

            {isFullPage ? (
              <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                {activeBlock ? activeBlock.label : pageContent.heading}
              </h1>
            ) : (
              <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
                {activeBlock ? activeBlock.label : pageContent.heading}
              </h2>
            )}
            <p className="text-sm sm:text-base text-[#5B576C] dark:text-[#B4AFC9] leading-[1.75] max-w-[65ch]">
              {activeBlock ? activeBlock.description : pageContent.subtitle}
            </p>
          </div>

          {!isFullPage && (
            <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-end">
              <a
                href="/works"
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    onNavigateWorks('/works');
                  }
                }}
                className="px-5 py-2.5 rounded-full pfd-glass-btn text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] hover:border-[#6D4AFF] transition-colors cursor-pointer inline-flex items-center"
              >
                {isEn ? 'All Song & Album →' : 'ดู All Song & Album →'}
              </a>
            </div>
          )}
        </div>

        {/* /works Hub: Menu Blocks Grid */}
        {showCategoryHub ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
              {blocks.map((block, idx) => {
                const Icon = SLUG_ICONS[block.slug] ?? Music;
                const count = items.filter((i) => i.categorySlug === block.slug).length;
                const faceNum = ((idx % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6;
                const palette = [
                  {
                    top: 'from-[#6D4AFF] to-[#9D82FF]',
                    iconBg: 'bg-[#F1ECFF] dark:bg-[#221B3A] text-[#6D4AFF] dark:text-[#D5C9FF] group-hover:bg-[#6D4AFF]',
                    accent: 'text-[#6D4AFF] dark:text-[#B9A7FF]',
                  },
                  {
                    top: 'from-[#0EA5E9] to-[#38BDF8]',
                    iconBg: 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 group-hover:bg-sky-500',
                    accent: 'text-sky-600 dark:text-sky-400',
                  },
                ][idx % 2];

                return (
                  <a
                    key={block.slug}
                    href={block.href}
                    data-pfd-block={`works-hub-${block.slug}`}
                    data-touch-armed={isArmed(`works-hub-${block.slug}`) ? 'true' : undefined}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        handleBlockAction(
                          `works-hub-${block.slug}`,
                          () => onNavigateWorks(block.href),
                          e
                        );
                      }
                    }}
                    className="group relative overflow-hidden text-left rounded-2xl sm:rounded-3xl pfd-glass-card hover:border-[#6D4AFF] flex flex-col justify-between transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-14px_rgba(109,74,255,0.24)] cursor-pointer min-w-0"
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0 inset-x-0 z-10 h-1 bg-gradient-to-r ${palette.top}`}
                    />

                    {block.coverImage && (
                      <div className="aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-[#171326] border-b border-[#E6E3EF] dark:border-[#282438]">
                        <SmartMedia
                          src={block.coverImage}
                          alt={block.label}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                    )}

                    <div className="p-3 sm:p-6 space-y-2.5 sm:space-y-4 flex-1 flex flex-col justify-between min-w-0">
                      <div className="flex items-center justify-between gap-1 pt-0.5">
                        <div
                          className={`w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl inline-flex items-center justify-center group-hover:text-white transition-colors shrink-0 ${palette.iconBg}`}
                        >
                          <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                        <div className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <span className="text-[10px] sm:text-xs font-semibold text-[#5B576C] dark:text-[#B4AFC9] tabular-nums truncate">
                            {count} {isEn ? (count === 1 ? 'item' : 'items') : 'รายการ'}
                          </span>
                          <DiceMark className="hidden sm:block w-4 h-4 shrink-0" pips={faceNum} colorful />
                        </div>
                      </div>

                      <div className="space-y-1 sm:space-y-1.5 min-w-0">
                        <p className={`text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider truncate ${palette.accent}`}>
                          {block.englishLabel}
                        </p>
                        <h3 className="text-sm sm:text-xl font-bold leading-[1.35] sm:leading-[1.45] pb-[2px] text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#D5C9FF] transition-colors line-clamp-2">
                          <span className="pfd-card-title">{block.label}</span>
                        </h3>
                        <p className="text-[11px] sm:text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.55] sm:leading-[1.75] line-clamp-2">
                          {block.description}
                        </p>
                      </div>

                      <div className={`pt-2 sm:pt-3 border-t border-[#E6E3EF] dark:border-[#282438] flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold ${palette.accent}`}>
                        <span className="truncate">{isEn ? `View` : `ดูหมวดนี้`}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>

            {/* Cinematic DICETUBE Video Portal Spotlight */}
            <a
              href={DICETUBE_URL}
              data-pfd-block="works-dicetube-hero"
              data-touch-armed={isArmed('works-dicetube-hero') ? 'true' : undefined}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                handleBlockAction('works-dicetube-hero', () => onNavigateWorks(DICETUBE_URL));
              }}
              className="group relative block overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br from-[#0F0B1D]/88 via-[#1C1239]/86 to-[#2D144E]/88 backdrop-blur-2xl backdrop-saturate-150 p-7 sm:p-9 text-white shadow-[0_24px_56px_-18px_rgba(73,48,168,0.55),inset_0_1px_0_rgba(255,255,255,0.2)] hover:-translate-y-0.5 transition-transform duration-200"
            >
              {/* Ambient Cinema Light Blooms (pure radial gradients — zero blur-3xl) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full opacity-70 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  background:
                    'radial-gradient(circle, rgba(109,74,255,0.38) 0%, transparent 70%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 right-8 w-96 h-96 rounded-full opacity-65 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  background:
                    'radial-gradient(circle, rgba(244,63,94,0.28) 0%, rgba(217,70,239,0.14) 45%, transparent 72%)',
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-[#6D4AFF] via-rose-500 to-amber-400"
              />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
                <div className="space-y-4 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold tracking-wider uppercase text-rose-300">
                      <Sparkles className="w-3 h-3" />
                      <span>DICE VIDEO PLATFORM</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-white/70">
                      <Film className="w-3.5 h-3.5 text-[#B9A7FF]" />
                      <span className="pfd-card-title">{isEn ? 'Official & Fan Archive Portal' : 'ศูนย์รวมคลังวิดีโอของ DICE'}</span>
                    </span>
                  </div>

                  {/* Crisp White DICETUBE Wordmark */}
                  <div className="relative flex items-center py-1">
                    <img
                      src={resolveTrimmedLogoUrl(siteBrand.dicetubeDark, 640)}
                      alt="DICETUBE"
                      loading="lazy"
                      decoding="async"
                      style={{ height: `${Math.round(Math.max(26, Math.min(54, 40 * siteBrand.dicetubeScale)))}px` }}
                      onError={(e) => {
                        const el = e.currentTarget;
                        const direct = resolveAppAssetUrl(siteBrand.dicetubeDark);
                        if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                          el.dataset.fb = '1';
                          el.src = direct;
                        }
                      }}
                      className={`w-auto max-w-[260px] object-contain object-left group-hover:scale-[1.03] transition-[height,transform] duration-300 ${
                        siteBrand.dicetubeDark.includes('PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png') ? 'invert' : ''
                      }`}
                    />
                  </div>

                  <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                    {isEn
                      ? 'Watch official Music Videos, Performance Stages, Vlog, Behind the Scenes, Documentary, DICE TO MEET YOU, and REACTION episodes all in one cinema hub.'
                      : 'รับชมคลังวิดีโอครบทุกโมเมนต์ ทั้ง MV, Live Performance, Vlog, BTS, Documentary, DICE TO MEET YOU และ REACTION บนแพลตฟอร์มเฉพาะของ DICE'}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {['MV & Live Stage', 'Vlog & BTS', 'Documentary', 'DICE TO MEET YOU', 'REACTION'].map(
                      (tag) => (
                        <span
                          key={tag}
                          className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-white/90"
                        >
                          {tag}
                        </span>
                      )
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-4 shrink-0">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-rose-500 via-fuchsia-500 to-[#6D4AFF] p-0.5 shadow-[0_14px_34px_-6px_rgba(244,63,94,0.65)] group-hover:scale-105 transition-transform duration-300">
                    <div className="w-full h-full rounded-full bg-[#160F2B]/85 flex items-center justify-center">
                      <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white text-white ml-1" />
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#1A1333] group-hover:bg-[#EFEAFF] text-xs font-bold shadow-md transition-colors whitespace-nowrap">
                    <span>{isEn ? 'Watch on DICETUBE' : 'เข้าชม DICETUBE'}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  </span>
                </div>
              </div>
            </a>
          </div>
        ) : (
          <>
            {/* Quick Category Switcher Strip on Sub-Pages or Homepage Preview */}
            <div className="flex flex-wrap items-center gap-2 pb-1">
              {blocks.map((block) => (
                <button
                  key={block.slug}
                  type="button"
                  onClick={() => onNavigateWorks(block.href)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeSlug === block.slug
                      ? 'bg-[#6D4AFF]/90 border-[#6D4AFF] text-white shadow-xs'
                      : 'pfd-glass-btn text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF]'
                  }`}
                >
                  {block.label}
                </button>
              ))}
              {isFullPage && (
                <a
                  href={DICETUBE_URL}
                  aria-label="DICETUBE"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                    e.preventDefault();
                    onNavigateWorks(DICETUBE_URL);
                  }}
                  className="group inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full pfd-glass-btn hover:border-[#6D4AFF] transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3 h-3 fill-rose-500 text-rose-500 shrink-0" />
                  <span className="relative flex items-center shrink-0">
                    <img
                      src={resolveTrimmedLogoUrl(siteBrand.dicetubeLight, 480)}
                      alt="DICETUBE"
                      loading="lazy"
                      decoding="async"
                      style={{ height: `${Math.round(Math.max(13, Math.min(22, 16 * siteBrand.dicetubeScale)))}px` }}
                      onError={(e) => {
                        const el = e.currentTarget;
                        const direct = resolveAppAssetUrl(siteBrand.dicetubeLight);
                        if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                          el.dataset.fb = '1';
                          el.src = direct;
                        }
                      }}
                      className="w-auto max-w-[104px] object-contain dark:hidden transition-[height] duration-300"
                    />
                    <img
                      src={resolveTrimmedLogoUrl(siteBrand.dicetubeDark, 480)}
                      alt="DICETUBE"
                      loading="lazy"
                      decoding="async"
                      style={{ height: `${Math.round(Math.max(13, Math.min(22, 16 * siteBrand.dicetubeScale)))}px` }}
                      onError={(e) => {
                        const el = e.currentTarget;
                        const direct = resolveAppAssetUrl(siteBrand.dicetubeDark);
                        if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                          el.dataset.fb = '1';
                          el.src = direct;
                        }
                      }}
                      className={`w-auto max-w-[104px] object-contain hidden dark:block transition-[height] duration-300 ${
                        siteBrand.dicetubeDark.includes('PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png') ? 'dark:invert' : ''
                      }`}
                    />
                  </span>
                  <ExternalLink className="w-3 h-3 text-[#6D4AFF] dark:text-[#C5B6FF]" />
                </a>
              )}
            </div>

            {/* Category Cover Banner & Extra Images if uploaded by Admin */}
            {activeBlock && (activeBlock.coverImage || (activeBlock.images && activeBlock.images.length > 0)) && (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
                {[activeBlock.coverImage, ...(activeBlock.images ?? [])]
                  .filter((img): img is string => Boolean(img))
                  .map((imgUrl, idx) => (
                    <div
                      key={`${activeBlock.slug}-img-${idx}`}
                      className="aspect-[16/9] rounded-2xl overflow-hidden border border-[#E6E3EF] dark:border-[#282438] bg-[#171326]"
                    >
                      <SmartMedia
                        src={imgUrl}
                        alt={`${activeBlock.label} ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
              </div>
            )}

            {/* Works Items Grid */}
            {filteredWorks.length === 0 ? (
              <div className="rounded-2xl pfd-glass-surface p-12 text-center text-sm text-[#5B576C] dark:text-[#B4AFC9]">
                {isEn ? 'No items in this category yet.' : 'ยังไม่มีผลงานในหมวดหมู่นี้'}
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
                {filteredWorks.map((work) => (
                  <article
                    key={work.id}
                    data-pfd-block={`work-${work.id}`}
                    data-touch-armed={isArmed(`work-${work.id}`) ? 'true' : undefined}
                    onClick={(e) =>
                      handleBlockAction(
                        `work-${work.id}`,
                        () => {
                          setActiveModalMedia(null);
                          onSelectWork(work);
                        },
                        e
                      )
                    }
                    className="group rounded-2xl pfd-glass-card overflow-hidden flex flex-col cursor-pointer transition-[border-color,box-shadow] hover:border-[#6D4AFF]/55 hover:shadow-[0_20px_44px_-16px_rgba(109,74,255,0.24)] min-w-0"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden">
                      <MediaPlate
                        src={work.thumbnail}
                        alt={work.title}
                        variant={work.visualVariant}
                        label={work.category}
                        accentNumber={work.accentNumber}
                        className="w-full h-full"
                        imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>

                    <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between gap-2 sm:gap-4 min-w-0">
                      <div className="space-y-1 sm:space-y-2 min-w-0">
                        <div className="flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs text-[#5B576C] dark:text-[#B4AFC9] min-w-0">
                          <span className="font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] truncate">
                            {work.category}
                          </span>
                          <span aria-hidden="true" className="hidden sm:inline">·</span>
                          <span className="hidden sm:inline tabular-nums shrink-0">{work.releaseDate}</span>
                        </div>

                        <h3 className="text-[13px] sm:text-lg font-bold leading-[1.35] sm:leading-[1.45] pb-[2px] text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF] transition-colors line-clamp-2">
                          <span className="pfd-card-title">{work.title}</span>
                        </h3>

                        <p className="text-[11px] sm:text-xs font-medium text-[#4930A8] dark:text-[#D5C9FF] truncate">
                          {work.subtitle}
                        </p>

                        <p className="hidden sm:block text-sm text-[#5B576C] dark:text-[#B4AFC9] line-clamp-2 leading-[1.75]">
                          {work.description}
                        </p>
                      </div>

                      <div className="pt-2 sm:pt-3 border-t border-[#E6E3EF] dark:border-[#282438] flex items-center justify-between gap-1 text-[10px] sm:text-xs">
                        <span className="tabular-nums text-[#5B576C] dark:text-[#B4AFC9] truncate">
                          {work.durationOrFormat}
                        </span>
                        <span className="inline-flex items-center gap-0.5 sm:gap-1 font-semibold text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0">
                          <span className="hidden sm:inline">{isEn ? 'Details' : 'รายละเอียด'}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Compact DICETUBE Spotlight Banner (hidden on homepage) */}
            {!activeSlug && isFullPage && (
              <a
                href={DICETUBE_URL}
                data-pfd-block="works-dicetube-compact"
                data-touch-armed={isArmed('works-dicetube-compact') ? 'true' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  handleBlockAction('works-dicetube-compact', () => onNavigateWorks(DICETUBE_URL));
                }}
                className="group relative block overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-r from-[#110C22]/88 via-[#1E143D]/86 to-[#2B144C]/88 backdrop-blur-2xl backdrop-saturate-150 p-5 sm:p-7 text-white shadow-[0_18px_44px_-16px_rgba(73,48,168,0.45),inset_0_1px_0_rgba(255,255,255,0.18)] hover:-translate-y-0.5 transition-transform duration-200"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-16 w-72 h-72 rounded-full opacity-70 group-hover:opacity-100 transition-opacity duration-300"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(244,63,94,0.28) 0%, rgba(217,70,239,0.12) 45%, transparent 72%)',
                  }}
                />
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-[#6D4AFF] text-white inline-flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="relative flex items-center shrink-0">
                          <img
                            src={resolveTrimmedLogoUrl(siteBrand.dicetubeDark, 480)}
                            alt="DICETUBE"
                            loading="lazy"
                            decoding="async"
                            style={{ height: `${Math.round(Math.max(18, Math.min(34, 24 * siteBrand.dicetubeScale)))}px` }}
                            onError={(e) => {
                              const el = e.currentTarget;
                              const direct = resolveAppAssetUrl(siteBrand.dicetubeDark);
                              if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                                el.dataset.fb = '1';
                                el.src = direct;
                              }
                            }}
                            className={`w-auto max-w-[160px] object-contain object-left transition-[height] duration-300 ${
                              siteBrand.dicetubeDark.includes('PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png') ? 'invert' : ''
                            }`}
                          />
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-semibold tracking-wider uppercase text-rose-200">
                          VIDEO ARCHIVE
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-2xl">
                        {isEn
                          ? 'Stream DICE MVs, Vlog, BTS, Documentary, DICE TO MEET YOU & REACTION videos on prizefordice.com/dicetube.'
                          : 'รวมคลิป MV, Vlog, BTS, Documentary, DICE TO MEET YOU และ REACTION ของ DICE ไว้ครบจบที่ prizefordice.com/dicetube'}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#1A1333] group-hover:bg-[#EFEAFF] text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 self-start md:self-center">
                    <span>{isEn ? 'Open DICETUBE' : 'เปิดดู DICETUBE'}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  </span>
                </div>
              </a>
            )}
          </>
        )}
      </motion.div>

      {/* Work Detail Modal */}
      <ModalPortal isLocked={Boolean(selectedWork)}>
        <AnimatePresence>
          {selectedWork && (
            <motion.div
              key="work-detail-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-[#22212A]/50 dark:bg-black/75 backdrop-blur-sm"
              onClick={() => onSelectWork(null)}
              role="dialog"
              aria-modal="true"
              aria-label={selectedWork.title}
            >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl pfd-glass-modal overflow-hidden"
            >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E6E3EF] dark:border-[#282438] shrink-0">
              <span className="text-xs font-semibold text-[#6D4AFF] dark:text-[#B9A7FF]">
                {selectedWork.category} · {selectedWork.releaseDate}
              </span>
              <button
                type="button"
                onClick={() => onSelectWork(null)}
                aria-label={isEn ? 'Close work details' : 'ปิดรายละเอียดผลงาน'}
                className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#777584] hover:text-[#22212A] dark:hover:text-[#F4F3F8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <div className="aspect-[16/9] rounded-xl overflow-hidden bg-[#171326]">
                <MediaPlate
                  src={activeModalMedia ?? selectedWork.thumbnail}
                  alt={selectedWork.title}
                  variant={selectedWork.visualVariant}
                  label={selectedWork.category}
                  accentNumber={selectedWork.accentNumber}
                  className="w-full h-full"
                />
              </div>

              {selectedWork.images && selectedWork.images.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#5B576C] dark:text-[#B4AFC9]">
                    {isEn ? 'Gallery Photos' : 'รูปภาพประกอบผลงาน'}
                  </p>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {[selectedWork.thumbnail, ...selectedWork.images]
                      .filter((url): url is string => Boolean(url))
                      .map((url, idx) => {
                        const isSelectedImg = (activeModalMedia ?? selectedWork.thumbnail) === url;
                        return (
                          <button
                            key={`${url}-${idx}`}
                            type="button"
                            onClick={() => setActiveModalMedia(url)}
                            className={`w-20 h-14 rounded-lg overflow-hidden border shrink-0 cursor-pointer transition-[border-color,opacity] ${
                              isSelectedImg
                                ? 'border-[#6D4AFF] ring-2 ring-[#6D4AFF]/40'
                                : 'border-[#E6E3EF] dark:border-[#282438] opacity-80 hover:opacity-100'
                            }`}
                          >
                            <SmartMedia src={url} alt={`${selectedWork.title} ${idx + 1}`} className="w-full h-full object-cover" />
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-[#22212A] dark:text-[#F4F3F8]">
                  {selectedWork.title}
                </h3>
                <p className="text-xs font-semibold text-[#4930A8] dark:text-[#D5C9FF]">
                  {selectedWork.subtitle} · {selectedWork.relatedArtist}
                </p>
                <p className="text-sm leading-[1.75] text-[#5B576C] dark:text-[#B4AFC9]">
                  {selectedWork.description}
                </p>
              </div>

              {selectedWork.tracklist && selectedWork.tracklist.length > 0 && (
                <div className="rounded-xl pfd-glass-subtle p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#4930A8] dark:text-[#D5C9FF]">
                    <ListMusic className="w-4 h-4" />
                    <span>
                      {isEn
                        ? `Tracklist (${selectedWork.tracklist.length} tracks)`
                        : `รายชื่อเพลงทั้งหมด (${selectedWork.tracklist.length} เพลง)`}
                    </span>
                  </div>
                  <div className="divide-y divide-[#E6E3EF]/70 dark:divide-white/10">
                    {selectedWork.tracklist.map((track) => (
                      <div
                        key={track.number}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-5 h-5 rounded-md pfd-glass-subtle text-[11px] font-bold text-[#6D4AFF] dark:text-[#D5C9FF] inline-flex items-center justify-center shrink-0 tabular-nums">
                            {track.number}
                          </span>
                          <span className="font-medium text-[#22212A] dark:text-[#F4F3F8] truncate">
                            {track.title}
                          </span>
                        </div>
                        {track.linkUrl && (
                          <a
                            href={track.linkUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full pfd-glass-btn text-[11px] font-semibold text-[#4930A8] dark:text-[#D5C9FF] hover:border-[#6D4AFF] shrink-0"
                          >
                            <span>{isEn ? 'Listen' : 'ฟังเพลง'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[#E6E3EF] dark:border-[#282438] flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#5B576C] dark:text-[#B4AFC9]">
                  {selectedWork.credits.join(' · ')}
                </p>
                <a
                  href={selectedWork.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#6D4AFF]/90 hover:bg-[#5B35F0] text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <span>
                    {isEn ? `Open on ${selectedWork.platformLabel}` : `เปิดบน ${selectedWork.platformLabel}`}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
            </motion.div>
          </motion.div>
          )}
        </AnimatePresence>
      </ModalPortal>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6">
        <PageCustomBlocks pageKey="works" onNavigate={onNavigateWorks} />
      </div>
    </section>
  );
}
