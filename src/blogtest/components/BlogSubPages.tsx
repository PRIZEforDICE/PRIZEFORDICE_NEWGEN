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
  'transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]';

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

  // Repeating 7-card rhythm: Row A (3+6+3), Row B (4-col uniform)
  const chunks: BlogArticle[][] = [];
  for (let i = 0; i < items.length; i += 7) {
    chunks.push(items.slice(i, i + 7));
  }

  return (
    <section className="pt-[88px] sm:pt-[104px] pb-24 w-full px-3 sm:px-5 lg:px-6 xl:px-7 bg-white min-h-screen">
      <div className="mb-10 pb-6 border-b border-neutral-200/80 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500 hover:text-[#111111] mb-3 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> HOME
          </button>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111111]">
            THE LATEST
          </h1>
        </div>
        <p className="text-sm text-neutral-500 max-w-md">
          อัปเดตข่าวสาร บทความพิเศษ และความเคลื่อนไหวล่าสุดของวง DICE และแฟนด้อม PRIZE
        </p>
      </div>

      <div className="space-y-12">
        {chunks.map((group, gIdx) => {
          const rowA = group.slice(0, 3);
          const rowB = group.slice(3, 7);
          return (
            <div key={gIdx} className="space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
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
                        className={`relative w-full overflow-hidden isolate bg-neutral-100 rounded-[24px] ${
                          isCenter ? 'aspect-[16/11] lg:min-h-[460px]' : 'aspect-[4/3.6]'
                        }`}
                      >
                        <SafeEditorialImage
                          src={item.imageUrl}
                          alt={item.imageAlt || item.title}
                          className={IMAGE_HOVER}
                        />
                      </div>
                      <h2
                        className={`mt-4 font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors leading-[1.38] ${
                          isCenter ? 'text-2xl sm:text-3xl' : 'text-[17px]'
                        }`}
                      >
                        <SequentialUnderlineText text={item.title} />
                      </h2>
                      <p className="mt-1.5 text-xs text-neutral-500 tabular-nums">
                        {item.author} · {item.date}
                      </p>
                    </article>
                  );
                })}
              </div>

              {rowB.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
                  {rowB.map((item) => (
                    <article
                      key={item.id}
                      data-blog-card-id={item.id}
                      onClick={() => onOpenArticle(item)}
                      className="group cursor-pointer flex flex-col"
                    >
                      <div className="relative aspect-[4/3.4] w-full overflow-hidden isolate bg-neutral-100 rounded-[24px]">
                        <SafeEditorialImage
                          src={item.imageUrl}
                          alt={item.imageAlt || item.title}
                          className={IMAGE_HOVER}
                        />
                      </div>
                      <h3 className="mt-3.5 text-[16px] font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors leading-[1.4]">
                        <SequentialUnderlineText text={item.title} />
                      </h3>
                      <p className="mt-1 text-xs text-neutral-500 tabular-nums">{item.date}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          );
        })}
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
    <section className="pt-[88px] sm:pt-[104px] pb-24 w-full px-3 sm:px-5 lg:px-6 xl:px-7 bg-white min-h-screen">
      <div className="mb-10 pb-6 border-b border-neutral-200/80">
        <button
          type="button"
          onClick={() => onNavigate('/blog')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500 hover:text-[#111111] mb-3 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> HOME
        </button>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111111]">
          DICE’s Discography &amp; Lyrics
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          คลังผลงานเพลงและเนื้อเพลงทั้ง {tracks.length} บทเพลงของ DICE (SONRAY MUSIC)
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-x-3.5 sm:gap-x-5 gap-y-5 sm:gap-y-7">
        {tracks.map((track) => (
          <article
            key={track.id}
            data-blog-card-id={track.id}
            onClick={() => onOpenArticle(track)}
            className="group relative aspect-[3/4.2] rounded-[24px] overflow-hidden isolate bg-[#18181B] cursor-pointer"
          >
            <SafeEditorialImage
              src={track.imageUrl}
              alt={track.imageAlt || track.title}
              className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent pointer-events-none" />
            <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-7 space-y-2">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/75">
                {track.category}
              </span>
              <h2 className="text-base sm:text-xl lg:text-2xl font-bold text-white leading-[1.35]">
                <SequentialUnderlineText text={track.title} />
              </h2>
              <span className="text-[11px] text-white/75 tabular-nums">{track.date}</span>
            </div>
          </article>
        ))}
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

  // 7-card bento dark overlay grid: wide-left (2/3+1/3), triple (1/3+1/3+1/3), wide-right (1/3+2/3)
  const getSpan = (idx: number) => {
    const pos = idx % 7;
    if (pos === 0 || pos === 6) return 'lg:col-span-8';
    return 'lg:col-span-4';
  };

  return (
    <section className="pt-[88px] sm:pt-[104px] pb-24 w-full px-3 sm:px-5 lg:px-6 xl:px-7 bg-white min-h-screen">
      <div className="mb-8 text-center">
        <button
          type="button"
          onClick={() => onNavigate('/blog')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500 hover:text-[#111111] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> HOME
        </button>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111111]">
          THE CRITIC &amp; INTERVIEW
        </h1>

        <div className="mt-6 flex items-center justify-center gap-6 border-b border-neutral-200/80">
          {([
            { id: 'critic', label: 'THE CRITIC' },
            { id: 'interview', label: 'THE INTERVIEW' },
          ] as const).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative pb-3 text-xs sm:text-sm font-semibold uppercase tracking-wide transition-colors cursor-pointer ${
                  active
                    ? 'text-[#111111]'
                    : 'text-neutral-500 hover:text-[#111111]'
                }`}
              >
                {t.label}
                {active && (
                  <motion.span
                    layoutId="bt-sub-ci-underline"
                    transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                    className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#111111]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5"
      >
        {items.map((item, idx) => (
          <article
            key={item.id}
            data-blog-card-id={item.id}
            onClick={() => onOpenArticle(item)}
            className={`${getSpan(
              idx
            )} group relative h-[300px] sm:h-[340px] lg:h-[clamp(350px,29vw,490px)] rounded-[24px] sm:rounded-[28px] overflow-hidden isolate bg-[#18181B] cursor-pointer`}
          >
            <SafeEditorialImage
              src={item.imageUrl}
              alt={item.imageAlt || item.title}
              className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/32 to-transparent pointer-events-none" />
            <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-8 space-y-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/80">
                {item.category}
              </span>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white leading-[1.3]">
                <SequentialUnderlineText text={item.title} />
              </h2>
              <span className="text-xs text-white/75 tabular-nums">
                {item.author} · {item.date}
              </span>
            </div>
          </article>
        ))}
      </motion.div>
      </AnimatePresence>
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
    <section className="pt-[88px] sm:pt-[104px] pb-24 w-full px-3 sm:px-5 lg:px-6 xl:px-7 bg-white min-h-screen">
      <div className="mb-8 text-center">
        <button
          type="button"
          onClick={() => onNavigate('/blog')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500 hover:text-[#111111] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> HOME
        </button>
        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111111]">
          ALL THINGS DICE
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          รวมเรื่องราว คู่มือ บันทึกครบรอบ และจดหมายจากแฟนด้อม PRIZE
        </p>

        <div className="mt-6 flex items-center justify-center gap-5 overflow-x-auto no-scrollbar border-b border-neutral-200/80">
          {catNames.map((cat) => {
            const active = selected === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelected(cat)}
                className={`relative shrink-0 pb-3 text-xs font-semibold uppercase tracking-wide transition-colors cursor-pointer ${
                  active
                    ? 'text-[#111111]'
                    : 'text-neutral-500 hover:text-[#111111]'
                }`}
              >
                {cat}
                {active && (
                  <motion.span
                    layoutId="bt-sub-at-underline"
                    transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                    className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#111111]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={selected}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      >
      {lead && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-10">
          <article
            data-blog-card-id={lead.id}
            onClick={() => onOpenArticle(lead)}
            className="lg:col-span-7 group relative min-h-[420px] sm:min-h-[520px] rounded-[28px] overflow-hidden isolate bg-[#171226] cursor-pointer"
          >
            <SafeEditorialImage
              src={lead.imageUrl}
              alt={lead.imageAlt || lead.title}
              className={`absolute inset-0 w-full h-full object-cover ${IMAGE_HOVER}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent" />
            <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-10 space-y-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/80">
                {lead.category}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white leading-[1.3]">
                <SequentialUnderlineText text={lead.title} />
              </h2>
              <span className="text-xs text-white/75">{lead.date}</span>
            </div>
          </article>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
            {pair.map((item) => (
              <article
                key={item.id}
                data-blog-card-id={item.id}
                onClick={() => onOpenArticle(item)}
                className="group flex gap-4 items-center cursor-pointer border-b border-neutral-200/80 pb-5"
              >
                <div className="w-32 sm:w-40 aspect-[4/3] rounded-[18px] overflow-hidden shrink-0 bg-neutral-100">
                  <SafeEditorialImage
                    src={item.imageUrl}
                    alt={item.imageAlt || item.title}
                    className={IMAGE_HOVER}
                  />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7C3AED]">
                    {item.category}
                  </span>
                  <h3 className="text-base font-bold leading-[1.38] text-[#111111] group-hover:text-[#7C3AED] transition-colors">
                    <SequentialUnderlineText text={item.title} />
                  </h3>
                  <p className="text-xs text-neutral-500">{item.date}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {rest.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {rest.map((item) => (
            <article
              key={item.id}
              data-blog-card-id={item.id}
              onClick={() => onOpenArticle(item)}
              className="group cursor-pointer"
            >
              <div className="aspect-[4/3.2] w-full overflow-hidden rounded-[22px] bg-neutral-100">
                <SafeEditorialImage
                  src={item.imageUrl}
                  alt={item.imageAlt || item.title}
                  className={IMAGE_HOVER}
                />
              </div>
              <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7C3AED]">
                {item.category}
              </p>
              <h3 className="mt-1 text-[16px] font-bold leading-[1.4] group-hover:text-[#7C3AED] transition-colors">
                <SequentialUnderlineText text={item.title} />
              </h3>
              <p className="mt-1 text-xs text-neutral-500">{item.date}</p>
            </article>
          ))}
        </div>
      )}
      </motion.div>
      </AnimatePresence>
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

  const displayTitle = article.title;
  const displayExcerpt = article.excerpt;
  const displayBody = article.body;

  const origLines = (article.originalLyrics || '').split('\n');
  const thaiLines = (article.thaiLyrics || '').split('\n');
  const hasLyrics = Boolean(article.originalLyrics?.trim() || article.thaiLyrics?.trim());

  return (
    <article className="bg-white min-h-screen">
      <motion.div
        style={{ scaleX: scrollYProgress, transformOrigin: 'left center' }}
        className="fixed top-0 inset-x-0 h-[3px] bg-[#7C3AED] z-[60]"
      />

      <div className="pt-[88px] sm:pt-[108px] pb-16 px-4 sm:px-6 lg:px-8 max-w-[980px] mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500 hover:text-[#111111] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> BACK TO BLOG
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <div data-no-translate className="inline-flex items-center gap-1 rounded-[10px] bg-neutral-100 p-1">
              <Globe className="w-3.5 h-3.5 text-[#7C3AED] ml-1.5 mr-0.5" />
              {BLOG_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onChangeLang(l.code)}
                  className={`px-2.5 py-1 rounded-[7px] text-[10px] font-bold tracking-wider transition-all cursor-pointer ${
                    lang === l.code
                      ? 'bg-[#111111] text-white shadow-sm'
                      : 'text-neutral-600 hover:text-[#111111]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCopyUrl}
              className="h-8 px-3 rounded-[8px] border border-neutral-200 hover:bg-[#111111] hover:text-white transition-colors inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'คัดลอกแล้ว' : 'แชร์'}</span>
            </button>
          </div>
        </div>

        <header className="space-y-4 mb-10">
          <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.12em]">
            <span className="text-[#7C3AED]">{article.category}</span>
            <span className="text-neutral-300">·</span>
            <span className="text-neutral-500">{article.date}</span>
            <span className="text-neutral-300">·</span>
            <span className="text-neutral-500">{article.readTime}</span>
            <span className="text-neutral-300">·</span>
            <span className="text-neutral-500">{article.author}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-[46px] font-bold tracking-tight leading-[1.2] text-[#111111]">
            {displayTitle}
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 leading-[1.7]">{displayExcerpt}</p>

          {isTranslating && lang !== 'th' && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-[#FAF8FF] border border-purple-100 text-xs font-medium text-[#7C3AED]">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              กำลังแปลภาษา...
            </div>
          )}
        </header>

        <div className="aspect-[16/10] w-full overflow-hidden rounded-[28px] bg-neutral-100 mb-12">
          <SafeEditorialImage
            src={article.imageUrl}
            alt={article.imageAlt || article.title}
            loading="eager"
          />
        </div>

        {article.callout?.text && (
          <div className="mb-10 rounded-[24px] bg-[#FAF8FF] border border-purple-100 p-6">
            <p className="text-[10px] font-bold tracking-[0.2em] text-[#7C3AED] uppercase mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {article.callout.label}
            </p>
            <p className="text-[15px] leading-[1.75] text-[#27272A]">{article.callout.text}</p>
          </div>
        )}

        <MarkdownRichBody content={displayBody} />

        {hasLyrics && (
          <section className="mt-12 sm:mt-14 rounded-[22px] sm:rounded-[26px] bg-[#FAF8FF] border border-purple-100 overflow-hidden shadow-[0_8px_28px_rgba(124,58,237,0.06)]">
            <div className="px-5 sm:px-6 py-4 border-b border-purple-100 flex flex-wrap items-center justify-between gap-2 bg-white/70">
              <h2 className="text-[15px] sm:text-base font-bold text-[#111111]">
                ท่อนฮุคไทย–อังกฤษ &amp; เรื่องราวของเพลง
              </h2>
              {article.songMeta?.album && (
                <span className="text-[11px] font-semibold tracking-wide text-[#7C3AED] bg-purple-50 border border-purple-100 px-2.5 py-0.5 rounded-full shrink-0">
                  {article.songMeta.album}
                </span>
              )}
            </div>
            <div className="hidden md:grid md:grid-cols-2 divide-x divide-purple-100 border-b border-purple-100/70 bg-white/50">
              <p className="px-6 py-2.5 text-[10px] font-bold tracking-[0.16em] text-neutral-500 uppercase">
                ภาษาไทย (Thai / Original)
              </p>
              <p className="px-6 py-2.5 text-[10px] font-bold tracking-[0.16em] text-[#7C3AED] uppercase">
                English Translation
              </p>
            </div>
            <div className="divide-y divide-purple-100/60">
              {Array.from({ length: Math.max(origLines.length, thaiLines.length) }).map((_, i) => {
                const leftRaw = origLines[i] || '';
                const rightRaw = thaiLines[i] || '';
                const isSectionHeader = /^\[.+\]$/.test(leftRaw.trim()) || /^\[.+\]$/.test(rightRaw.trim());
                if (isSectionHeader) {
                  return (
                    <div
                      key={i}
                      className="px-5 sm:px-6 py-2.5 bg-purple-100/45 border-y border-purple-100/80 flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED] shrink-0" />
                      <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-[#6D28D9]">
                        {leftRaw.trim().replace(/^\[|\]$/g, '') || rightRaw.trim().replace(/^\[|\]$/g, '')}
                      </span>
                    </div>
                  );
                }
                return (
                  <div
                    key={i}
                    className="grid grid-cols-1 md:grid-cols-2 md:divide-x divide-purple-100/70"
                  >
                    <p className="px-5 sm:px-6 pt-3 pb-1 md:py-3 text-[15px] leading-[1.82] text-[#111111] font-medium md:font-normal">
                      <span className="md:hidden block text-[9px] font-bold tracking-[0.14em] text-neutral-400 uppercase mb-0.5">
                        Thai / Original
                      </span>
                      {leftRaw || '\u00A0'}
                    </p>
                    <p className="px-5 sm:px-6 pb-3.5 pt-0.5 md:py-3 text-[14.5px] sm:text-[15px] leading-[1.78] text-[#3F3F46]">
                      <span className="md:hidden block text-[9px] font-bold tracking-[0.14em] text-[#7C3AED] uppercase mb-0.5">
                        English
                      </span>
                      {rightRaw || '\u00A0'}
                    </p>
                  </div>
                );
              })}
            </div>
            {article.songMeta?.streamingUrl && (
              <div className="px-5 sm:px-6 py-3.5 bg-white/75 border-t border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-neutral-600">
                <span>
                  แสดงเฉพาะท่อนไฮไลต์สำคัญและคำแปลความหมาย เพื่อเคารพลิขสิทธิ์ผู้แต่งเพลง
                </span>
                <a
                  href={article.songMeta.streamingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#111111] text-white text-[11px] font-semibold hover:bg-[#7C3AED] transition-colors shrink-0"
                >
                  ฟัง &amp; อ่านเนื้อเต็มทางการ
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </section>
        )}
      </div>

      {related.length > 0 && (
        <section className="py-16 w-full px-3 sm:px-5 lg:px-6 xl:px-7 border-t border-neutral-200/80">
          <h2 className="text-2xl font-bold mb-8">เรื่องราวที่เกี่ยวข้อง</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {related.slice(0, 3).map((item) => (
              <article
                key={item.id}
                data-blog-card-id={item.id}
                onClick={() => onOpenArticle(item)}
                className="group cursor-pointer"
              >
                <div className="aspect-[16/10] w-full overflow-hidden rounded-[22px] bg-neutral-100">
                  <SafeEditorialImage
                    src={item.imageUrl}
                    alt={item.imageAlt || item.title}
                    className={IMAGE_HOVER}
                  />
                </div>
                <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7C3AED]">
                  {item.category}
                </p>
                <h3 className="mt-1 text-[17px] font-bold leading-[1.38] group-hover:text-[#7C3AED] transition-colors">
                  <SequentialUnderlineText text={item.title} />
                </h3>
              </article>
            ))}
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
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-[80] bg-black/45 backdrop-blur-md p-4 md:p-8 flex items-start justify-center overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.975 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl mt-10 rounded-[20px] bg-white shadow-2xl border border-black/10 overflow-hidden"
          >
            <div className="p-5 border-b border-neutral-200 flex items-center gap-3">
              <Search className="w-5 h-5 text-[#7C3AED] shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
                placeholder="ค้นหาบทความ เนื้อเพลง หมวดหมู่ หรือแท็ก..."
                className="flex-1 text-base outline-none bg-transparent text-[#111111] placeholder:text-neutral-400"
              />
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-[8px] hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
                aria-label="ปิด"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[62vh] overflow-y-auto divide-y divide-neutral-200/80">
              {results.length === 0 ? (
                <div className="py-16 text-center text-sm text-neutral-500">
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
                    className="w-full text-left p-4 flex items-center gap-4 hover:bg-[#FAF8FF] transition-colors cursor-pointer group"
                  >
                    <div className="w-16 h-12 rounded-[10px] overflow-hidden shrink-0 bg-neutral-100">
                      <SafeEditorialImage src={item.imageUrl} alt={item.title} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7C3AED]">
                        {item.category} · {item.date}
                      </p>
                      <p className="text-sm font-bold text-[#111111] truncate group-hover:text-[#7C3AED]">
                        {item.title}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 shrink-0 text-neutral-400 group-hover:text-[#7C3AED]" />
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
