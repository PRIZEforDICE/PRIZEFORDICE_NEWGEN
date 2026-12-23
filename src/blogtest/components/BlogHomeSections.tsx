import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, PencilLine } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BlogArticle, BlogCategory, BlogSiteSettings } from '../types';
import {
  AlwaysDiceWordmarkSvg,
  DiceWordmarkSvg,
  ForDiceWordmarkSvg,
  PrizeWordmarkSvg,
  SafeEditorialImage,
  SequentialUnderlineText,
  SpinningPrismEmblem,
} from './BlogPrimitives';

const IMAGE_HOVER_CLASS =
  'transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06] group-data-[armed=true]:scale-[1.06]';

function SparkleAuthorAvatar() {
  return (
    <span
      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-[#60A5FA] via-[#8B5CF6] to-[#C084FC] inline-flex items-center justify-center shrink-0 shadow-[0_4px_16px_rgba(124,58,237,0.35)]"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-[18px] sm:h-[18px]" fill="white">
        <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
      </svg>
    </span>
  );
}

function AdminInlineButton({
  show,
  onClick,
}: {
  show: boolean;
  onClick: () => void;
}) {
  if (!show) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111111]/85 text-white text-[10px] font-semibold tracking-wider hover:bg-[#7C3AED] transition-colors cursor-pointer"
    >
      <PencilLine className="w-3 h-3" />
      แก้ไข
    </button>
  );
}

function segmentWords(text: string): string[] {
  const clean = String(text || '').trim();
  if (!clean) return [];
  try {
    const IntlAny = Intl as unknown as {
      Segmenter?: new (
        loc: string,
        opts: { granularity: 'word' }
      ) => { segment: (s: string) => Iterable<{ segment: string }> };
    };
    if (IntlAny.Segmenter) {
      const seg = new IntlAny.Segmenter('th', { granularity: 'word' });
      const out: string[] = [];
      for (const token of seg.segment(clean)) {
        if (token.segment) out.push(token.segment);
      }
      return out;
    }
  } catch {
    // fallback
  }
  return clean.split(/(\s+)/).filter(Boolean);
}

// Marquee rows use unified geometric dice-inspired SVG wordmarks across every word.

