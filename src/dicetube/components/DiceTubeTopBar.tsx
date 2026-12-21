import {
  ArrowLeft,
  Check,
  Globe,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { resolveAppAssetUrl, resolveTrimmedLogoUrl } from '../../utils/assetUrl';
import {
  DICETUBE_LOGO_DARK,
  DICETUBE_LOGO_LIGHT,
  matchesVideoSearch,
  QUICK_SEARCH_PRESETS,
} from '../constants';
import { DICETUBE_LANG_OPTIONS, type DiceTubeCopy } from '../i18n';
import type { DiceTubeLang, DiceTubeVideo } from '../types';

interface DiceTubeTopBarProps {
  copy: DiceTubeCopy;
  lang: DiceTubeLang;
  isDark: boolean;
  isSyncing: boolean;
  searchQuery: string;
  videos: DiceTubeVideo[];
  onToggleSidebar: () => void;
  onGoHome: () => void;
  onSearchChange: (q: string) => void;
  onSubmitSearch: (q: string) => void;
  onSelectVideo: (videoId: string) => void;
  onRefresh: () => void;
  onLangChange: (lang: DiceTubeLang) => void;
  onToggleTheme: () => void;
}

export function DiceTubeTopBar({
  copy,
  lang,
  isDark,
  isSyncing,
  searchQuery,
  videos,
  onToggleSidebar,
  onGoHome,
  onSearchChange,
  onSubmitSearch,
  onSelectVideo,
  onRefresh,
  onLangChange,
  onToggleTheme,
}: DiceTubeTopBarProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const langBoxRef = useRef<HTMLDivElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (langBoxRef.current && !langBoxRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchFocused(false);
        setMobileSearchOpen(false);
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      window.setTimeout(() => mobileInputRef.current?.focus(), 40);
    }
  }, [mobileSearchOpen]);

  const liveSuggestions = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return videos.filter((v) => matchesVideoSearch(v, q)).slice(0, 6);
  }, [videos, searchQuery]);

  const currentLangShort =
    DICETUBE_LANG_OPTIONS.find((l) => l.code === lang)?.short || 'TH';

  const handlePresetClick = (presetQuery: string) => {
    onSearchChange(presetQuery);
    onSubmitSearch(presetQuery);
    setSearchFocused(false);
    setMobileSearchOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-16 w-full px-3 sm:px-5 pt-[env(safe-area-inset-top)] flex items-center justify-between gap-2 sm:gap-4 bg-white/68 dark:bg-[#141022]/72 backdrop-blur-xl border-b border-white/70 dark:border-white/12 shadow-[inset_0_-1px_0_rgba(255,255,255,0.45),0_8px_24px_-16px_rgba(76,29,149,0.2)] dark:shadow-[0_10px_26px_-14px_rgba(0,0,0,0.5)]">
        {/* Left: Sidebar toggle + DICETUBE brand logo */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle Menu"
            className="w-10 h-10 rounded-full inline-flex items-center justify-center text-[#2c1f4a] dark:text-purple-100 hover:bg-purple-100/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="DICETUBE Home"
            className="inline-flex items-center gap-2 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
          >
            <img
              src={resolveTrimmedLogoUrl(isDark ? DICETUBE_LOGO_DARK : DICETUBE_LOGO_LIGHT, 480)}
              alt="DICETUBE"
              onError={(e) => {
                const el = e.currentTarget;
                const direct = resolveAppAssetUrl(
                  isDark ? DICETUBE_LOGO_DARK : DICETUBE_LOGO_LIGHT
                );
                if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                  el.dataset.fb = '1';
                  el.src = direct;
                }
              }}
              className="h-6 sm:h-7 w-auto max-w-[132px] object-contain"
            />
          </button>
        </div>

        {/* Center: Desktop Smart Search */}
        <div ref={searchBoxRef} className="hidden md:block relative flex-1 max-w-2xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitSearch(searchQuery);
              setSearchFocused(false);
            }}
            className="flex items-center rounded-full bg-white/62 dark:bg-white/[0.06] backdrop-blur-xl border border-white/80 dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] focus-within:border-purple-500 dark:focus-within:border-purple-400 focus-within:ring-2 focus-within:ring-purple-400/25 overflow-hidden transition-all"
          >
            <Search className="w-4 h-4 ml-4 text-purple-500/80 dark:text-purple-300/70 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className="flex-1 h-10 px-3 bg-transparent text-sm text-[#1e1535] dark:text-purple-50 placeholder:text-purple-400/90 dark:placeholder:text-purple-300/45 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onSubmitSearch('');
                }}
                aria-label="Clear search"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-purple-500 hover:bg-purple-100/70 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              aria-label="Search"
              className="h-10 px-4 bg-purple-600/10 hover:bg-purple-600/20 dark:bg-white/5 dark:hover:bg-white/10 border-l border-purple-200/60 dark:border-white/10 text-purple-700 dark:text-purple-200 inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>

          {searchFocused && (
            <div className="absolute top-[calc(100%+8px)] inset-x-0 rounded-2xl bg-white/82 dark:bg-[#161126]/86 backdrop-blur-2xl backdrop-saturate-[180%] border border-white/80 dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_24px_60px_-20px_rgba(76,29,149,0.3)] overflow-hidden z-50">
              {liveSuggestions.length > 0 && (
                <div className="p-2 border-b border-purple-100 dark:border-white/10">
                  {liveSuggestions.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        onSelectVideo(v.id);
                      }}
                      className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-purple-50 dark:hover:bg-white/10 text-left transition-colors cursor-pointer"
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.opacity = '0';
                        }}
                        className="w-16 h-9 rounded-lg object-cover shrink-0 bg-purple-100 dark:bg-white/10"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#1e1535] dark:text-purple-50 truncate">
                          {v.title}
                        </p>
                        <p className="text-[11px] text-purple-600/80 dark:text-purple-300/70 truncate">
                          {v.channelHandle}
                          {v.durationText ? ` · ${v.durationText}` : ''}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <div className="p-3 space-y-2">
                <p className="inline-flex items-center gap-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{copy.quickSearch}</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SEARCH_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handlePresetClick(preset.query)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium bg-purple-100/75 hover:bg-purple-600 hover:text-white dark:bg-white/8 dark:hover:bg-purple-600 text-purple-800 dark:text-purple-100 border border-purple-200/60 dark:border-white/10 transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Mobile search, Refresh, 8-lang switcher, Theme toggle (NO login button) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSearchOpen(true)}
            aria-label="Open search"
            className="md:hidden w-9 h-9 rounded-full inline-flex items-center justify-center text-[#2c1f4a] dark:text-purple-100 hover:bg-purple-100/70 dark:hover:bg-white/10 cursor-pointer"
          >
            <Search className="w-4.5 h-4.5" />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isSyncing}
            title={isSyncing ? copy.syncing : copy.refresh}
            aria-label={copy.refresh}
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#2c1f4a] dark:text-purple-100 hover:bg-purple-100/70 dark:hover:bg-white/10 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4.5 h-4.5 ${isSyncing ? 'animate-spin text-purple-600' : ''}`} />
          </button>

          <div ref={langBoxRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-label="Change language"
              className="h-9 px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-bold text-[#2c1f4a] dark:text-purple-100 hover:bg-purple-100/70 dark:hover:bg-white/10 border border-purple-200/50 dark:border-white/10 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-purple-600 dark:text-purple-300" />
              <span className="font-mono">{currentLangShort}</span>
            </button>
            {langMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+8px)] w-44 rounded-2xl bg-white/95 dark:bg-[#161124]/95 backdrop-blur-xl border border-purple-200/70 dark:border-white/12 shadow-xl p-1.5 z-50">
                {DICETUBE_LANG_OPTIONS.map((opt) => {
                  const active = opt.code === lang;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        onLangChange(opt.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-purple-600 text-white'
                          : 'text-[#2c1f4a] dark:text-purple-100 hover:bg-purple-50 dark:hover:bg-white/10'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {active && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Light/Dark Mode"
            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#2c1f4a] dark:text-purple-100 hover:bg-purple-100/70 dark:hover:bg-white/10 border border-purple-200/50 dark:border-white/10 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-purple-700" />}
          </button>
        </div>
      </header>

      {/* Mobile Full-screen Search Overlay */}
      {mobileSearchOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex flex-col bg-[#f4efff]/98 dark:bg-[#0e0b16]/98 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="h-16 px-3 flex items-center gap-2 border-b border-purple-200/60 dark:border-white/10">
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              aria-label="Close search"
              className="w-10 h-10 rounded-full inline-flex items-center justify-center text-[#2c1f4a] dark:text-purple-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmitSearch(searchQuery);
                setMobileSearchOpen(false);
              }}
              className="flex-1 flex items-center rounded-full bg-white/80 dark:bg-[#1a152a] border border-purple-200/70 dark:border-white/12 px-3"
            >
              <input
                ref={mobileInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={copy.searchPlaceholder}
                className="flex-1 h-10 bg-transparent text-sm text-[#1e1535] dark:text-purple-50 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="p-1 text-purple-500"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {liveSuggestions.length > 0 && (
              <div className="space-y-2">
                {liveSuggestions.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setMobileSearchOpen(false);
                      onSelectVideo(v.id);
                    }}
                    className="w-full flex items-center gap-3 p-2 rounded-2xl bg-white/60 dark:bg-[#141020]/70 border border-purple-200/50 dark:border-white/10 text-left"
                  >
                    <img
                      src={v.thumbnail}
                      alt=""
                      className="w-20 h-12 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#1e1535] dark:text-purple-50 line-clamp-2">
                        {v.title}
                      </p>
                      <p className="text-[11px] text-purple-600/80 dark:text-purple-300/70 mt-0.5">
                        {v.channelHandle}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            <div className="space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-700 dark:text-purple-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{copy.quickSearch}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SEARCH_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handlePresetClick(preset.query)}
                    className="px-3.5 py-2 rounded-full text-xs font-medium bg-white/75 dark:bg-white/10 border border-purple-200/60 dark:border-white/10 text-purple-900 dark:text-purple-100"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
