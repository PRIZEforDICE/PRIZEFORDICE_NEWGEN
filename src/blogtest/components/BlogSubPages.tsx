import { AnimatePresence, motion, useScroll } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  BLOG_LANGUAGES,
  BlogArticle,
  BlogCategory,
  BlogLang,
} from '../types';
import {
  MarkdownRichBody,
  SafeEditorialImage,
  SequentialUnderlineText,
} from './BlogPrimitives';

const IMAGE_HOVER =
  'transition-transform duration-[850ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.045]';

export function BlogLatestSubPage({
  articles,
  onOpenArticle,
  onNavigate,
}: {
  articles: BlogArticle[];
  onOpenArticle: (article: BlogArticle) => void;
  onNavigate: (path: string) => void;
}) {
  const items = useMemo(() => {
    const latest = articles.filter((a) => a.section === 'latest' || a.category === 'THE LATEST');
    return latest.length > 0 ? latest : articles;
  }, [articles]);

  const chunks: BlogArticle[][] = [];
  for (let i = 0; i < items.length; i += 7) {
    chunks.push(items.slice(i, i + 7));
  }

  return (
    <section className="pt-[84px] sm:pt-[102px] pb-24 bg-transparent min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <header className="mb-12 pb-7 border-b border-[#1F1A17] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('/blog')}
              className="inline-flex items-center gap-1.5 bt-font-en text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B6056] hover:text-[#A52B35] mb-3 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Journal Home
            </button>
            <h1 className="bt-font-serif text-[clamp(2.4rem,5vw,4rem)] font-semibold leading-[1.02] text-[#1F1A17]">
              The Latest
            </h1>
          </div>
          <p className="text-sm text-[#6B6056] max-w-md leading-relaxed">
            อัปเดตข่าวสาร บทความพิเศษ และความเคลื่อนไหวล่าสุดของวง DICE และแฟนด้อม PRIZE
          </p>
        </header>

        <div className="space-y-14">
          {chunks.map((group, gIdx) => {
            const rowA = group.slice(0, 3);
            const rowB = group.slice(3, 7);
            return (
              <div key={gIdx} className="space-y-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
                  {rowA.map((item, idx) => {
                    const isCenter = idx === 1 || rowA.length === 1;
                    return (
                      <article
                        key={item.id}
                        data-blog-card-id={item.id}
                        onClick={() => onOpenArticle(item)}
                        className={`${
                          isCenter ? 'lg:col-span-6' : 'lg:col-span-3'
                        } group cursor-pointer flex flex-col`}
                      >
                        <div
                          className={`relative w-full overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4] ${
                            isCenter ? 'aspect-[16/11]' : 'aspect-[4/3.6]'
                          }`}
                        >
                          <SafeEditorialImage
                            src={item.imageUrl}
                            alt={item.imageAlt || item.title}
                            className={IMAGE_HOVER}
                          />
                        </div>
                        <p className="mt-4 bt-font-en text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A52B35]">
                          {item.category} · {item.date}
                        </p>
                        <h2
                          className={`mt-1.5 font-bold text-[#1F1A17] group-hover:text-[#A52B35] transition-colors leading-[1.35] ${
                            isCenter ? 'text-2xl sm:text-[28px]' : 'text-[17px]'
                          }`}
                        >
                          <SequentialUnderlineText text={item.title} />
                        </h2>
                        <p className="mt-1.5 text-xs text-[#7A6C5E] tabular-nums">{item.author}</p>
                      </article>
                    );
                  })}
                </div>

                {rowB.length > 0 && (
                  <div className="pt-8 border-t border-[#D8CFC0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
                    {rowB.map((item) => (
                      <article
                        key={item.id}
                        data-blog-card-id={item.id}
                        onClick={() => onOpenArticle(item)}
                        className="group cursor-pointer flex flex-col"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4]">
                          <SafeEditorialImage
                            src={item.imageUrl}
                            alt={item.imageAlt || item.title}
                            className={IMAGE_HOVER}
                          />
                        </div>
                        <p className="mt-3 bt-font-en text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A6C5E]">
                          {item.category} · {item.date}
                        </p>
                        <h3 className="mt-1 text-[15.5px] font-bold text-[#1F1A17] group-hover:text-[#A52B35] transition-colors leading-[1.4]">
                          <SequentialUnderlineText text={item.title} />
                        </h3>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function BlogDiscographySubPage({
  articles,
  onOpenArticle,
  onNavigate,
}: {
  articles: BlogArticle[];
  onOpenArticle: (article: BlogArticle) => void;
  onNavigate: (path: string) => void;
}) {
  const tracks = useMemo(
    () => articles.filter((a) => a.section === 'discography' || a.category === 'LYRICS'),
    [articles]
  );

  return (
    <section className="pt-[84px] sm:pt-[102px] pb-24 bt-liquid-dark text-[#F5EFE5] min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <header className="mb-12 pb-7 border-b border-[#EAE2D3]/20 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('/blog')}
              className="inline-flex items-center gap-1.5 bt-font-en text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C9A96E] hover:text-[#F7F2E8] mb-3 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Journal Home
            </button>
            <h1 className="bt-font-serif text-[clamp(2.4rem,5vw,4.1rem)] font-semibold leading-[1.02] text-[#F7F2E8]">
              DICE’s <span className="italic text-[#D8BC86]">Discography</span> &amp; Lyrics
            </h1>
          </div>
          <p className="text-sm text-[#C7BFAF] tabular-nums">
            คลังผลงานเพลงและเนื้อเพลงทั้ง {tracks.length} บทเพลงของ DICE (SONRAY MUSIC)
          </p>
        </header>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 sm:gap-x-6 gap-y-8 sm:gap-y-10">
          {tracks.map((track, idx) => (
            <article
              key={track.id}
              data-blog-card-id={track.id}
              onClick={() => onOpenArticle(track)}
              className="group flex flex-col cursor-pointer"
            >
              <div className="relative aspect-[4/4.6] rounded-[2px] border border-[#EAE2D3]/20 overflow-hidden isolate bg-[#1A2D25]">
                <SafeEditorialImage
                  src={track.imageUrl}
                  alt={track.imageAlt || track.title}
                  className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A130F]/80 via-transparent to-transparent pointer-events-none" />
                <span className="absolute bottom-3 left-3.5 bt-font-serif italic text-[13px] text-[#E6D1A5] tabular-nums">
                  No. {String(idx + 1).padStart(2, '0')}
                </span>
              </div>
              <div className="pt-3.5 space-y-1">
                <p className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C9A96E] truncate">
                  {track.songMeta?.album || track.category} · {track.date}
                </p>
                <h2 className="text-[15.5px] sm:text-[17px] font-semibold text-[#F7F2E8] group-hover:text-[#D8BC86] transition-colors leading-[1.35]">
                  <SequentialUnderlineText text={track.title} />
                </h2>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BlogCriticInterviewSubPage({
  articles,
  initialTab,
  onOpenArticle,
  onNavigate,
}: {
  articles: BlogArticle[];
  initialTab: 'critic' | 'interview';
  onOpenArticle: (article: BlogArticle) => void;
  onNavigate: (path: string) => void;
}) {
  const [tab, setTab] = useState<'critic' | 'interview'>(initialTab);
  useEffect(() => setTab(initialTab), [initialTab]);

  const items = useMemo(
    () =>
      articles.filter((a) =>
        tab === 'critic'
          ? a.section === 'critic' || a.category === 'THE CRITIC'
          : a.section === 'interview' || a.category === 'THE INTERVIEW'
      ),
    [articles, tab]
  );

  const getSpan = (idx: number) => {
    const pos = idx % 7;
    if (pos === 0 || pos === 6) return 'lg:col-span-8';
    return 'lg:col-span-4';
  };

  return (
    <section className="pt-[84px] sm:pt-[102px] pb-24 bg-transparent min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <header className="mb-10 text-center">
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="inline-flex items-center gap-1.5 bt-font-en text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B6056] hover:text-[#A52B35] mb-3 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Journal Home
          </button>
          <h1 className="bt-font-serif text-[clamp(2.4rem,5vw,4rem)] font-semibold leading-[1.04] text-[#1F1A17]">
            The Critic &amp; <span className="italic text-[#A52B35]">Interview</span>
          </h1>

          <div className="mt-7 flex items-center justify-center gap-8 border-b border-[#D8CFC0]">
            {([
              { id: 'critic', label: 'The Critic' },
              { id: 'interview', label: 'The Interview' },
            ] as const).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative pb-3.5 bt-font-en text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1F1A17] font-semibold'
                      : 'text-[#786C5F] hover:text-[#1F1A17] font-medium'
                  }`}
                >
                  {t.label}
                  {active && (
                    <motion.span
                      layoutId="bt-sub-ci-underline"
                      transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                      className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#A52B35]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            {items.map((item, idx) => (
              <article
                key={item.id}
                data-blog-card-id={item.id}
                onClick={() => onOpenArticle(item)}
                className={`${getSpan(
                  idx
                )} group relative h-[320px] sm:h-[360px] lg:h-[420px] rounded-[2px] border border-[#CFC4B2] overflow-hidden isolate bg-[#101F19] cursor-pointer`}
              >
                <SafeEditorialImage
                  src={item.imageUrl}
                  alt={item.imageAlt || item.title}
                  className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1813]/90 via-[#0D1813]/32 to-transparent pointer-events-none" />
                <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-8 space-y-2">
                  <span className="bt-font-en text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#E6D1A5]">
                    {item.category}
                  </span>
                  <h2 className="text-xl sm:text-2xl lg:text-[28px] font-bold text-[#FAF6EE] leading-[1.28]">
                    <SequentialUnderlineText text={item.title} />
                  </h2>
                  <span className="text-xs text-[#DDD4C6] tabular-nums">
                    {item.author} · {item.date}
                  </span>
                </div>
              </article>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

export function BlogAllThingsSubPage({
  articles,
  categories,
  initialCategory,
  onOpenArticle,
  onNavigate,
}: {
  articles: BlogArticle[];
  categories: BlogCategory[];
  initialCategory?: string;
  onOpenArticle: (article: BlogArticle) => void;
  onNavigate: (path: string) => void;
}) {
  const catNames = useMemo(() => {
    const list = categories
      .filter((c) => !c.hidden && c.section === 'allthings')
      .map((c) => c.name);
    return ['ALL', ...list];
  }, [categories]);

  const [selected, setSelected] = useState<string>(initialCategory || 'ALL');
  useEffect(() => {
    if (initialCategory) setSelected(initialCategory);
  }, [initialCategory]);

  const filtered = useMemo(() => {
    if (selected === 'ALL') {
      return articles.filter((a) => a.section === 'allthings' || a.section === 'story');
    }
    return articles.filter((a) => a.category === selected);
  }, [articles, selected]);

  const lead = filtered[0];
  const pair = filtered.slice(1, 3);
  const rest = filtered.slice(3);

  return (
    <section className="pt-[84px] sm:pt-[102px] pb-24 bg-transparent min-h-screen">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <header className="mb-10 text-center">
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="inline-flex items-center gap-1.5 bt-font-en text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B6056] hover:text-[#A52B35] mb-3 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Journal Home
          </button>
          <h1 className="bt-font-serif text-[clamp(2.4rem,5vw,4rem)] font-semibold leading-[1.04] text-[#1F1A17]">
            All Things DICE
          </h1>
          <p className="mt-2 text-sm text-[#6B6056]">
            รวมเรื่องราว คู่มือ บันทึกครบรอบ และจดหมายจากแฟนด้อม PRIZE
          </p>

          <div className="mt-7 flex items-center justify-center gap-6 overflow-x-auto no-scrollbar border-b border-[#D8CFC0]">
            {catNames.map((cat) => {
              const active = selected === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelected(cat)}
                  className={`relative shrink-0 pb-3.5 bt-font-en text-[11.5px] uppercase tracking-[0.13em] transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1F1A17] font-semibold'
                      : 'text-[#786C5F] hover:text-[#1F1A17] font-medium'
                  }`}
                >
                  {cat}
                  {active && (
                    <motion.span
                      layoutId="bt-sub-at-underline"
                      transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                      className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#1B3B2E]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </header>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selected}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          >
            {lead && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
                <article
                  data-blog-card-id={lead.id}
                  onClick={() => onOpenArticle(lead)}
                  className="lg:col-span-7 group relative min-h-[400px] sm:min-h-[480px] rounded-[2px] border border-[#CFC4B2] overflow-hidden isolate bg-[#101F19] cursor-pointer"
                >
                  <SafeEditorialImage
                    src={lead.imageUrl}
                    alt={lead.imageAlt || lead.title}
                    className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1813]/90 via-[#0D1813]/30 to-transparent" />
                  <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-10 space-y-2">
                    <span className="bt-font-en text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#E6D1A5]">
                      {lead.category}
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#FAF6EE] leading-[1.28]">
                      <SequentialUnderlineText text={lead.title} />
                    </h2>
                    <span className="text-xs text-[#DDD4C6] tabular-nums">{lead.date}</span>
                  </div>
                </article>

                <div className="lg:col-span-5 divide-y divide-[#D8CFC0] border-y border-[#D8CFC0] flex flex-col justify-between">
                  {pair.map((item) => (
                    <article
                      key={item.id}
                      data-blog-card-id={item.id}
                      onClick={() => onOpenArticle(item)}
                      className="group flex gap-5 items-center py-6 flex-1 cursor-pointer"
                    >
                      <div className="w-28 sm:w-36 aspect-[4/3] rounded-[2px] border border-[#D8CFC0] overflow-hidden shrink-0 bg-[#E8E0D4]">
                        <SafeEditorialImage
                          src={item.imageUrl}
                          alt={item.imageAlt || item.title}
                          className={IMAGE_HOVER}
                        />
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <span className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A52B35]">
                          {item.category}
                        </span>
                        <h3 className="text-base font-bold leading-[1.38] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
                          <SequentialUnderlineText text={item.title} />
                        </h3>
                        <p className="text-xs text-[#7A6C5E] tabular-nums">{item.date}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {rest.length > 0 && (
              <div className="pt-8 border-t border-[#D8CFC0] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {rest.map((item) => (
                  <article
                    key={item.id}
                    data-blog-card-id={item.id}
                    onClick={() => onOpenArticle(item)}
                    className="group cursor-pointer"
                  >
                    <div className="aspect-[4/3.1] w-full overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4]">
                      <SafeEditorialImage
                        src={item.imageUrl}
                        alt={item.imageAlt || item.title}
                        className={IMAGE_HOVER}
                      />
                    </div>
                    <p className="mt-3 bt-font-en text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A52B35]">
                      {item.category}
                    </p>
                    <h3 className="mt-1 text-[16px] font-bold leading-[1.4] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
                      <SequentialUnderlineText text={item.title} />
                    </h3>
                    <p className="mt-1 text-xs text-[#7A6C5E] tabular-nums">{item.date}</p>
                  </article>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

export function BlogArticlePage({
  article,
  related,
  lang,
  isTranslating = false,
  onChangeLang,
  onOpenArticle,
  onNavigate,
  onNotify,
}: {
  article: BlogArticle;
  related: BlogArticle[];
  lang: BlogLang;
  isTranslating?: boolean;
  onChangeLang: (lang: BlogLang) => void;
  onOpenArticle: (article: BlogArticle) => void;
  onNavigate: (path: string) => void;
  onNotify: (msg: string, tone?: 'ok' | 'error') => void;
}) {
  const { scrollYProgress } = useScroll();
  const [copied, setCopied] = useState(false);

  const handleCopyUrl = async () => {
    const shareUrl = `https://www.blog.prizefordice.com/${encodeURIComponent(article.slug)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onNotify(`คัดลอกลิงก์แล้ว: ${shareUrl}`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('ไม่สามารถคัดลอกลิงก์ได้', 'error');
    }
  };

  const origLines = (article.originalLyrics || '').split('\n');
  const thaiLines = (article.thaiLyrics || '').split('\n');
  const hasLyrics = Boolean(article.originalLyrics?.trim() || article.thaiLyrics?.trim());

  return (
    <article className="bg-transparent min-h-screen">
      <motion.div
        style={{ scaleX: scrollYProgress, transformOrigin: 'left center' }}
        className="fixed top-0 inset-x-0 h-[3px] bg-[#A52B35] z-[60]"
      />

      {/* Top Reading Toolbar & Centered Monograph Header */}
      <div className="pt-[84px] sm:pt-[104px] pb-10 px-4 sm:px-6 lg:px-10 max-w-[1040px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#D8CFC0] mb-10">
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="inline-flex items-center gap-1.5 bt-font-en text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5C5147] hover:text-[#A52B35] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Journal
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <div data-no-translate className="inline-flex items-center gap-0.5 rounded-[2px] border border-[#D8CFC0] bg-[#FCF9F4] p-0.5">
              <Globe className="w-3.5 h-3.5 text-[#A52B35] ml-2 mr-1" />
              {BLOG_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onChangeLang(l.code)}
                  className={`px-2 py-1 text-[10px] font-bold tracking-[0.1em] transition-colors cursor-pointer ${
                    lang === l.code
                      ? 'bg-[#1B3B2E] text-[#F5EFE5]'
                      : 'text-[#6B6056] hover:text-[#1F1A17]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyUrl}
              className="h-8 px-3 rounded-[2px] border border-[#CFC4B2] bg-[#FCF9F4] text-[#1F1A17] hover:bg-[#1F1A17] hover:text-[#F7F3EC] transition-colors inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'คัดลอกแล้ว' : 'แชร์'}</span>
            </button>
          </div>
        </div>

        <header className="text-center max-w-[820px] mx-auto space-y-5 mb-10">
          <div className="flex flex-wrap items-center justify-center gap-2.5 bt-font-en text-[11px] font-semibold uppercase tracking-[0.18em]">
            <span className="text-[#A52B35]">{article.category}</span>
            <span className="text-[#B8AC9A]" aria-hidden="true">·</span>
            <span className="text-[#6B6056] tabular-nums">{article.date}</span>
            <span className="text-[#B8AC9A]" aria-hidden="true">·</span>
            <span className="text-[#6B6056]">{article.readTime}</span>
            <span className="text-[#B8AC9A]" aria-hidden="true">·</span>
            <span className="text-[#6B6056]">{article.author}</span>
          </div>

          <h1 className="text-[clamp(1.85rem,4.2vw,3.15rem)] font-bold tracking-[-0.02em] leading-[1.2] text-[#1F1A17] text-balance">
            {article.title}
          </h1>

          <p className="text-base sm:text-[18px] text-[#5C5147] leading-[1.7] max-w-[62ch] mx-auto">
            {article.excerpt}
          </p>

          {isTranslating && lang !== 'th' && (
            <div className="inline-flex items-center gap-2 px-4 py-2 border border-[#D8CFC0] bg-[#FCF9F4] text-xs font-medium text-[#A52B35]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              กำลังแปลภาษา...
            </div>
          )}
        </header>

        {/* Full Framed Hero Plate */}
        <figure className="mb-12">
          <div className="aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-[#CFC4B2] bg-[#E8E0D4]">
            <SafeEditorialImage
              src={article.imageUrl}
              alt={article.imageAlt || article.title}
              loading="eager"
            />
          </div>
          {article.imageAlt && (
            <figcaption className="mt-3 text-center bt-font-serif italic text-[14px] text-[#6B6056]">
              {article.imageAlt}
            </figcaption>
          )}
        </figure>
      </div>

      {/* Optimal 65–75ch Editorial Reading Column */}
      <div className="px-4 sm:px-6 max-w-[740px] mx-auto pb-16">
        {article.callout?.text && (
          <div className="mb-10 bg-[#FCF9F4] border-y border-[#C9B99F] py-6 px-5 sm:px-7">
            <p className="bt-font-en text-[10.5px] font-semibold tracking-[0.2em] text-[#A52B35] uppercase mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {article.callout.label}
            </p>
            <p className="text-[15.5px] leading-[1.8] text-[#2F2722]">{article.callout.text}</p>
          </div>
        )}

        <MarkdownRichBody content={article.body} />
      </div>

      {/* Archival Bilingual Lyrics Monograph (Zero Legacy Purple!) */}
      {hasLyrics && (
        <div className="px-4 sm:px-6 lg:px-10 max-w-[980px] mx-auto pb-20">
          <section className="rounded-[2px] bg-[#FCF9F4] border border-[#C9B99F] overflow-hidden">
            <div className="px-5 sm:px-8 py-5 border-b border-[#C9B99F] flex flex-wrap items-center justify-between gap-3 bg-[#F3ECE0]">
              <div>
                <p className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A52B35]">
                  Bilingual Sheet
                </p>
                <h2 className="text-[17px] sm:text-xl font-bold text-[#1F1A17]">
                  ท่อนฮุคไทย–อังกฤษ &amp; เรื่องราวของเพลง
                </h2>
              </div>
              {article.songMeta?.album && (
                <span className="bt-font-serif italic text-[15px] text-[#1B3B2E]">
                  {article.songMeta.album}
                </span>
              )}
            </div>

            <div className="hidden md:grid md:grid-cols-2 divide-x divide-[#DED5C7] border-b border-[#DED5C7] bg-[#F7F3EC]">
              <p className="px-7 py-2.5 bt-font-en text-[10px] font-semibold tracking-[0.18em] text-[#6B6056] uppercase">
                ภาษาไทย · Thai / Original
              </p>
              <p className="px-7 py-2.5 bt-font-en text-[10px] font-semibold tracking-[0.18em] text-[#A52B35] uppercase">
                English Translation
              </p>
            </div>

            <div className="divide-y divide-[#E7DFD2]">
              {Array.from({ length: Math.max(origLines.length, thaiLines.length) }).map((_, i) => {
                const leftRaw = origLines[i] || '';
                const rightRaw = thaiLines[i] || '';
                const isSectionHeader = /^\[.+\]$/.test(leftRaw.trim()) || /^\[.+\]$/.test(rightRaw.trim());
                if (isSectionHeader) {
                  return (
                    <div
                      key={i}
                      className="px-5 sm:px-7 py-2.5 bg-[#F2EAE0] border-y border-[#D8CFC0]"
                    >
                      <span className="bt-font-en text-[11px] font-bold tracking-[0.16em] uppercase text-[#1B3B2E]">
                        {leftRaw.trim().replace(/^\[|\]$/g, '') || rightRaw.trim().replace(/^\[|\]$/g, '')}
                      </span>
                    </div>
                  );
                }
                return (
                  <div
                    key={i}
                    className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-[#E7DFD2]"
                  >
                    <p className="px-5 sm:px-7 pt-3 pb-1 md:py-3 text-[15px] leading-[1.82] text-[#1F1A17] font-medium md:font-normal">
                      <span className="md:hidden block bt-font-en text-[9.5px] font-semibold tracking-[0.14em] text-[#7A6C5E] uppercase mb-0.5">
                        Thai / Original
                      </span>
                      {leftRaw || '\u00A0'}
                    </p>
                    <p className="px-5 sm:px-7 pb-3.5 pt-0.5 md:py-3 text-[14.5px] sm:text-[15px] leading-[1.78] text-[#4E443B]">
                      <span className="md:hidden block bt-font-en text-[9.5px] font-semibold tracking-[0.14em] text-[#A52B35] uppercase mb-0.5">
                        English
                      </span>
                      {rightRaw || '\u00A0'}
                    </p>
                  </div>
                );
              })}
            </div>

            {article.songMeta?.streamingUrl && (
              <div className="px-5 sm:px-8 py-4 bg-[#F3ECE0] border-t border-[#C9B99F] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#5C5147]">
                <span>
                  แสดงเฉพาะท่อนไฮไลต์สำคัญและคำแปลความหมาย เพื่อเคารพลิขสิทธิ์ผู้แต่งเพลง
                </span>
                <a
                  href={article.songMeta.streamingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-1.5 px-4 py-2 rounded-[2px] bg-[#1B3B2E] text-[#F5EFE5] bt-font-en text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-[#A52B35] transition-colors shrink-0"
                >
                  ฟัง &amp; อ่านเนื้อเต็มทางการ
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Related Stories Shelf */}
      {related.length > 0 && (
        <section className="py-16 bg-[#FCF9F4] border-t border-[#D8CFC0]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
            <p className="bt-font-en text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A52B35] mb-1">
              Continue Reading
            </p>
            <h2 className="bt-font-serif text-3xl font-semibold text-[#1F1A17] mb-8">
              เรื่องราวที่เกี่ยวข้อง
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {related.slice(0, 3).map((item) => (
                <article
                  key={item.id}
                  data-blog-card-id={item.id}
                  onClick={() => onOpenArticle(item)}
                  className="group cursor-pointer"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-[#D8CFC0] bg-[#E8E0D4]">
                    <SafeEditorialImage
                      src={item.imageUrl}
                      alt={item.imageAlt || item.title}
                      className={IMAGE_HOVER}
                    />
                  </div>
                  <p className="mt-3.5 bt-font-en text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A52B35]">
                    {item.category} · {item.date}
                  </p>
                  <h3 className="mt-1 text-[17px] font-bold leading-[1.38] text-[#1F1A17] group-hover:text-[#A52B35] transition-colors">
                    <SequentialUnderlineText text={item.title} />
                  </h3>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}

export function BlogArchiveModal({
  open,
  articles,
  onClose,
  onSelectArticle,
}: {
  open: boolean;
  articles: BlogArticle[];
  onClose: () => void;
  onSelectArticle: (article: BlogArticle) => void;
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return articles.slice(0, 14);
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [articles, query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-[80] bg-[#101F19]/55 backdrop-blur-sm p-4 md:p-8 flex items-start justify-center overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl mt-10 rounded-[2px] bg-[#FCF9F4] shadow-2xl border border-[#C9B99F] overflow-hidden"
          >
            <div className="p-5 border-b border-[#D8CFC0] flex items-center gap-3 bg-[#F7F3EC]">
              <Search className="w-5 h-5 text-[#A52B35] shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
                placeholder="ค้นหาบทความ เนื้อเพลง หมวดหมู่ หรือแท็ก..."
                className="flex-1 text-base outline-none bg-transparent text-[#1F1A17] placeholder:text-[#8E8173]"
              />
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 hover:bg-[#EAE2D3] flex items-center justify-center cursor-pointer text-[#1F1A17]"
                aria-label="ปิด"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[62vh] overflow-y-auto divide-y divide-[#E4DCD0]">
              {results.length === 0 ? (
                <div className="py-16 text-center text-sm text-[#6B6056]">
                  ไม่พบบทความที่ตรงกับ “{query}”
                </div>
              ) : (
                results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectArticle(item);
                      onClose();
                    }}
                    className="w-full text-left p-4 flex items-center gap-4 hover:bg-[#F3ECE0] transition-colors cursor-pointer group"
                  >
                    <div className="w-16 h-12 rounded-[2px] border border-[#D8CFC0] overflow-hidden shrink-0 bg-[#E8E0D4]">
                      <SafeEditorialImage src={item.imageUrl} alt={item.title} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="bt-font-en text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A52B35]">
                        {item.category} · {item.date}
                      </p>
                      <p className="text-sm font-bold text-[#1F1A17] truncate group-hover:text-[#A52B35]">
                        {item.title}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 shrink-0 text-[#8E8173] group-hover:text-[#A52B35]" />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
