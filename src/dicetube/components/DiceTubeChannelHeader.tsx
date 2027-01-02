import { BadgeCheck, Download, Film, Flame, Home, Radio, Youtube } from 'lucide-react';
import { motion } from 'motion/react';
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
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-[28px] bg-white/70 dark:bg-[#15131E]/74 backdrop-blur-xl border border-white/80 dark:border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_46px_-24px_rgba(73,48,168,0.22)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_22px_50px_-24px_rgba(0,0,0,0.62)]"
    >
      {/* Editorial Channel Banner */}
      <div className="relative h-28 sm:h-40 lg:h-44 w-full overflow-hidden bg-gradient-to-br from-[#0F1F18] via-[#4930A8] to-[#7D222B]">
        {channel.banner ? (
          <motion.img
            initial={{ scale: 1.04, opacity: 0 }}
            animate={{ scale: 1, opacity: 0.92 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            src={channel.banner}
            alt="DICE Channel Banner"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full bg-[radial-gradient(circle_at_18%_34%,rgba(185,167,255,0.24)_0%,transparent_46%),radial-gradient(circle_at_84%_26%,rgba(109,74,255,0.44)_0%,transparent_52%),linear-gradient(125deg,#0F0E15_0%,#4930A8_54%,#7D222B_100%)]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/58 via-black/14 to-transparent"
        />
      </div>

      {/* Channel Identity Row */}
      <div className="relative z-10 px-4 sm:px-6 pt-4 pb-2.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="-mt-12 sm:-mt-14 w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[3px] bg-white/90 dark:bg-[#15131E]/95 backdrop-blur-xl shadow-[0_12px_32px_-10px_rgba(20,28,24,0.42)] shrink-0">
            <img
              src={channel.avatar}
              alt="DICE Official"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover bg-white dark:bg-[#1C2D26]"
            />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] truncate">
                {channel.title || 'DICE'}
              </h1>
              <BadgeCheck className="w-5 h-5 text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0" />
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5C586C] dark:text-[#D5C9FF]/80">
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
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/75 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.15] backdrop-blur-xl border border-[#CEC9DE]/80 dark:border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] text-xs font-semibold text-[#22212A] dark:text-[#F4F3F8] transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>{copy.installApp}</span>
            </button>
          )}
          <a
            href={DICETUBE_YOUTUBE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#6D4AFF] hover:bg-[#8C232C] text-white text-xs font-semibold shadow-[0_10px_24px_-8px_rgba(109,74,255,0.52)] transition-[background-color,transform] duration-150 active:scale-[0.98] whitespace-nowrap"
          >
            <Youtube className="w-4 h-4" />
            <span>{copy.subscribe}</span>
          </a>
        </div>
      </div>

      {/* Animated Channel Tabs (Home / Videos / Shorts / Live) */}
      <nav
        aria-label="Channel sections"
        className="mt-1 px-4 sm:px-6 border-t border-[#E6DAC9]/80 dark:border-white/10 flex items-center gap-1 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map(({ key, label, icon: Icon, count }) => {
          const active = activeRoute === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectRoute(key)}
              className={`relative inline-flex items-center gap-2 px-3 sm:px-4 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
                active
                  ? 'text-[#22212A] dark:text-[#F4F3F8]'
                  : 'text-[#6F6156] dark:text-[#D5C9FF]/68 hover:text-[#22212A] dark:hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 transition-colors duration-200 ${
                  active ? 'text-[#6D4AFF] dark:text-[#B9A7FF]' : ''
                }`}
              />
              <span>{label}</span>
              <span className="font-mono tabular-nums text-[11px] opacity-70">
                {count.toLocaleString()}
              </span>
              {active && (
                <motion.span
                  layoutId="dicetube-channel-tab-underline"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-full bg-[#6D4AFF] dark:bg-[#B9A7FF]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </motion.section>
  );
}