export function BlogHomeView({
  articles,
  categories,
  settings,
  isAdminMode,
  onOpenArticle,
  onNavigate,
  onEditArticle,
}: {
  articles: BlogArticle[];
  categories: BlogCategory[];
  settings: BlogSiteSettings;
  isAdminMode: boolean;
  onOpenArticle: (article: BlogArticle) => void;
  onNavigate: (path: string) => void;
  onEditArticle: (article: BlogArticle) => void;
}) {
  const latestItems = useMemo(
    () =>
      articles
        .filter((a) => a.section === 'latest' || a.category === 'THE LATEST')
        .sort((a, b) => (a.heroRank ?? 99) - (b.heroRank ?? 99)),
    [articles]
  );
  const latestLead = latestItems[0] || null;
  const latestGrid = latestItems.slice(1, 5);

  const discographyItems = useMemo(
    () => articles.filter((a) => a.section === 'discography' || a.category === 'LYRICS'),
    [articles]
  );

  const storyItems = useMemo(
    () => articles.filter((a) => a.section === 'story' || a.category === 'THE STORY'),
    [articles]
  );

  const criticItems = useMemo(
    () => articles.filter((a) => a.section === 'critic' || a.category === 'THE CRITIC'),
    [articles]
  );
  const interviewItems = useMemo(
    () => articles.filter((a) => a.section === 'interview' || a.category === 'THE INTERVIEW'),
    [articles]
  );

  const allThingsTabs = useMemo(() => {
    const names = categories
      .filter((c) => c.section === 'allthings' && !c.hidden && c.name !== 'สุนทรพจน์ DICE')
      .map((c) => c.name);
    return names.length > 0
      ? names
      : ['DICE ANNIVERSARY', 'HOW TO', 'IN T-POP SCENE', 'THE LETTER'];
  }, [categories]);

  const [ciTab, setCiTab] = useState<'THE CRITIC' | 'THE INTERVIEW'>('THE CRITIC');
  const [atTab, setAtTab] = useState<string>(allThingsTabs[0] || 'DICE ANNIVERSARY');
  const discTrackRef = useRef<HTMLDivElement | null>(null);

  const ciPool = useMemo(() => {
    const primary = ciTab === 'THE CRITIC' ? criticItems : interviewItems;
    const secondary = ciTab === 'THE CRITIC' ? interviewItems : criticItems;
    return [...primary, ...secondary];
  }, [ciTab, criticItems, interviewItems]);

  const atPool = useMemo(() => {
    const primary = articles.filter((a) => a.category === atTab);
    const fallback = articles.filter((a) => a.section === 'allthings' && a.category !== atTab);
    return [...primary, ...fallback];
  }, [articles, atTab]);

  const scrollCarousel = (dir: -1 | 1) => {
    const el = discTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(340, el.clientWidth * 0.65), behavior: 'smooth' });
  };

  return (
    <div className="bg-white text-[#111111] flex-1 pt-[78px] sm:pt-[88px] lg:pt-[94px]">
      {/* SECTION 1: THE LATEST (NO visible heading or kicker!) */}
      {latestLead && (
        <section
          aria-label="The Latest"
          className="w-full px-4 sm:px-5 lg:px-6 xl:px-7 pb-12 sm:pb-22"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 xl:gap-6 items-stretch">
            {/* Left Lead Card (lg:col-span-6, dark overlay, top-left title + sparkle avatar) */}
            <article
              data-blog-card-id={latestLead.id}
              onClick={() => onOpenArticle(latestLead)}
              className="lg:col-span-6 group relative min-h-[440px] sm:min-h-[680px] lg:min-h-[calc(100svh-104px)] xl:min-h-[780px] rounded-[24px] sm:rounded-[28px] overflow-hidden isolate bg-[#171226] cursor-pointer active:scale-[0.99] transition-transform"
            >
              <SafeEditorialImage
                src={latestLead.imageUrl}
                alt={latestLead.imageAlt || latestLead.title}
                loading="eager"
                className={`absolute inset-0 w-full h-full object-cover object-bottom ${IMAGE_HOVER_CLASS}`}
              />
              <div
                className="absolute inset-0 bg-gradient-to-b from-black/94 via-black/82 via-62% to-black/28 pointer-events-none"
                aria-hidden="true"
              />
              <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(latestLead)} />

              <div className="relative z-10 h-full flex flex-col justify-start p-5 sm:p-10 lg:p-12 xl:p-14">
                <span className="sm:hidden inline-flex w-fit items-center px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-[10px] font-bold tracking-[0.14em] text-white uppercase mb-3">
                  FEATURED · ธ.ค. 2026
                </span>
                <h1 className="text-[22px] sm:text-3xl lg:text-[clamp(2.35rem,3.2vw,3.45rem)] font-bold text-white leading-[1.3] max-w-[18ch] text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]">
                  <SequentialUnderlineText text={latestLead.title} thickness="thick" />
                </h1>

                <div className="mt-5 sm:mt-7 flex items-center gap-3">
                  <SparkleAuthorAvatar />
                  <div className="flex flex-col">
                    <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em] text-white">
                      {latestLead.author}
                    </span>
                    <span className="text-[11px] text-white/85 tabular-nums">
                      {latestLead.date}
                    </span>
                  </div>
                </div>
              </div>
            </article>

            {/* Right 2×2 Grid — compact app-like 2-column grid on mobile too */}
            <div className="lg:col-span-6 grid grid-cols-2 gap-x-3 sm:gap-x-4 lg:gap-x-5 gap-y-5 sm:gap-y-8 lg:gap-y-10 content-between">
              {latestGrid.map((card) => (
                <article
                  key={card.id}
                  data-blog-card-id={card.id}
                  onClick={() => onOpenArticle(card)}
                  className="group relative flex flex-col cursor-pointer rounded-[18px] sm:rounded-[24px] active:scale-[0.985] transition-transform"
                >
                  <div className="relative aspect-[4/4.5] sm:aspect-[4/3.6] w-full rounded-[16px] sm:rounded-[24px] overflow-hidden isolate bg-[#171226]">
                    <SafeEditorialImage
                      src={card.imageUrl}
                      alt={card.imageAlt || card.title}
                      className={`object-top ${IMAGE_HOVER_CLASS}`}
                    />
                    <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(card)} />
                  </div>
                  <h3 className="mt-2.5 sm:mt-4 text-[13px] sm:text-[18.5px] lg:text-[20px] xl:text-[21.5px] font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors duration-700 leading-[1.38] line-clamp-3 sm:line-clamp-none">
                    <SequentialUnderlineText text={card.title} />
                  </h3>
                  <span className="mt-1.5 sm:mt-2.5 inline-flex items-center gap-1 text-[11.5px] sm:text-[13px] font-medium text-[#7C3AED] sm:text-[#111111]/85 group-hover:text-[#7C3AED] transition-colors">
                    อ่านต่อ
                    <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: DICE's Discography & Lyrics (Dark Overlay Portrait Carousel) */}
      {discographyItems.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
          className="w-full px-4 sm:px-5 lg:px-6 xl:px-7 py-10 sm:py-18 border-t border-neutral-200/75"
        >
          <div className="flex items-center justify-between gap-3 mb-5 sm:mb-8">
            <h2 className="text-[20px] sm:text-[34px] font-bold tracking-tight text-[#111111] leading-tight">
              DICE’s Discography &amp; Lyrics
            </h2>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => scrollCarousel(-1)}
                className="hidden sm:flex w-10 h-10 rounded-[10px] border border-neutral-200/90 bg-white items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                aria-label="เลื่อนซ้าย"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel(1)}
                className="hidden sm:flex w-10 h-10 rounded-[10px] border border-neutral-200/90 bg-white items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                aria-label="เลื่อนขวา"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/blog/discography')}
                className="inline-flex items-center px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full sm:rounded-[10px] border border-neutral-200/90 bg-white text-[11px] sm:text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                ดูทั้งหมด
              </button>
            </div>
          </div>

          <div
            ref={discTrackRef}
            className="flex gap-3 sm:gap-4 lg:gap-5 items-stretch overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar snap-x snap-mandatory py-1 -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {discographyItems.map((track) => (
              <article
                key={track.id}
                data-blog-card-id={track.id}
                onClick={() => onOpenArticle(track)}
                className="group relative w-[74vw] sm:w-[410px] lg:w-[calc((100%-36px)/2.95)] xl:w-[calc((100%-54px)/3.2)] min-w-[260px] max-w-[560px] aspect-[3/4.05] sm:aspect-[3/4.15] shrink-0 snap-start rounded-[22px] sm:rounded-[28px] overflow-hidden isolate bg-[#18181B] ring-1 ring-black/[0.06] cursor-pointer active:scale-[0.985] transition-transform"
              >
                <SafeEditorialImage
                  src={track.imageUrl}
                  alt={track.imageAlt || track.title}
                  className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER_CLASS}`}
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/35 to-transparent pointer-events-none"
                  aria-hidden="true"
                />
                <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(track)} />
                <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-8 lg:p-9 space-y-1.5 sm:space-y-2.5">
                  <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
                    {track.songMeta?.album || track.category}
                  </span>
                  <h3 className="text-lg sm:text-[22px] lg:text-[24px] font-bold text-white leading-[1.38]">
                    <SequentialUnderlineText text={track.title} />
                  </h3>
                  <span className="text-xs text-white/75 tabular-nums pt-0.5 block">
                    {track.date}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </motion.section>
      )}

      {/* SECTION 3: ScrollStoryMarqueeSection + Overlapping Story Grid */}
      <ScrollStoryMarqueeSection
        storyItems={storyItems}
        isAdminMode={isAdminMode}
        onOpenArticle={onOpenArticle}
        onEditArticle={onEditArticle}
        onNavigate={onNavigate}
      />

      {/* SECTION 4: THE CRITIC & INTERVIEW (PURE WHITE #FFFFFF BACKGROUND) */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
        className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 py-14 sm:py-18 border-t border-neutral-200/75 bg-white"
      >
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl sm:text-[34px] font-bold tracking-tight text-[#111111]">
            THE CRITIC &amp; INTERVIEW
          </h2>
          <button
            type="button"
            onClick={() =>
              onNavigate(
                ciTab === 'THE INTERVIEW'
                  ? '/blog/the-critic-and-interview?tab=interview'
                  : '/blog/the-critic-and-interview'
              )
            }
            className="px-4 py-2 rounded-[10px] border border-neutral-200/90 bg-white text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            ดูทั้งหมด
          </button>
        </div>

        {/* Centered rounded-[10px] Tabs with smooth layoutId indicator */}
        <div className="flex items-center justify-center gap-2 mb-10 flex-wrap">
          {(['THE CRITIC', 'THE INTERVIEW'] as const).map((tab) => {
            const active = ciTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setCiTab(tab)}
                className={`relative px-5 py-2.5 rounded-[10px] text-xs tracking-wide uppercase transition-colors cursor-pointer ${
                  active
                    ? 'text-white font-semibold'
                    : 'bg-neutral-100/85 text-neutral-600 hover:bg-neutral-200/80 hover:text-[#111111]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bt-home-ci-tab"
                    transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                    className="absolute inset-0 rounded-[10px] bg-[#111111] shadow-sm"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={ciTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Top 3-Column Asymmetric Row (3 + 6 + 3) */}
            <AsymmetricThreeRow
              left={ciPool[1]}
              center={ciPool[0]}
              right={ciPool[2]}
              isAdminMode={isAdminMode}
              onOpenArticle={onOpenArticle}
              onEditArticle={onEditArticle}
            />

            {/* Bottom 4-Column Uniform Row */}
            {ciPool.slice(3, 7).length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 pt-10 lg:pt-12">
                {ciPool.slice(3, 7).map((item) => (
                  <article
                    key={item.id}
                    data-blog-card-id={item.id}
                    onClick={() => onOpenArticle(item)}
                    className="group relative flex flex-col cursor-pointer"
                  >
                    <div className="relative aspect-[4/3.45] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
                      <SafeEditorialImage
                        src={item.imageUrl}
                        alt={item.imageAlt || item.title}
                        className={IMAGE_HOVER_CLASS}
                      />
                      <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(item)} />
                    </div>
                    <div className="pt-4 space-y-1.5">
                      <h3 className="text-[16px] sm:text-[17.5px] font-bold leading-[1.42] text-[#111111] group-hover:text-[#7C3AED] transition-colors">
                        <SequentialUnderlineText text={item.title} />
                      </h3>
                      <p className="text-xs text-neutral-500 tabular-nums">
                        {item.author} · {item.date}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.section>

      {/* SECTION 5: ALL THINGS DICE (PURE WHITE #FFFFFF BACKGROUND) */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
        className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 py-14 sm:py-18 border-t border-neutral-200/75 bg-white"
      >
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl sm:text-[34px] font-bold tracking-tight text-[#111111]">
            ALL THINGS DICE
          </h2>
          <button
            type="button"
            onClick={() =>
              onNavigate(`/blog/all-things-dice?cat=${encodeURIComponent(atTab)}`)
            }
            className="px-4 py-2 rounded-[10px] border border-neutral-200/90 bg-white text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            ดูทั้งหมด
          </button>
        </div>

        {/* Centered rounded-[10px] Tabs — horizontal swipe on mobile */}
        <div className="flex items-center sm:justify-center gap-2 mb-8 sm:mb-10 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5 sm:flex-wrap">
          {allThingsTabs.map((tab) => {
            const active = atTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setAtTab(tab)}
                className={`relative px-4 sm:px-5 py-2 sm:py-2.5 rounded-full sm:rounded-[10px] text-[11px] sm:text-xs tracking-wide uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-white font-semibold'
                    : 'bg-neutral-100/85 text-neutral-600 hover:bg-neutral-200/80 hover:text-[#111111]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bt-home-at-tab"
                    transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                    className="absolute inset-0 rounded-full sm:rounded-[10px] bg-[#111111] shadow-sm"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={atTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <AsymmetricThreeRow
              left={atPool[1]}
              center={atPool[0]}
              right={atPool[2]}
              isAdminMode={isAdminMode}
              onOpenArticle={onOpenArticle}
              onEditArticle={onEditArticle}
            />
          </motion.div>
        </AnimatePresence>
      </motion.section>

      {/* SECTION 6: ManifestoQuoteSection */}
      <ManifestoQuoteSection quote={settings.manifestoQuote} />

      {/* SECTION 7: ExpandingBottomBanner */}
      <ExpandingBottomBanner settings={settings} />
    </div>
  );
}

function AsymmetricThreeRow({
  left,
  center,
  right,
  isAdminMode,
  onOpenArticle,
  onEditArticle,
}: {
  left?: BlogArticle;
  center?: BlogArticle;
  right?: BlogArticle;
  isAdminMode: boolean;
  onOpenArticle: (article: BlogArticle) => void;
  onEditArticle: (article: BlogArticle) => void;
}) {
  if (!left && !center && !right) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
      {/* Left light card */}
      {left ? (
        <article
          data-blog-card-id={left.id}
          onClick={() => onOpenArticle(left)}
          className="lg:col-span-3 group relative flex flex-col cursor-pointer"
        >
          <div className="relative aspect-[4/3.8] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
            <SafeEditorialImage
              src={left.imageUrl}
              alt={left.imageAlt || left.title}
              className={IMAGE_HOVER_CLASS}
            />
            <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(left)} />
          </div>
          <div className="pt-4 space-y-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#7C3AED]">
              {left.category}
            </span>
            <h3 className="text-[17px] sm:text-[18.5px] font-bold leading-[1.42] text-[#111111] group-hover:text-[#7C3AED] transition-colors">
              <SequentialUnderlineText text={left.title} />
            </h3>
            <p className="text-xs text-neutral-500 tabular-nums">
              {left.author} · {left.date}
            </p>
          </div>
        </article>
      ) : (
        <div className="lg:col-span-3" />
      )}

      {/* Center tall dark overlay card */}
      {center ? (
        <article
          data-blog-card-id={center.id}
          onClick={() => onOpenArticle(center)}
          className="lg:col-span-6 group relative min-h-[480px] sm:min-h-[600px] lg:min-h-[660px] rounded-[28px] overflow-hidden isolate bg-[#171226] cursor-pointer"
        >
          <SafeEditorialImage
            src={center.imageUrl}
            alt={center.imageAlt || center.title}
            className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER_CLASS}`}
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20 pointer-events-none"
            aria-hidden="true"
          />
          <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(center)} />
          <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-10 lg:p-12 space-y-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
              {center.category}
            </span>
            <h3 className="text-2xl sm:text-[32px] lg:text-[36px] font-bold text-white leading-[1.28] text-balance">
              <SequentialUnderlineText text={center.title} thickness="thick" />
            </h3>
            <p className="text-xs text-white/80 tabular-nums pt-1">
              {center.author} · {center.date}
            </p>
          </div>
        </article>
      ) : (
        <div className="lg:col-span-6" />
      )}

      {/* Right light card */}
      {right ? (
        <article
          data-blog-card-id={right.id}
          onClick={() => onOpenArticle(right)}
          className="lg:col-span-3 group relative flex flex-col cursor-pointer"
        >
          <div className="relative aspect-[4/3.8] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
            <SafeEditorialImage
              src={right.imageUrl}
              alt={right.imageAlt || right.title}
              className={IMAGE_HOVER_CLASS}
            />
            <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(right)} />
          </div>
          <div className="pt-4 space-y-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#7C3AED]">
              {right.category}
            </span>
            <h3 className="text-[17px] sm:text-[18.5px] font-bold leading-[1.42] text-[#111111] group-hover:text-[#7C3AED] transition-colors">
              <SequentialUnderlineText text={right.title} />
            </h3>
            <p className="text-xs text-neutral-500 tabular-nums">
              {right.author} · {right.date}
            </p>
          </div>
        </article>
      ) : (
        <div className="lg:col-span-3" />
      )}
    </div>
  );
}

function ScrollStoryMarqueeSection({
  storyItems,
  isAdminMode,
  onOpenArticle,
  onEditArticle,
  onNavigate,
}: {
  storyItems: BlogArticle[];
  isAdminMode: boolean;
  onOpenArticle: (article: BlogArticle) => void;
  onEditArticle: (article: BlogArticle) => void;
  onNavigate: (path: string) => void;
}) {
  const row1Ref = useRef<HTMLDivElement | null>(null);
  const row2SolidRef = useRef<HTMLDivElement | null>(null);
  const row2OutlineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;
    let offset1 = 0;
    let offset2 = -1200;
    let targetVel = 0;
    let currentVel = 0;
    let paused = document.hidden;

    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastScrollY;
      lastScrollY = y;
      targetVel = Math.max(-135, Math.min(135, targetVel + delta * 1.45));
    };

    const tick = (now: number) => {
      if (paused) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      currentVel += (targetVel - currentVel) * Math.min(1, dt * 22);
      targetVel *= Math.exp(-dt * 6.5);

      const speed1 = -58 - currentVel * 1.2;
      const speed2 = 76 + currentVel * 1.5;

      const w1 = (row1Ref.current?.scrollWidth || 2000) / 2;
      const w2 = (row2SolidRef.current?.scrollWidth || 2400) / 2;

      offset1 += speed1 * dt;
      if (offset1 <= -w1) offset1 += w1;
      if (offset1 > 0) offset1 -= w1;

      offset2 += speed2 * dt;
      if (offset2 >= 0) offset2 -= w2;
      if (offset2 < -w2) offset2 += w2;

      if (row1Ref.current) row1Ref.current.style.transform = `translate3d(${offset1}px, 0, 0)`;
      if (row2SolidRef.current) row2SolidRef.current.style.transform = `translate3d(${offset2}px, 0, 0)`;
      if (row2OutlineRef.current) row2OutlineRef.current.style.transform = `translate3d(${offset2}px, 0, 0)`;

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused && !rafId) {
        lastTime = performance.now();
        lastScrollY = window.scrollY;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    if (!paused) {
      rafId = window.requestAnimationFrame(tick);
    }
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const lead = storyItems[0];
  const subs = storyItems.slice(1, 3);
  const archiveRows = storyItems.slice(3, 8);

  const row1Item = (
    <span className="inline-flex items-center gap-[0.38em] pr-[0.55em] shrink-0 text-[clamp(1.25rem,3vw,2.65rem)] leading-none">
      <PrizeWordmarkSvg variant="solid" solidColor="#71717A" />
      <ForDiceWordmarkSvg variant="solid" solidColor="#71717A" />
      <DiceWordmarkSvg variant="solid" solidColor="#71717A" />
      <SpinningPrismEmblem variant="solid" className="mx-[0.18em]" />
    </span>
  );

  const row2Chunk = (variant: 'solid' | 'outlined') => (
    <span className="inline-flex items-center gap-[0.34em] pr-[0.34em] shrink-0 text-[clamp(2.35rem,7.8vw,7.4rem)] leading-none">
      <AlwaysDiceWordmarkSvg variant={variant} solidColor="#111111" />
      <ForDiceWordmarkSvg variant={variant} solidColor="#111111" />
      <DiceWordmarkSvg variant={variant} solidColor="#7C3AED" />
      <SpinningPrismEmblem variant={variant} reverse={variant === 'outlined'} className="mx-[0.12em]" />
    </span>
  );

  return (
    <section className="relative bg-transparent text-[#111111] overflow-x-clip overflow-y-visible pt-10 sm:pt-14 pb-16 sm:pb-28">
      {/* Marquee Stage */}
      <div className="relative select-none" data-no-translate>
        {/* Row 1 (Solid #71717A dice-style letters moving LEFT): PRIZE FOR DICE */}
        <div className="overflow-hidden text-[#71717A]">
          <div ref={row1Ref} className="flex w-max will-change-transform items-center">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>{row1Item}</div>
            ))}
          </div>
        </div>

        {/* Row 2 Stage — solid & outlined layers share the EXACT same relative box for 100% pixel-perfect registration */}
        <div className="relative mt-5 sm:mt-8 lg:mt-10">
          {/* Layer 1 (Solid Black ALWAYS + Black FOR + Purple DICE behind Story Grid cards) */}
          <div className="relative overflow-hidden py-2 pb-[clamp(3.2rem,6.5vw,6rem)] z-0">
            <div ref={row2SolidRef} className="flex w-max will-change-transform items-center">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>{row2Chunk('solid')}</div>
              ))}
            </div>
          </div>

          {/* Layer 2 (White-stroked hollow overlay overlapping top of Story Grid cards) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden py-2 pb-[clamp(3.2rem,6.5vw,6rem)] [filter:drop-shadow(0_1px_2px_rgba(17,17,17,0.42))] [backface-visibility:hidden] [contain:layout_style]"
          >
            <div ref={row2OutlineRef} className="flex w-max will-change-transform items-center">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>{row2Chunk('outlined')}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping Story Grid (NO "THE STORY" heading!) */}
      <div className="relative z-10 -mt-[clamp(5rem,10vw,9.25rem)] w-full px-3 sm:px-5 lg:px-6 xl:px-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 xl:gap-9 items-start">
          {/* Left: Lead Story + 2 Dark Overlay Sub-cards */}
          <div className="lg:col-span-6 space-y-4 lg:space-y-5">
            {lead && (
              <article
                data-blog-card-id={lead.id}
                onClick={() => onOpenArticle(lead)}
                className="group relative aspect-[4/4.6] rounded-[28px] overflow-hidden isolate bg-[#171226] shadow-[0_18px_48px_rgba(17,17,17,0.08)] cursor-pointer"
              >
                <SafeEditorialImage
                  src={lead.imageUrl}
                  alt={lead.imageAlt || lead.title}
                  className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER_CLASS}`}
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-black/15 pointer-events-none"
                  aria-hidden="true"
                />
                <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(lead)} />
                <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-10 space-y-2.5">
                  <h2 className="text-2xl sm:text-[30px] lg:text-[34px] font-semibold text-white leading-[1.3]">
                    <SequentialUnderlineText text={lead.title} thickness="thick" />
                  </h2>
                  <p className="text-xs text-white/80 tabular-nums">
                    {lead.author} · {lead.date}
                  </p>
                </div>
              </article>
            )}

            <div className="grid grid-cols-2 gap-4 lg:gap-5">
              {subs.map((card) => (
                <article
                  key={card.id}
                  data-blog-card-id={card.id}
                  onClick={() => onOpenArticle(card)}
                  className="group relative aspect-[4/3.9] rounded-[24px] overflow-hidden isolate bg-[#18181B] cursor-pointer"
                >
                  <SafeEditorialImage
                    src={card.imageUrl}
                    alt={card.imageAlt || card.title}
                    className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER_CLASS}`}
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent pointer-events-none"
                    aria-hidden="true"
                  />
                  <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(card)} />
                  <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-6 space-y-1.5">
                    <h3 className="text-sm sm:text-[16.5px] lg:text-[18px] font-semibold text-white leading-[1.35]">
                      <SequentialUnderlineText text={card.title} />
                    </h3>
                    <span className="text-[11px] text-white/80">{card.author}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Right: Clean White Archive List */}
          <div className="lg:col-span-6 lg:pt-24">
            <div className="divide-y divide-neutral-200/90 border-b border-neutral-200/90">
              {archiveRows.map((row) => (
                <article
                  key={row.id}
                  data-blog-card-id={row.id}
                  onClick={() => onOpenArticle(row)}
                  className="group py-6 sm:py-7 flex items-center justify-between gap-5 sm:gap-6 cursor-pointer"
                >
                  <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-2">
                    <h3 className="text-[14.5px] sm:text-[18px] lg:text-[19.5px] font-medium leading-[1.42] text-[#111111] group-hover:text-[#7C3AED] transition-colors">
                      <SequentialUnderlineText text={row.title} />
                    </h3>
                    <p className="text-[11px] sm:text-xs text-neutral-500 tabular-nums">
                      {row.author} · {row.date}
                    </p>
                  </div>
                  <div className="w-28 sm:w-56 lg:w-64 xl:w-72 aspect-[4/3] rounded-[14px] sm:rounded-[18px] overflow-hidden shrink-0 bg-neutral-100 relative">
                    <SafeEditorialImage
                      src={row.imageUrl}
                      alt={row.imageAlt || row.title}
                      className={IMAGE_HOVER_CLASS}
                    />
                  </div>
                </article>
              ))}
            </div>

            <div className="pt-8">
              <button
                type="button"
                onClick={() => onNavigate('/blog/all-things-dice')}
                className="px-5 py-2.5 rounded-[10px] border border-neutral-200/90 bg-white text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              >
                อ่านเรื่องราวทั้งหมด
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ManifestoQuoteSection({ quote }: { quote: string }) {
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.86', 'end 0.42'],
  });
  const lineScale = useTransform(scrollYProgress, [0, 0.4], [0.35, 1]);

  const lines = useMemo(() => String(quote || '').split('\n'), [quote]);
  const allTokens = useMemo(() => lines.map((l) => segmentWords(l)), [lines]);
  const totalCount = useMemo(
    () => allTokens.reduce((acc, arr) => acc + arr.length, 0) || 1,
    [allTokens]
  );

  let running = 0;

  return (
    <section ref={ref} className="bg-white pt-6 pb-12 sm:pb-20 px-4 sm:px-6 overflow-x-clip">
      <div className="flex flex-col items-center">
        <motion.div
          style={{ scaleY: lineScale, transformOrigin: 'top center' }}
          className="w-px h-24 sm:h-32 bg-[#111111] mb-12 sm:mb-16"
        />

        <blockquote className="max-w-[1040px] mx-auto text-center font-medium text-[clamp(1.55rem,3.4vw,3.15rem)] leading-[1.55] tracking-[-0.015em] text-[#111111]">
          {allTokens.map((lineTokens, lineIdx) => (
            <div key={lineIdx}>
              {lineTokens.map((token, tIdx) => {
                const index = running++;
                const isFirst = index === 0;
                const start = index / totalCount;
                const end = Math.min(1, start + 1 / totalCount + 0.12);
                return (
                  <ManifestoToken
                    key={`${lineIdx}-${tIdx}`}
                    token={token}
                    progress={scrollYProgress}
                    range={[start, end]}
                    baseOpacity={isFirst ? 0.35 : 0.16}
                  />
                );
              })}
            </div>
          ))}
        </blockquote>
      </div>
    </section>
  );
}

