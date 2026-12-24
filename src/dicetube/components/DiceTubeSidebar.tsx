import {
  ArrowLeft,
  Clock,
  Download,
  FileText,
  Film,
  Flame,
  History,
  Home,
  Radio,
  ThumbsUp,
  Trash2,
  X,
  Youtube,
} from 'lucide-react';
import { DICETUBE_YOUTUBE_URL } from '../constants';
import type { DiceTubeCopy } from '../i18n';
import type { DiceTubeChannelStats, DiceTubeRouteKey } from '../types';

interface DiceTubeSidebarProps {
  copy: DiceTubeCopy;
  activeRoute: DiceTubeRouteKey;
  collapsed: boolean;
  mobileOpen: boolean;
  stats: DiceTubeChannelStats;
  historyCount: number;
  watchLaterCount: number;
  likedCount: number;
  showInstallButton: boolean;
  onCloseMobile: () => void;
  onNavigateRoute: (route: DiceTubeRouteKey) => void;
  onClearHistory: () => void;
  onInstallClick: () => void;
  onBackMainSite: () => void;
}

export function DiceTubeSidebar({
  copy,
  activeRoute,
  collapsed,
  mobileOpen,
  stats,
  historyCount,
  watchLaterCount,
  likedCount,
  showInstallButton,
  onCloseMobile,
  onNavigateRoute,
  onClearHistory,
  onInstallClick,
  onBackMainSite,
}: DiceTubeSidebarProps) {
  const mainItems: { key: DiceTubeRouteKey; label: string; icon: typeof Home; count?: number }[] = [
    { key: 'home', label: copy.home, icon: Home, count: stats.total },
    { key: 'videos', label: copy.videos, icon: Film, count: stats.videos },
    { key: 'shorts', label: copy.shorts, icon: Flame, count: stats.shorts },
    { key: 'live', label: copy.live, icon: Radio, count: stats.lives },
  ];

  const libraryItems: {
    key: DiceTubeRouteKey;
    label: string;
    icon: typeof History;
    count: number;
  }[] = [
    { key: 'history', label: copy.history, icon: History, count: historyCount },
    { key: 'watch-later', label: copy.watchLater, icon: Clock, count: watchLaterCount },
    { key: 'liked', label: copy.liked, icon: ThumbsUp, count: likedCount },
  ];

  const renderNav = (isCompact: boolean) => (
    <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
      <nav aria-label="Main feeds" className="space-y-1">
        {mainItems.map(({ key, label, icon: Icon, count }) => {
          const active = activeRoute === key;
          return (
            <button
              key={key}
              type="button"
              title={label}
              onClick={() => {
                onNavigateRoute(key);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                isCompact ? 'justify-center px-0' : 'justify-between'
              } ${
                active
                  ? 'bg-[#A52B35] text-white shadow-sm'
                  : 'text-[#2B221D] dark:text-[#EFE6D7] hover:bg-[#F5EAE4]/70 dark:hover:bg-white/10'
              }`}
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Icon className="w-4.5 h-4.5 shrink-0" />
                {!isCompact && <span className="truncate">{label}</span>}
              </span>
              {!isCompact && typeof count === 'number' && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-[#EFE6D7]' : 'text-[#A52B35]/80 dark:text-[#DEC084]/70'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#DFB8B2]/50 dark:border-white/10 pt-4 space-y-1">
        {!isCompact && (
          <div className="flex items-center justify-between px-3 pb-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A52B35]/80 dark:text-[#DEC084]/70">
              {copy.library}
            </p>
            {historyCount > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                title={copy.clearHistory}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>{copy.clearHistory}</span>
              </button>
            )}
          </div>
        )}
        {libraryItems.map(({ key, label, icon: Icon, count }) => {
          const active = activeRoute === key;
          return (
            <button
              key={key}
              type="button"
              title={label}
              onClick={() => {
                onNavigateRoute(key);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                isCompact ? 'justify-center px-0' : 'justify-between'
              } ${
                active
                  ? 'bg-[#A52B35] text-white shadow-sm'
                  : 'text-[#2B221D] dark:text-[#EFE6D7] hover:bg-[#F5EAE4]/70 dark:hover:bg-white/10'
              }`}
            >
              <span className="inline-flex items-center gap-3 min-w-0">
                <Icon className="w-4.5 h-4.5 shrink-0" />
                {!isCompact && <span className="truncate">{label}</span>}
              </span>
              {!isCompact && count > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-[#EFE6D7]' : 'text-[#A52B35]/80 dark:text-[#DEC084]/70'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="border-t border-[#DFB8B2]/50 dark:border-white/10 pt-4 space-y-2">
        <button
          type="button"
          title={copy.terms}
          onClick={() => {
            onNavigateRoute('terms');
            onCloseMobile();
          }}
          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
            isCompact ? 'justify-center px-0' : ''
          } ${
            activeRoute === 'terms'
              ? 'bg-[#A52B35] text-white'
              : 'text-[#1F4234]/80 dark:text-[#DFD2BE]/80 hover:bg-[#F5EAE4]/70 dark:hover:bg-white/10'
          }`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          {!isCompact && <span className="truncate">{copy.terms}</span>}
        </button>

        <button
          type="button"
          title={copy.backToMainSite}
          onClick={onBackMainSite}
          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-[#1F4234]/80 dark:text-[#DFD2BE]/80 hover:bg-[#F5EAE4]/70 dark:hover:bg-white/10 transition-colors cursor-pointer ${
            isCompact ? 'justify-center px-0' : ''
          }`}
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          {!isCompact && <span className="truncate">{copy.backToMainSite}</span>}
        </button>

        <a
          href={DICETUBE_YOUTUBE_URL}
          target="_blank"
          rel="noreferrer"
          title={copy.subscribe}
          className={`w-full flex items-center justify-center gap-2 rounded-full bg-[#FF0033] hover:bg-[#e0002d] text-white text-xs font-bold py-2.5 shadow-sm transition-colors ${
            isCompact ? 'px-0' : 'px-3'
          }`}
        >
          <Youtube className="w-4 h-4 shrink-0" />
          {!isCompact && <span className="truncate">{copy.subscribe}</span>}
        </a>

        {showInstallButton && (
          <button
            type="button"
            title={copy.installApp}
            onClick={() => {
              onInstallClick();
              onCloseMobile();
            }}
            className={`w-full flex items-center justify-center gap-2 rounded-full bg-[#A52B35]/12 hover:bg-[#A52B35] hover:text-white dark:bg-white/10 dark:hover:bg-[#A52B35] border border-[#DFC9BE]/60 dark:border-white/15 text-[#1F4234] dark:text-[#EFE6D7] text-xs font-bold py-2.5 transition-colors cursor-pointer ${
              isCompact ? 'px-0' : 'px-3'
            }`}
          >
            <Download className="w-4 h-4 shrink-0" />
            {!isCompact && <span className="truncate">{copy.installApp}</span>}
          </button>
        )}

        {!isCompact && (
          <p className="px-2 pt-2 text-[10px] leading-relaxed text-[#A52B35]/60 dark:text-[#DEC084]/50">
            {copy.localNote}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-16 h-[calc(100vh-4rem)] bg-white/55 dark:bg-[#141022]/60 backdrop-blur-xl border-r border-white/65 dark:border-white/12 shadow-[inset_-1px_0_0_rgba(255,255,255,0.45)] transition-[width] duration-200 ${
          collapsed ? 'w-[72px]' : 'w-60'
        }`}
      >
        {renderNav(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#0e0b16]/55 backdrop-blur-xs"
          onClick={onCloseMobile}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full bg-[#FBF7F0]/94 dark:bg-[#13201B]/94 backdrop-blur-xl border-r border-[#E3D7C7] dark:border-[#D4B77A]/18 flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#DFB8B2]/50 dark:border-white/10">
              <span className="text-sm font-extrabold tracking-wide text-[#1F4234] dark:text-[#EFE6D7]">
                DICETUBE
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close menu"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#2B221D] dark:text-[#EFE6D7] hover:bg-[#ECD9CF]/60 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNav(false)}
          </aside>
        </div>
      )}
    </>
  );
}
