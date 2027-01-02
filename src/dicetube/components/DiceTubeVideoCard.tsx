import { Check, Clock, Play, Radio } from 'lucide-react';
import { memo, useMemo } from 'react';
import { DICETUBE_CATEGORY_STYLES } from '../categoryGroups';
import { formatCompactViews, formatRelativeDate } from '../constants';
import type { DiceTubeCopy } from '../i18n';
import type { DiceTubeLang, DiceTubeVideo } from '../types';

interface DiceTubeVideoCardProps {
  video: DiceTubeVideo;
  copy: DiceTubeCopy;
  lang: DiceTubeLang;
  channelAvatar?: string;
  isSaved: boolean;
  compactShort?: boolean;
  showCategoryTag?: boolean;
  onSelect: (videoId: string) => void;
  onToggleWatchLater: (videoId: string) => void;
}

export const DiceTubeVideoCard = memo(function DiceTubeVideoCard({
  video,
  copy,
  lang,
  channelAvatar,
  isSaved,
  compactShort = false,
  showCategoryTag = false,
  onSelect,
  onToggleWatchLater,
}: DiceTubeVideoCardProps) {
  const relDate = useMemo(
    () => formatRelativeDate(video.publishedAt, lang, video.publishedTimeText),
    [video.publishedAt, lang, video.publishedTimeText]
  );
  const viewStr = useMemo(
    () => formatCompactViews(video.viewCount, lang),
    [video.viewCount, lang]
  );
  const isLive = Boolean(video.isLiveNow || video.type === 'live');
  const thumbSrc = compactShort
    ? `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`
    : `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`;

  const categoryLabel =
    showCategoryTag && video.category && video.category !== 'all'
      ? copy.categories[video.category]
      : null;
  const categoryStyle = video.category ? DICETUBE_CATEGORY_STYLES[video.category] : undefined;

  return (
    <article className="group flex flex-col rounded-2xl p-2 bg-white/68 dark:bg-[#15131E]/72 border border-white/80 dark:border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),0_10px_24px_-18px_rgba(73,48,168,0.22)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_28px_-18px_rgba(0,0,0,0.58)] hover:bg-white/92 dark:hover:bg-[#1F1B30]/90 hover:-translate-y-1 transition-[transform,background-color,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [contain:layout_style]">
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(video.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(video.id);
          }
        }}
        className={`relative w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#ECD9CF]/75 via-[#F3DFDA]/60 to-[#E1EBE5]/70 dark:from-[#1B2C25] dark:via-[#161322] dark:to-[#101B17] cursor-pointer ${
          compactShort ? 'aspect-[9/16]' : 'aspect-video'
        }`}
      >
        <img
          src={thumbSrc}
          alt={video.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const el = e.currentTarget;
            const fb = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
            if (!el.dataset.fb) {
              el.dataset.fb = '1';
              if (el.src !== fb) {
                el.src = fb;
                return;
              }
            }
            el.style.opacity = '0';
          }}
          className="w-full h-full object-cover group-hover:scale-[1.045] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        />

        {/* Subtle play affordance revealed smoothly on hover */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/22 transition-colors duration-300 flex items-center justify-center"
        >
          <span className="w-11 h-11 rounded-full bg-white/92 dark:bg-[#15131E]/92 text-[#6D4AFF] dark:text-[#B9A7FF] shadow-lg flex items-center justify-center opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
            <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
          </span>
        </div>

        {/* Measured scrim for crisp overlay legibility on Shorts */}
        {compactShort && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/82 via-black/30 to-transparent"
          />
        )}

        {/* Duration / Live overlay */}
        {isLive ? (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#6D4AFF] text-white text-[10px] font-bold font-mono tracking-wide shadow">
            <Radio className="w-3 h-3" />
            <span>{video.isLiveNow ? 'LIVE' : video.durationText || 'LIVE'}</span>
          </span>
        ) : !compactShort && video.durationText ? (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-black/82 text-white text-[11px] font-semibold font-mono tabular-nums">
            {video.durationText}
          </span>
        ) : null}

        {/* Watch Later quick button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWatchLater(video.id);
          }}
          title={isSaved ? copy.saved : copy.save}
          aria-label={isSaved ? copy.saved : copy.save}
          className={`absolute top-2 right-2 w-8 h-8 rounded-full inline-flex items-center justify-center border border-white/30 transition-[opacity,transform,background-color] duration-200 cursor-pointer ${
            isSaved
              ? 'bg-[#6D4AFF] text-white opacity-100 scale-100'
              : 'bg-black/65 text-white opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 focus:opacity-100 focus:scale-100'
          }`}
        >
          {isSaved ? <Check className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
        </button>

        {compactShort && (
          <div className="absolute inset-x-2.5 bottom-2.5 text-white space-y-0.5">
            <h3 className="text-xs font-semibold leading-snug line-clamp-2 drop-shadow">
              {video.title}
            </h3>
            <p className="text-[11px] font-mono tabular-nums text-white/85">
              {viewStr} {copy.views}
            </p>
          </div>
        )}
      </div>

      {!compactShort && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelect(video.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(video.id);
            }
          }}
          className="pt-3 px-1 pb-1 flex items-start gap-3 flex-1 cursor-pointer"
        >
          {channelAvatar && (
            <img
              src={channelAvatar}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="w-9 h-9 rounded-full object-cover shrink-0 bg-[#F1ECFF] dark:bg-white/10 ring-1 ring-white/60 dark:ring-white/15"
            />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-[13.5px] sm:text-sm font-semibold leading-snug text-[#22212A] dark:text-[#F4F3F8] line-clamp-2 group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF] transition-colors">
              {video.title}
            </h3>
            <p className="text-xs text-[#5C586C] dark:text-[#D5C9FF]/75 truncate flex items-center gap-1.5">
              <span className="truncate">{video.channelHandle}</span>
              {categoryLabel && (
                <>
                  <span aria-hidden="true" className="opacity-45">
                    ·
                  </span>
                  <span
                    className={`font-semibold truncate shrink-0 ${
                      categoryStyle?.textClass ?? 'text-[#6D4AFF] dark:text-[#B9A7FF]'
                    }`}
                  >
                    {categoryLabel}
                  </span>
                </>
              )}
            </p>
            <p className="text-[11.5px] font-mono tabular-nums text-[#6F6156] dark:text-[#D5C9FF]/65 truncate">
              {viewStr} {copy.views}
              {relDate ? ` · ${relDate}` : ''}
            </p>
          </div>
        </div>
      )}
    </article>
  );
});
