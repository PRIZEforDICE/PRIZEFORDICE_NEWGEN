import { Check, Clock, Radio } from 'lucide-react';
import { memo, useMemo } from 'react';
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

  return (
    <article className="group flex flex-col rounded-2xl p-2 bg-white/62 dark:bg-[#18122a]/68 border border-white/75 dark:border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_8px_22px_-16px_rgba(76,29,149,0.2)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_10px_26px_-16px_rgba(0,0,0,0.5)] hover:bg-white/82 dark:hover:bg-[#201836]/82 hover:-translate-y-0.5 transition-[transform,background-color] duration-150 [contain:layout_style]">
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
        className={`relative w-full overflow-hidden rounded-xl bg-gradient-to-br from-purple-200/75 via-fuchsia-100/60 to-indigo-100/70 dark:from-[#211838] dark:via-[#1b142d] dark:to-[#161224] cursor-pointer ${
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
          className="w-full h-full object-cover group-hover:scale-[1.025] transition-transform duration-200"
        />

        {/* Measured scrim for crisp overlay legibility on Shorts */}
        {compactShort && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/78 via-black/28 to-transparent"
          />
        )}

        {/* Duration / Live overlay */}
        {isLive ? (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FF0033] text-white text-[10px] font-bold font-mono tracking-wide shadow">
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
          className={`absolute top-2 right-2 w-8 h-8 rounded-full inline-flex items-center justify-center border border-white/30 transition-opacity duration-150 cursor-pointer ${
            isSaved
              ? 'bg-purple-600 text-white opacity-100'
              : 'bg-black/65 text-white opacity-0 group-hover:opacity-100 focus:opacity-100'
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
              className="w-9 h-9 rounded-full object-cover shrink-0 bg-purple-100 dark:bg-white/10 ring-1 ring-white/60 dark:ring-white/15"
            />
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-[13.5px] sm:text-sm font-semibold leading-snug text-[#1a1230] dark:text-white line-clamp-2 group-hover:text-purple-700 dark:group-hover:text-purple-300 transition-colors">
              {video.title}
            </h3>
            <p className="text-xs text-[#544675] dark:text-purple-200/75 truncate">
              {video.channelHandle}
            </p>
            <p className="text-[11.5px] font-mono tabular-nums text-[#635584] dark:text-purple-200/65 truncate">
              {viewStr} {copy.views}
              {relDate ? ` · ${relDate}` : ''}
            </p>
          </div>
        </div>
      )}
    </article>
  );
});
