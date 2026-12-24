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
  'transition-transform duration-[850ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.045] group-data-[armed=true]:scale-[1.045]';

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
      className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] bg-[#1F1A17]/90 text-[#F7F3EC] text-[10px] font-semibold tracking-wider hover:bg-[#A52B35] transition-colors cursor-pointer"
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

function SectionHeading({
  folio,
  title,
  actionLabel,
  onAction,
  tone = 'light',
}: {
  folio: string;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'light' | 'dark';
}) {
  const isDark = tone === 'dark';
  return (
    <div
      className={`pb-5 mb-8 border-b flex flex-col sm:flex-row sm:items-end justify-between gap-4 ${
        isDark ? 'border-[#EAE2D3]/18' : 'border-[#CFC4B2]'
      }`}
    >
      <div className="space-y-1.5">
        <p
          className={`bt-font-en text-[11px] font-semibold uppercase tracking-[0.2em] ${
            isDark ? 'text-[#C9A96E]' : 'text-[#A52B35]'
          }`}
        >
          {folio}
        </p>
        <h2
          className={`bt-font-serif text-[clamp(2rem,3.6vw,3.1rem)] font-semibold tracking-[-0.015em] leading-[1.06] ${
            isDark ? 'text-[#F7F2E8]' : 'text-[#1F1A17]'
          }`}
        >
          {title}
        </h2>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`group inline-flex items-center gap-2 pb-1 border-b text-[11.5px] font-semibold bt-font-en uppercase tracking-[0.14em] transition-colors shrink-0 w-fit cursor-pointer ${
            isDark
              ? 'border-[#C9A96E]/60 text-[#F5EFE5] hover:text-[#C9A96E] hover:border-[#C9A96E]'
              : 'border-[#1F1A17]/40 text-[#1F1A17] hover:text-[#A52B35] hover:border-[#A52B35]'
          }`}
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      )}
    </div>
  );
}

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
    el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.6), behavior: 'smooth' });
  };

  return (
    <div className="bg-[#F7F3EC] text-[#1F1A17] flex-1 pt-[64px] sm:pt-[70px]">
      {/* ACT 1: ARCHIVAL BROADSHEET MASTHEAD & FRONT PAGE */}
      <section aria-label="The Latest" className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 sm:pt-10 pb-16 sm:pb-24">
        {/* Broadsheet Masthead */}
        <header className="mb-8 sm:mb-10">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D8CFC0] text-[10.5px] sm:text-[11px] bt-font-en font-medium uppercase tracking-[0.18em] text-[#6B6056]">
            <span>Winter &amp; Christmas Issue · Dec 2026</span>
            <span className="hidden sm:inline text-[#B0935A]" aria-hidden="true">✦</span>
            <span>PRIZE FOR DICE · Archival Journal</span>
          </div>

          <div className="py-6 sm:py-8 text-center">
            <h1 className="bt-font-display text-[clamp(2.6rem,7vw,5.4rem)] font-semibold tracking-[-0.025em] leading-[0.98] text-[#1F1A17]">
              The <span className="italic text-[#A52B35]">PRIZE</span> Journal
            </h1>
            <p className="mt-2.5 bt-font-serif italic text-[16px] sm:text-[20px] text-[#5C5147] tracking-[0.01em]">
              Essays, Discography, Interviews &amp; Collected Stories on DICE
            </p>
          </div>

          <div className="border-t-[1.5px] border-t-[#1F1A17] border-b border-b-[#CFC4B2] h-[5px]" aria-hidden="true" />
        </header>

        {/* Front Page 3-Tier Asymmetric Split */}
        {latestLead && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Dominant Cover Story (7 cols) — Unobscured Plate + Clean Editorial Caption */}
            <article
              data-blog-card-id={latestLead.id}
              onClick={() => onOpenArticle(latestLead)}
              className="lg:col-span-7 group relative cursor-pointer"
            >
              <div className="relative aspect-[16/10.5] sm:aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-[#D4C8B6] bg-[#16261F]">
                <SafeEditorialImage
                  src={latestLead.imageUrl}
                  alt={latestLead.imageAlt || latestLead.title}
                  loading="eager"
                  className={`object-cover object-center ${IMAGE_HOVER_CLASS}`}
                />
                <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(latestLead)} />
              </div>

              <div className="pt-5 sm:pt-6 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 bt-font-en text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#A52B35]">
                  <span>Cover Story</span>
                  <span className="text-[#B8AC9A]" aria-hidden="true">·</span>
                  <span className="text-[#6B6056]">{latestLead.category}</span>
                  <span className="text-[#B8AC9A]" aria-hidden="true">·</span>
                  <span className="text-[#6B6056] tabular-nums">{latestLead.date}</span>
                </div>
                <h2 className="text-[22px] sm:text-[28px] lg:text-[32px] font-bold text-[#1F1A17] group-hover:text-[#A52B35] transition-colors leading-[1.28] text-balance max-w-[30ch]">
                  <SequentialUnderlineText text={latestLead.title} thickness="thick" />
                </h2>
                <p className="text-[14.5px] sm:text-[15.5px] text-[#5C5147] leading-[1.68] max-w-[62ch]">
                  {latestLead.excerpt}
                </p>
                <div className="pt-1 flex items-center justify-between gap-4 border-t border-[#E2D9CB] mt-3">
                  <span className="pt-3 text-[12px] text-[#6B6056] tabular-nums">
                    <span className="font-semibold text-[#1F1A17]">{latestLead.author}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>{latestLead.readTime}</span>
                  </span>
                  <span className="pt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#A52B35] group-hover:text-[#1F1A17] transition-colors">
                    อ่านเรื่องเต็ม
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </article>

            {/* Right Headline Dispatch Index (5 cols) */}
            <aside className="lg:col-span-5 flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-[#1F1A17]">
                <span className="bt-font-en text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1F1A17]">
                  Latest Dispatches
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/blog/the-latest')}
                  className="bt-font-en text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A52B35] hover:text-[#1F1A17] transition-colors cursor-pointer"
                >
                  View All
                </button>
              </div>

              <div className="divide-y divide-[#D8CFC0] border-b border-[#D8CFC0]">
                {latestGrid.map((card, idx) => (
                  <article
                    key={card.id}
                    data-blog-card-id={card.id}
                    onClick={() => onOpenArticle(card)}
                    className="group relative py-5 flex items-start gap-4 cursor-pointer"
                  >
                    <span className="bt-font-serif italic text-[28px] leading-none text-[#A52B35]/80 w-8 shrink-0 pt-0.5 tabular-nums">
                      0{idx + 2}
                    </span>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <p className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A6C5E]">
                        {card.category} · {card.date}
                      </p>
                      <h3 className="text-[15px] sm:text-[16px] font-bold leading-[1.38] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors line-clamp-3">
                        <SequentialUnderlineText text={card.title} />
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#5C5147] group-hover:text-[#A52B35] transition-colors pt-0.5">
                        อ่านต่อ
                        <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-1" />
                      </span>
                    </div>
                    <div className="relative w-24 sm:w-28 aspect-[4/3] shrink-0 overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4]">
                      <SafeEditorialImage
                        src={card.imageUrl}
                        alt={card.imageAlt || card.title}
                        className={`object-top ${IMAGE_HOVER_CLASS}`}
                      />
                      <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(card)} />
                    </div>
                  </article>
                ))}
              </div>
            </aside>
          </div>
        )}
      </section>

      {/* ACT 2: DEEP PINE DARKROOM BAND — DISCOGRAPHY & LYRICS */}
      {discographyItems.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.06 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="w-full bg-[#101F19] text-[#F5EFE5] border-y border-[#C9A96E]/28 py-16 sm:py-24"
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 mb-10 border-b border-[#EAE2D3]/16">
              <div className="space-y-1.5">
                <p className="bt-font-en text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C9A96E]">
                  Section II · Sound &amp; Lyrics Archive
                </p>
                <h2 className="bt-font-serif text-[clamp(2.1rem,4vw,3.4rem)] font-semibold leading-[1.04] text-[#F7F2E8]">
                  DICE’s <span className="italic text-[#D8BC86]">Discography</span> &amp; Lyrics
                </h2>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollCarousel(-1)}
                  className="hidden sm:flex w-10 h-10 rounded-[2px] border border-[#C9A96E]/35 items-center justify-center text-[#F5EFE5] hover:bg-[#C9A96E] hover:text-[#101F19] transition-colors cursor-pointer"
                  aria-label="เลื่อนซ้าย"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel(1)}
                  className="hidden sm:flex w-10 h-10 rounded-[2px] border border-[#C9A96E]/35 items-center justify-center text-[#F5EFE5] hover:bg-[#C9A96E] hover:text-[#101F19] transition-colors cursor-pointer"
                  aria-label="เลื่อนขวา"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/blog/discography')}
                  className="ml-1 pb-1 border-b border-[#C9A96E]/65 text-[11.5px] font-semibold bt-font-en uppercase tracking-[0.14em] text-[#F5EFE5] hover:text-[#D8BC86] transition-colors whitespace-nowrap cursor-pointer"
                >
                  All Tracks ({discographyItems.length})
                </button>
              </div>
            </div>

            <div
              ref={discTrackRef}
              className="flex gap-5 sm:gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0"
            >
              {discographyItems.map((track, idx) => (
                <article
                  key={track.id}
                  data-blog-card-id={track.id}
                  onClick={() => onOpenArticle(track)}
                  className="group relative w-[74vw] sm:w-[290px] lg:w-[310px] shrink-0 snap-start flex flex-col cursor-pointer"
                >
                  <div className="relative aspect-[4/4.6] w-full overflow-hidden rounded-[2px] border border-[#EAE2D3]/18 bg-[#1A2D25]">
                    <SafeEditorialImage
                      src={track.imageUrl}
                      alt={track.imageAlt || track.title}
                      className={`object-cover ${IMAGE_HOVER_CLASS}`}
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#0B1410]/85 via-transparent to-transparent pointer-events-none"
                      aria-hidden="true"
                    />
                    <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(track)} />
                    <span className="absolute bottom-3 left-3.5 bt-font-serif italic text-[13px] tracking-[0.06em] text-[#E6D1A5] tabular-nums">
                      Track {String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="pt-4 space-y-1">
                    <p className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C9A96E] truncate">
                      {track.songMeta?.album || track.category} · {track.date}
                    </p>
                    <h3 className="text-[16.5px] font-semibold leading-[1.36] text-[#F7F2E8] group-hover:text-[#D8BC86] transition-colors line-clamp-2">
                      <SequentialUnderlineText text={track.title} />
                    </h3>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {/* ACT 3: KINETIC DICE WORDMARK RIBBON & STORY MONOGRAPH SPREAD */}
      <ScrollStoryMarqueeSection
        storyItems={storyItems}
        isAdminMode={isAdminMode}
        onOpenArticle={onOpenArticle}
        onEditArticle={onEditArticle}
        onNavigate={onNavigate}
      />

      {/* ACT 4: LITERARY SALON — THE CRITIC & INTERVIEW */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.06 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full bg-[#FCF9F4] border-y border-[#D8CFC0] py-16 sm:py-24"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <SectionHeading
            folio="Section IV · Essays & Dialogues"
            title="The Critic & Interview"
            actionLabel="Browse Archive"
            onAction={() =>
              onNavigate(
                ciTab === 'THE INTERVIEW'
                  ? '/blog/the-critic-and-interview?tab=interview'
                  : '/blog/the-critic-and-interview'
              )
            }
          />

          {/* Underline Tab Rail */}
          <div className="flex items-center gap-7 border-b border-[#DED5C7] mb-10">
            {(['THE CRITIC', 'THE INTERVIEW'] as const).map((tab) => {
              const active = ciTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCiTab(tab)}
                  className={`relative pb-3.5 bt-font-en text-[12px] uppercase tracking-[0.14em] transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-[#1F1A17] font-semibold'
                      : 'text-[#786C5F] hover:text-[#1F1A17] font-medium'
                  }`}
                >
                  {tab}
                  {active && (
                    <motion.span
                      layoutId="bt-journal-ci-tab"
                      transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                      className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#A52B35]"
                      aria-hidden="true"
                    />
                  )}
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
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-12"
            >
              {/* Top Feature Split (7 + 5) */}
              {ciPool[0] && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                  <article
                    data-blog-card-id={ciPool[0].id}
                    onClick={() => onOpenArticle(ciPool[0])}
                    className="lg:col-span-7 group cursor-pointer"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4]">
                      <SafeEditorialImage
                        src={ciPool[0].imageUrl}
                        alt={ciPool[0].imageAlt || ciPool[0].title}
                        className={IMAGE_HOVER_CLASS}
                      />
                      <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(ciPool[0])} />
                    </div>
                    <div className="pt-5 space-y-2 max-w-[60ch]">
                      <p className="bt-font-en text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#A52B35]">
                        {ciPool[0].category} · {ciPool[0].date}
                      </p>
                      <h3 className="text-[22px] sm:text-[28px] font-bold leading-[1.28] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
                        <SequentialUnderlineText text={ciPool[0].title} thickness="thick" />
                      </h3>
                      <p className="text-[14.5px] text-[#5C5147] leading-[1.68] line-clamp-2">
                        {ciPool[0].excerpt}
                      </p>
                      <p className="text-[12px] text-[#7A6C5E] tabular-nums pt-0.5">
                        {ciPool[0].author} · {ciPool[0].readTime}
                      </p>
                    </div>
                  </article>

                  <div className="lg:col-span-5 divide-y divide-[#DED5C7] border-t lg:border-t-0 lg:border-l border-[#DED5C7] lg:pl-10">
                    {ciPool.slice(1, 4).map((item) => (
                      <article
                        key={item.id}
                        data-blog-card-id={item.id}
                        onClick={() => onOpenArticle(item)}
                        className="group py-5 first:pt-5 lg:first:pt-0 flex items-start gap-4 cursor-pointer"
                      >
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <p className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.15em] text-[#A52B35]">
                            {item.category} · {item.date}
                          </p>
                          <h4 className="text-[16px] font-bold leading-[1.38] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
                            <SequentialUnderlineText text={item.title} />
                          </h4>
                          <p className="text-[12px] text-[#7A6C5E] line-clamp-2">{item.excerpt}</p>
                        </div>
                        <div className="relative w-24 sm:w-28 aspect-[4/3] shrink-0 overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4]">
                          <SafeEditorialImage
                            src={item.imageUrl}
                            alt={item.imageAlt || item.title}
                            className={IMAGE_HOVER_CLASS}
                          />
                          <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(item)} />
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Bottom 4-Column Contact Sheet */}
              {ciPool.slice(4, 8).length > 0 && (
                <div className="pt-8 border-t border-[#DED5C7] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
                  {ciPool.slice(4, 8).map((item) => (
                    <article
                      key={item.id}
                      data-blog-card-id={item.id}
                      onClick={() => onOpenArticle(item)}
                      className="group flex flex-col cursor-pointer"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4]">
                        <SafeEditorialImage
                          src={item.imageUrl}
                          alt={item.imageAlt || item.title}
                          className={IMAGE_HOVER_CLASS}
                        />
                        <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(item)} />
                      </div>
                      <div className="pt-3.5 space-y-1.5">
                        <p className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A6C5E]">
                          {item.category} · {item.date}
                        </p>
                        <h3 className="text-[15.5px] font-bold leading-[1.4] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
                          <SequentialUnderlineText text={item.title} />
                        </h3>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.section>

      {/* ACT 5: CURATED ANTHOLOGY — ALL THINGS DICE */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.06 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-24"
      >
        <SectionHeading
          folio="Section V · Curated Anthology"
          title="All Things DICE"
          actionLabel="Open Collection"
          onAction={() => onNavigate(`/blog/all-things-dice?cat=${encodeURIComponent(atTab)}`)}
        />

        {/* Underline Category Rail */}
        <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar border-b border-[#D8CFC0] mb-10 -mx-4 px-4 sm:mx-0 sm:px-0">
          {allThingsTabs.map((tab) => {
            const active = atTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setAtTab(tab)}
                className={`relative pb-3.5 bt-font-en text-[11.5px] uppercase tracking-[0.13em] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1F1A17] font-semibold'
                    : 'text-[#786C5F] hover:text-[#1F1A17] font-medium'
                }`}
              >
                {tab}
                {active && (
                  <motion.span
                    layoutId="bt-journal-at-tab"
                    transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                    className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#1B3B2E]"
                    aria-hidden="true"
                  />
                )}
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
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          >
            <EditorialTriptych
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

      {/* ACT 6: FRAMED PULL-QUOTE MANIFESTO */}
      <ManifestoQuoteSection quote={settings.manifestoQuote} />

      {/* CLOSING EDITION BANNER */}
      <ExpandingBottomBanner settings={settings} />
    </div>
  );
}

function EditorialTriptych({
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-stretch">
      {left ? (
        <article
          data-blog-card-id={left.id}
          onClick={() => onOpenArticle(left)}
          className="lg:col-span-3 group flex flex-col cursor-pointer"
        >
          <div className="relative aspect-[4/3.6] w-full overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4]">
            <SafeEditorialImage
              src={left.imageUrl}
              alt={left.imageAlt || left.title}
              className={IMAGE_HOVER_CLASS}
            />
            <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(left)} />
          </div>
          <div className="pt-4 space-y-1.5">
            <p className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A52B35]">
              {left.category}
            </p>
            <h3 className="text-[17px] font-bold leading-[1.38] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
              <SequentialUnderlineText text={left.title} />
            </h3>
            <p className="text-[12px] text-[#7A6C5E] tabular-nums">
              {left.author} · {left.date}
            </p>
          </div>
        </article>
      ) : (
        <div className="lg:col-span-3" />
      )}

      {center ? (
        <article
          data-blog-card-id={center.id}
          onClick={() => onOpenArticle(center)}
          className="lg:col-span-6 group relative min-h-[400px] sm:min-h-[500px] rounded-[2px] border border-[#CFC4B2] overflow-hidden isolate bg-[#101F19] cursor-pointer"
        >
          <SafeEditorialImage
            src={center.imageUrl}
            alt={center.imageAlt || center.title}
            className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER_CLASS}`}
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0C1712]/90 via-[#0C1712]/30 to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(center)} />
          <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-10 space-y-2.5">
            <p className="bt-font-en text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#E6D1A5]">
              Featured · {center.category}
            </p>
            <h3 className="text-2xl sm:text-[32px] font-bold text-[#FAF6EE] leading-[1.26] text-balance">
              <SequentialUnderlineText text={center.title} thickness="thick" />
            </h3>
            <p className="text-xs text-[#DDD4C6] tabular-nums">
              {center.author} · {center.date}
            </p>
          </div>
        </article>
      ) : (
        <div className="lg:col-span-6" />
      )}

      {right ? (
        <article
          data-blog-card-id={right.id}
          onClick={() => onOpenArticle(right)}
          className="lg:col-span-3 group flex flex-col cursor-pointer"
        >
          <div className="relative aspect-[4/3.6] w-full overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4]">
            <SafeEditorialImage
              src={right.imageUrl}
              alt={right.imageAlt || right.title}
              className={IMAGE_HOVER_CLASS}
            />
            <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(right)} />
          </div>
          <div className="pt-4 space-y-1.5">
            <p className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A52B35]">
              {right.category}
            </p>
            <h3 className="text-[17px] font-bold leading-[1.38] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
              <SequentialUnderlineText text={right.title} />
            </h3>
            <p className="text-[12px] text-[#7A6C5E] tabular-nums">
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

      const speed1 = -52 - currentVel * 1.1;
      const speed2 = 68 + currentVel * 1.35;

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
    <span className="inline-flex items-center gap-[0.38em] pr-[0.55em] shrink-0 text-[clamp(1.2rem,2.6vw,2.35rem)] leading-none">
      <PrizeWordmarkSvg variant="solid" solidColor="#8C7E6E" />
      <ForDiceWordmarkSvg variant="solid" solidColor="#8C7E6E" />
      <DiceWordmarkSvg variant="solid" solidColor="#8C7E6E" />
      <SpinningPrismEmblem variant="solid" className="mx-[0.16em]" />
    </span>
  );

  const row2Chunk = (variant: 'solid' | 'outlined') => (
    <span className="inline-flex items-center gap-[0.34em] pr-[0.34em] shrink-0 text-[clamp(2.3rem,7.2vw,6.6rem)] leading-none">
      <AlwaysDiceWordmarkSvg variant={variant} solidColor="#1B3B2E" />
      <ForDiceWordmarkSvg variant={variant} solidColor="#1F1A17" />
      <DiceWordmarkSvg variant={variant} solidColor="#A52B35" />
      <SpinningPrismEmblem variant={variant} reverse={variant === 'outlined'} className="mx-[0.12em]" />
    </span>
  );

  return (
    <section className="relative bg-[#F7F3EC] text-[#1F1A17] overflow-x-clip overflow-y-visible pt-14 sm:pt-20 pb-16 sm:pb-24">
      {/* Kinetic Dice Wordmark Ribbon */}
      <div className="relative select-none" data-no-translate>
        <div className="overflow-hidden border-y border-[#DED5C7] py-3.5 bg-[#F2ECE2]/60">
          <div ref={row1Ref} className="flex w-max will-change-transform items-center">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>{row1Item}</div>
            ))}
          </div>
        </div>

        <div className="relative mt-6 sm:mt-8">
          <div className="relative overflow-hidden py-2 pb-[clamp(2.8rem,5.5vw,4.8rem)] z-0">
            <div ref={row2SolidRef} className="flex w-max will-change-transform items-center">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>{row2Chunk('solid')}</div>
              ))}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden py-2 pb-[clamp(2.8rem,5.5vw,4.8rem)] [filter:drop-shadow(0_1px_1.5px_rgba(31,26,23,0.35))] [backface-visibility:hidden] [contain:layout_style]"
          >
            <div ref={row2OutlineRef} className="flex w-max will-change-transform items-center">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>{row2Chunk('outlined')}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping Monograph Story Spread */}
      <div className="relative z-10 -mt-[clamp(3.2rem,6vw,5.5rem)] max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Featured Cover Plate (unobscured) + 2 Sub plates */}
          <div className="lg:col-span-6 space-y-8">
            {lead && (
              <article
                data-blog-card-id={lead.id}
                onClick={() => onOpenArticle(lead)}
                className="group cursor-pointer"
              >
                <div className="relative aspect-[16/10.5] w-full rounded-[2px] border border-[#CFC4B2] overflow-hidden isolate bg-[#12231C]">
                  <SafeEditorialImage
                    src={lead.imageUrl}
                    alt={lead.imageAlt || lead.title}
                    className={`w-full h-full object-cover ${IMAGE_HOVER_CLASS}`}
                  />
                  <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(lead)} />
                </div>
                <div className="pt-4 space-y-1.5">
                  <p className="bt-font-en text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#A52B35]">
                    Section III · Feature Story · {lead.date}
                  </p>
                  <h2 className="text-xl sm:text-[26px] font-bold text-[#1F1A17] group-hover:text-[#A52B35] transition-colors leading-[1.3]">
                    <SequentialUnderlineText text={lead.title} thickness="thick" />
                  </h2>
                  <p className="text-xs text-[#6B6056] tabular-nums">
                    {lead.author}
                  </p>
                </div>
              </article>
            )}

            <div className="grid grid-cols-2 gap-5">
              {subs.map((card) => (
                <article
                  key={card.id}
                  data-blog-card-id={card.id}
                  onClick={() => onOpenArticle(card)}
                  className="group cursor-pointer"
                >
                  <div className="relative aspect-[4/3.6] rounded-[2px] border border-[#D8CFC0] overflow-hidden isolate bg-[#E8E0D4]">
                    <SafeEditorialImage
                      src={card.imageUrl}
                      alt={card.imageAlt || card.title}
                      className={IMAGE_HOVER_CLASS}
                    />
                    <AdminInlineButton show={isAdminMode} onClick={() => onEditArticle(card)} />
                  </div>
                  <div className="pt-3 space-y-1">
                    <h3 className="text-[14px] sm:text-[15.5px] font-bold leading-[1.38] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
                      <SequentialUnderlineText text={card.title} />
                    </h3>
                    <span className="text-[11px] text-[#7A6C5E] block">{card.author}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Right: Editorial Reading Index */}
          <div className="lg:col-span-6 lg:pt-20">
            <div className="flex items-center justify-between pb-3 border-b border-[#1F1A17]">
              <span className="bt-font-en text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1F1A17]">
                From the Archive
              </span>
              <span className="bt-font-serif italic text-[14px] text-[#6B6056]">Selected Essays</span>
            </div>

            <div className="divide-y divide-[#D8CFC0] border-b border-[#D8CFC0]">
              {archiveRows.map((row, idx) => (
                <article
                  key={row.id}
                  data-blog-card-id={row.id}
                  onClick={() => onOpenArticle(row)}
                  className="group py-5 sm:py-6 flex items-center justify-between gap-5 cursor-pointer"
                >
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2.5 text-[10.5px] bt-font-en font-semibold uppercase tracking-[0.14em] text-[#7A6C5E]">
                      <span className="bt-font-serif italic text-[15px] text-[#A52B35]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{row.date}</span>
                    </div>
                    <h3 className="text-[15px] sm:text-[18px] font-semibold leading-[1.4] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
                      <SequentialUnderlineText text={row.title} />
                    </h3>
                    <p className="text-[11.5px] text-[#7A6C5E]">{row.author}</p>
                  </div>
                  <div className="w-24 sm:w-44 aspect-[4/3] rounded-[2px] border border-[#D8CFC0] overflow-hidden shrink-0 bg-[#E8E0D4] relative">
                    <SafeEditorialImage
                      src={row.imageUrl}
                      alt={row.imageAlt || row.title}
                      className={IMAGE_HOVER_CLASS}
                    />
                  </div>
                </article>
              ))}
            </div>

            <div className="pt-7">
              <button
                type="button"
                onClick={() => onNavigate('/blog/all-things-dice')}
                className="group inline-flex items-center gap-2 pb-1 border-b border-[#1F1A17] bt-font-en text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#1F1A17] hover:text-[#A52B35] hover:border-[#A52B35] transition-colors cursor-pointer"
              >
                <span>อ่านเรื่องราวทั้งหมด</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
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
    offset: ['start 0.88', 'end 0.44'],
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
    <section
      ref={ref}
      className="bg-[#FCF9F4] border-t border-[#D8CFC0] py-20 sm:py-28 px-4 sm:px-6 overflow-x-clip"
    >
      <div className="max-w-[980px] mx-auto flex flex-col items-center">
        <motion.div
          style={{ scaleY: lineScale, transformOrigin: 'top center' }}
          className="w-px h-16 sm:h-20 bg-[#B0935A] mb-10"
        />

        <div className="flex items-center gap-4 mb-8 text-[#A52B35]" aria-hidden="true">
          <span className="h-px w-12 bg-[#D8CFC0]" />
          <span className="bt-font-serif italic text-xl">“</span>
          <span className="h-px w-12 bg-[#D8CFC0]" />
        </div>

        <blockquote className="text-center font-medium text-[clamp(1.45rem,3.1vw,2.75rem)] leading-[1.6] tracking-[-0.015em] text-[#1F1A17]">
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
                    baseOpacity={isFirst ? 0.4 : 0.22}
                  />
                );
              })}
            </div>
          ))}
        </blockquote>

        <p className="mt-10 bt-font-en text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7A6C5E]">
          Editorial Note · PRIZE FOR DICE
        </p>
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
  const scale = useTransform(scrollYProgress, [0, 0.85, 1], [0.84, 1, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.55, 1], [0.45, 1, 1]);

  return (
    <div ref={ref} className="relative py-24 sm:py-32 w-full bg-[#F7F3EC] border-t border-[#D8CFC0] overflow-x-clip flex items-center justify-center px-4">
      <motion.div
        style={{ scale, opacity }}
        className="text-center flex flex-col items-center gap-4 sm:gap-5 will-change-transform max-w-[1200px]"
      >
        <p className="bt-font-en text-[11px] sm:text-xs font-semibold uppercase tracking-[0.24em] text-[#7A6C5E] flex items-center gap-4">
          <span className="inline-block w-10 sm:w-14 h-px bg-[#C9B99F]" />
          <span>{settings.bannerKicker}</span>
          <span className="inline-block w-10 sm:w-14 h-px bg-[#C9B99F]" />
        </p>

        <p className="bt-font-serif font-semibold text-[#1F1A17] text-[clamp(2.2rem,6vw,5.4rem)] leading-[1.02] tracking-[-0.02em] text-balance">
          {settings.bannerHeadline}
        </p>

        <p className="font-bold text-[#1B3B2E] text-[clamp(1.25rem,3.6vw,3.1rem)] leading-[1.2]">
          สวัสดีครับพวกเรา <span className="bt-font-display italic text-[#A52B35]">DICE</span>
        </p>
      </motion.div>
    </div>
  );
}