function ManifestoToken({
  token,
  progress,
  range,
  baseOpacity,
}: {
  token: string;
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
  range: [number, number];
  baseOpacity: number;
}) {
  const opacity = useTransform(progress, range, [baseOpacity, 1]);
  return (
    <motion.span style={{ opacity }} className="inline">
      {token}
    </motion.span>
  );
}

function ExpandingBottomBanner({ settings }: { settings: BlogSiteSettings }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end end'],
  });
  const scale = useTransform(scrollYProgress, [0, 0.85, 1], [0.64, 1, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.55, 1], [0.2, 1, 1]);

  return (
    <div ref={ref} className="relative h-[160svh] w-full bg-transparent overflow-x-clip">
      <div className="sticky top-0 h-[100svh] flex flex-col items-center justify-center px-4">
        <motion.div
          style={{ scale, opacity }}
          className="text-center flex flex-col items-center gap-4 sm:gap-6 will-change-transform"
        >
          <p className="text-xs sm:text-[13px] tracking-[0.2em] text-neutral-500 flex items-center gap-3">
            <span className="inline-block w-8 sm:w-12 h-px bg-neutral-300" />
            <span>{settings.bannerKicker}</span>
            <span className="inline-block w-8 sm:w-12 h-px bg-neutral-300" />
          </p>

          <p className="font-extrabold text-[#111111] text-[clamp(1.5rem,7vw,6.8rem)] leading-[1.04] tracking-[-0.03em] whitespace-nowrap">
            {settings.bannerHeadline}
          </p>

          <p className="font-bold text-[#111111] text-[clamp(1.25rem,5.4vw,5.4rem)] leading-[1.15] whitespace-nowrap">
            สวัสดีครับพวกเรา <span className="text-[#7C3AED]">DICE</span>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
