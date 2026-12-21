import { BadgeCheck, Download, Film, Flame, Home, Radio, Youtube } from 'lucide-react';
import { DICETUBE_YOUTUBE_URL } from '../constants';
import type { DiceTubeCopy } from '../i18n';
import type { DiceTubeChannelInfo, DiceTubeChannelStats, DiceTubeRouteKey } from '../types';

interface DiceTubeChannelHeaderProps {
  copy: DiceTubeCopy;
  channel: DiceTubeChannelInfo;
  stats: DiceTubeChannelStats;
  activeRoute: DiceTubeRouteKey;
  showInstallButton: boolean;
  onSelectRoute: (route: DiceTubeRouteKey) => void;
  onInstallClick: () => void;
}

export function DiceTubeChannelHeader({
  copy,
  channel,
  stats,
  activeRoute,
  showInstallButton,
  onSelectRoute,
  onInstallClick,
}: DiceTubeChannelHeaderProps) {
  const tabs: {
    key: DiceTubeRouteKey;
    label: string;
    icon: typeof Home;
    count: number;
  }[] = [
    { key: 'home', label: copy.home, icon: Home, count: stats.total },
    { key: 'videos', label: copy.videos, icon: Film, count: stats.videos },
    { key: 'shorts', label: copy.shorts, icon: Flame, count: stats.shorts },
    { key: 'live', label: copy.live, icon: Radio, count: stats.lives },
  ];

  const archiveLabel = stats.oldestYear ? `${stats.oldestYear} – ปัจจุบัน` : 'ตั้งแต่อดีตจนถึงปัจจุบัน';

  return (
    <section className="relative overflow-hidden rounded-[28px] bg-white/60 dark:bg-[#151024]/64 backdrop-blur-xl border border-white/75 dark:border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_16px_44px_-24px_rgba(76,29,149,0.25)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_48px_-22px_rgba(0,0,0,0.6)]">
      {/* YouTube-style Channel Banner */}
      <div className="relative h-28 sm:h-40 lg:h-44 w-full overflow-hidden bg-gradient-to-br from-[#2d1659] via-[#5b21b6] to-[#be123c]">
        {channel.banner ? (
          <img
            src={channel.banner}
            alt="DICE Channel Banner"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-full h-full object-cover opacity-90"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full"
            style={{
              background:
                'radial-gradient(circle at 20% 35%, rgba(255,255,255,0.22) 0%, transparent 48%), radial-gradient(circle at 82% 28%, rgba(255,0,51,0.38) 0%, transparent 52%), linear-gradient(125deg, #1d1138 0%, #4c1d95 52%, #7c3aed 100%)',
            }}
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
        />
      </div>

      {/* Channel Identity Row (YouTube style) */}
      <div className="relative z-10 px-4 sm:px-6 pt-4 pb-2 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="-mt-12 sm:-mt-14 w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[3px] bg-white/85 dark:bg-[#1a1330]/90 backdrop-blur-xl shadow-[0_12px_32px_-10px_rgba(30,15,60,0.45)] shrink-0">
            <img
              src={channel.avatar}
              alt="DICE Official"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover bg-white dark:bg-[#1d1730]"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1a1230] dark:text-white truncate">
                {channel.title || 'DICE'}
              </h1>
              <BadgeCheck className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0" />
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4b3c6e] dark:text-purple-200/80">
              <span className="font-medium truncate">{channel.handle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {stats.total.toLocaleString()} {copy.totalLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{archiveLabel}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {showInstallButton && (
            <button
              type="button"
              onClick={onInstallClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/65 dark:bg-white/[0.08] hover:bg-white/95 dark:hover:bg-white/[0.16] backdrop-blur-xl border border-white/80 dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] text-xs font-semibold text-[#1e1535] dark:text-purple-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{copy.installApp}</span>
            </button>
          )}
          <a
            href={DICETUBE_YOUTUBE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#FF0033] hover:bg-[#dc002b] text-white text-xs font-semibold shadow-[0_10px_24px_-8px_rgba(255,0,51,0.55)] transition-colors whitespace-nowrap"
          >
            <Youtube className="w-4 h-4" />
            <span>{copy.subscribe}</span>
          </a>
        </div>
      </div>

      {/* YouTube Channel Tabs (Home / Videos / Shorts / Live) */}
      <nav
        aria-label="Channel sections"
        className="mt-2 px-4 sm:px-6 border-t border-white/55 dark:border-white/10 flex items-center gap-1 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map(({ key, label, icon: Icon, count }) => {
          const active = activeRoute === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectRoute(key)}
              className={`relative inline-flex items-center gap-2 px-3 sm:px-4 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'text-[#1a1230] dark:text-white'
                  : 'text-[#5a4a7d] dark:text-purple-200/70 hover:text-[#1a1230] dark:hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#FF0033]' : ''}`} />
              <span>{label}</span>
              <span className="font-mono tabular-nums text-[11px] opacity-70">
                {count}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-full bg-[#1a1230] dark:bg-white"
                />
              )}
            </button>
          );
        })}
      </nav>
    </section>
  );
}
