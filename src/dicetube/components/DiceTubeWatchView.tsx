import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  ExternalLink,
  Maximize2,
  Minimize2,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DICETUBE_CANONICAL_ORIGIN, formatCompactViews, formatRelativeDate } from '../constants';
import type { DiceTubeCopy } from '../i18n';
import type { DiceTubeLang, DiceTubeVideo } from '../types';

interface DiceTubeWatchViewProps {
  video: DiceTubeVideo;
  allVideos: DiceTubeVideo[];
  copy: DiceTubeCopy;
  lang: DiceTubeLang;
  isLiked: boolean;
  isDisliked: boolean;
  isSaved: boolean;
  onBack: () => void;
  onSelectVideo: (videoId: string) => void;
  onToggleLike: (videoId: string) => void;
  onToggleDislike: (videoId: string) => void;
  onToggleSave: (videoId: string) => void;
}

export function DiceTubeWatchView({
  video,
  allVideos,
  copy,
  lang,
  isLiked,
  isDisliked,
  isSaved,
  onBack,
  onSelectVideo,
  onToggleLike,
  onToggleDislike,
  onToggleSave,
}: DiceTubeWatchViewProps) {
  const [theater, setTheater] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const recommended = useMemo(() => {
    const others = allVideos.filter((v) => v.id !== video.id);
    const sameCat = others.filter((v) => v.category === video.category);
    const rest = others.filter((v) => v.category !== video.category);
    return [...sameCat, ...rest].slice(0, 18);
  }, [allVideos, video.id, video.category]);

  const handleShare = async () => {
    const shareUrl = `${DICETUBE_CANONICAL_ORIGIN}/?v=${encodeURIComponent(video.id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${video.title} | DICETUBE`, url: shareUrl });
        return;
      }
    } catch {
      // Fallback to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  const relDate = formatRelativeDate(video.publishedAt, lang, video.publishedTimeText);

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/65 dark:bg-[#141020]/70 border border-[#CEC9DE]/60 dark:border-white/10 text-xs font-semibold text-[#4930A8] dark:text-[#ECE9F4] hover:bg-[#6D4AFF] hover:text-white transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{copy.backToFeed}</span>
      </button>

      <div
        className={`grid gap-6 ${
          theater ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-12'
        }`}
      >
        {/* Player + info */}
        <div className={theater ? 'space-y-4' : 'xl:col-span-8 space-y-4'}>
          <div className="relative rounded-3xl overflow-hidden bg-black border border-[#CEC9DE]/50 dark:border-white/12 shadow-[0_24px_60px_-24px_rgba(73,48,168,0.45)] aspect-video">
            <iframe
              key={video.id}
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(
                video.id
              )}?autoplay=1&rel=0&modestbranding=1`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>

          <div className="rounded-3xl bg-white/58 dark:bg-[#15131E]/64 backdrop-blur-xl border border-white/75 dark:border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),0_16px_40px_-22px_rgba(73,48,168,0.22)] p-4 sm:p-6 space-y-4">
            <h1 className="text-lg sm:text-xl font-bold leading-snug text-[#22212A] dark:text-[#F4F3F8]">
              {video.title}
            </h1>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 text-xs text-[#4930A8]/80 dark:text-[#D5C9FF]/80">
                <p className="font-bold text-sm text-[#22212A] dark:text-white">
                  {video.channelTitle} <span className="font-normal text-[#6D4AFF] dark:text-[#B9A7FF]">({video.channelHandle})</span>
                </p>
                <p className="font-mono tabular-nums">
                  {formatCompactViews(video.viewCount, lang)} {copy.views}
                  {relDate ? ` · ${relDate}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-full bg-[#F1ECFF]/80 dark:bg-white/10 border border-[#CEC9DE]/60 dark:border-white/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onToggleLike(video.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isLiked
                        ? 'bg-[#6D4AFF] text-white'
                        : 'text-[#22212A] dark:text-[#ECE9F4] hover:bg-[#ECD9CF]/70 dark:hover:bg-white/10'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>{copy.like}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleDislike(video.id)}
                    aria-label={copy.dislike}
                    className={`px-3 py-2 border-l border-[#CEC9DE]/60 dark:border-white/10 transition-colors cursor-pointer ${
                      isDisliked
                        ? 'bg-[#6D4AFF] text-white'
                        : 'text-[#22212A] dark:text-[#ECE9F4] hover:bg-[#ECD9CF]/70 dark:hover:bg-white/10'
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleSave(video.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    isSaved
                      ? 'bg-[#6D4AFF] border-[#6D4AFF] text-white'
                      : 'bg-[#F1ECFF]/80 dark:bg-white/10 border-[#CEC9DE]/60 dark:border-white/10 text-[#22212A] dark:text-[#ECE9F4] hover:border-[#6D4AFF]'
                  }`}
                >
                  {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                  <span>{isSaved ? copy.saved : copy.save}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#F1ECFF]/80 dark:bg-white/10 border border-[#CEC9DE]/60 dark:border-white/10 text-[#22212A] dark:text-[#ECE9F4] hover:border-[#6D4AFF] transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copied ? copy.copied : copy.share}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTheater((t) => !t)}
                  className="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#F1ECFF]/80 dark:bg-white/10 border border-[#CEC9DE]/60 dark:border-white/10 text-[#22212A] dark:text-[#ECE9F4] hover:border-[#6D4AFF] transition-colors cursor-pointer"
                >
                  {theater ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>{theater ? copy.defaultMode : copy.theaterMode}</span>
                </button>

                <a
                  href={video.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[#FF0033] hover:bg-[#e0002d] text-white transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{copy.openYouTube}</span>
                </a>
              </div>
            </div>

            {video.description && (
              <div className="rounded-2xl bg-[#F1ECFF]/80 dark:bg-white/5 border border-[#CEC9DE]/40 dark:border-white/10 p-4 space-y-2">
                <p
                  className={`text-xs sm:text-sm whitespace-pre-line leading-relaxed text-[#22212A] dark:text-[#ECE9F4]/90 ${
                    descExpanded ? '' : 'line-clamp-3'
                  }`}
                >
                  {video.description}
                </p>
                {video.description.length > 160 && (
                  <button
                    type="button"
                    onClick={() => setDescExpanded((v) => !v)}
                    className="text-xs font-bold text-[#6D4AFF] dark:text-[#B9A7FF] hover:underline cursor-pointer"
                  >
                    {descExpanded ? copy.showLess : copy.showMore}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Recommended Next */}
        <aside className={theater ? 'space-y-3' : 'xl:col-span-4 space-y-3'}>
          <h2 className="text-sm font-extrabold text-[#22212A] dark:text-[#F4F3F8] px-1">
            {copy.upNext}
          </h2>
          <div
            className={
              theater
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'
                : 'space-y-2.5'
            }
          >
            {recommended.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectVideo(item.id)}
                className="w-full flex gap-3 p-2 rounded-2xl bg-white/62 dark:bg-[#18122a]/68 border border-white/75 dark:border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] hover:bg-white/85 dark:hover:bg-[#221a38]/85 text-left transition-colors cursor-pointer group"
              >
                <div className="relative w-36 aspect-video rounded-xl overflow-hidden bg-[#F1ECFF] dark:bg-[#1b152b] shrink-0">
                  <img
                    src={`https://i.ytimg.com/vi/${item.id}/mqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const el = e.currentTarget;
                      if (!el.dataset.fb) {
                        el.dataset.fb = '1';
                        el.src = `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;
                      } else {
                        el.style.opacity = '0';
                      }
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  {item.durationText && (
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-mono tabular-nums">
                      {item.durationText}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs font-semibold leading-snug text-[#22212A] dark:text-[#F4F3F8] line-clamp-2 group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF]">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-[#6D4AFF]/75 dark:text-[#D5C9FF]/70 truncate">
                    {item.channelHandle}
                  </p>
                  <p className="text-[10px] font-mono tabular-nums text-[#6D4AFF]/65 dark:text-[#B9A7FF]/60">
                    {formatCompactViews(item.viewCount, lang)} {copy.views}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
