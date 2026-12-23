import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Globe, Home, Menu, Music2, Newspaper, Search, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  BLOG_BRAND_ASSETS,
  BLOG_LANGUAGES,
  BlogLang,
  BlogSiteSettings,
} from '../types';

export interface BlogNavLink {
  label: string;
  path: string;
}

export const BLOG_NAV_LINKS: BlogNavLink[] = [
  { label: 'THE LATEST', path: '/blog/the-latest' },
  { label: 'DISCOGRAPHY & LYRICS', path: '/blog/discography' },
  { label: 'THE CRITIC & INTERVIEW', path: '/blog/the-critic-and-interview' },
  { label: 'ALL THINGS DICE', path: '/blog/all-things-dice' },
];

function BrandLogo({ className = 'h-8 sm:h-9 w-[144px] sm:w-[162px] xl:w-[176px]' }: { className?: string }) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold tracking-tight text-[#111111] whitespace-nowrap">
        <span>PRIZE FOR DICE</span>
        <span className="text-[#7C3AED]">|</span>
        <span>BLOG</span>
      </span>
    );
  }

  return (
    <span data-no-translate className={`${className} relative inline-flex items-center justify-center overflow-hidden shrink-0`}>
      <img
        src={BLOG_BRAND_ASSETS.wordmarkBlogDark}
        alt="PRIZE FOR DICE | BLOG"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover object-center scale-[1.16] select-none pointer-events-none"
      />
    </span>
  );
}

export function BlogHeader({
  currentPath,
  lang,
  onChangeLang,
  onNavigate,
  onOpenSearch,
  settings,
}: {
  currentPath: string;
  lang: BlogLang;
  onChangeLang: (lang: BlogLang) => void;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
  settings: BlogSiteSettings;
}) {
  const [hidden, setHidden] = useState(false);
  const [isOverContent, setIsOverContent] = useState(false);
  const [isNavFolded, setIsNavFolded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const lastYRef = useRef(0);
  const langRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const checkWidth = () => {
      setIsNavFolded(window.innerWidth < 1180);
      if (window.innerWidth >= 1180) {
        setMobileMenuOpen(false);
      }
    };
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, []);

  useEffect(() => {
    let rafPending = false;
    const updateFromScroll = () => {
      rafPending = false;
      const currentY = window.scrollY;
      const delta = currentY - lastYRef.current;
      const nextOver = currentY > 24;
      setIsOverContent((prev) => (prev === nextOver ? prev : nextOver));
      if (currentY <= 56) {
        setHidden((prev) => (prev ? false : prev));
      } else if (delta > 5 && currentY > 92 && !mobileMenuOpen && !langOpen) {
        setHidden((prev) => (prev ? prev : true));
      } else if (delta < -5) {
        setHidden((prev) => (prev ? false : prev));
      }
      lastYRef.current = currentY;
    };

    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(updateFromScroll);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (e.clientY <= 28) {
        setHidden((prev) => (prev ? false : prev));
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [mobileMenuOpen, langOpen]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const currentLangMeta = BLOG_LANGUAGES.find((l) => l.code === lang) || BLOG_LANGUAGES[0];

  return (
    <header className="fixed top-2.5 sm:top-3 inset-x-0 z-50 w-full px-3 sm:px-5 lg:px-6 xl:px-7 pointer-events-none">
      <motion.div
        animate={hidden ? { opacity: 0, y: -96 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className={`pointer-events-auto w-full rounded-[14px] border px-3.5 sm:px-5 lg:px-6 h-14 sm:h-[60px] flex items-center justify-between gap-4 transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOverContent || mobileMenuOpen
            ? 'bg-white/82 backdrop-blur-lg border-black/[0.08] shadow-[0_8px_28px_rgba(17,17,17,0.06)]'
            : 'bg-white/88 backdrop-blur-md border-transparent shadow-none'
        }`}
      >
        {/* Left: Logo + Nav together */}
        <div className="flex items-center gap-3 xl:gap-6 min-w-0">
          <button
            type="button"
            onClick={() => {
              onNavigate('/blog');
              setMobileMenuOpen(false);
            }}
            className="flex items-center shrink-0 cursor-pointer"
            aria-label="PRIZE FOR DICE BLOG Home"
          >
            <BrandLogo />
          </button>

          {!isNavFolded && (
            <nav className="flex items-center gap-0.5 xl:gap-1 min-w-0" aria-label="Blog navigation">
              {BLOG_NAV_LINKS.map((item) => {
                const active =
                  currentPath === item.path || currentPath.startsWith(`${item.path}/`);
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => onNavigate(item.path)}
                    className={`group relative px-2.5 xl:px-3 py-1.5 rounded-[8px] text-[11.5px] xl:text-[12.5px] tracking-wide uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-black/[0.08] font-semibold text-[#111111]'
                        : 'font-medium text-[#18181B] hover:text-[#111111]'
                    }`}
                  >
                    {item.label}
                    {!active && (
                      <span className="absolute inset-x-2.5 bottom-1 h-[1.5px] bg-[#111111] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]" />
                    )}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {/* Right: Lang + Search + Hamburger */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div ref={langRef} className="relative" data-no-translate>
            <button
              type="button"
              onClick={() => setLangOpen((o) => !o)}
              className="h-9 px-2.5 rounded-[10px] flex items-center gap-1.5 text-[11.5px] font-semibold text-[#111111] hover:bg-black/[0.05] transition-all cursor-pointer"
              aria-label="เปลี่ยนภาษา"
            >
              <Globe className="w-4 h-4" strokeWidth={1.75} />
              <span>{currentLangMeta.label}</span>
            </button>

            <AnimatePresence>
              {langOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 5, scale: 0.96 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 mt-2 w-44 rounded-[14px] bg-white/95 backdrop-blur-xl border border-black/10 shadow-[0_16px_42px_rgba(17,17,17,0.12)] p-1.5 z-50"
                >
                  {BLOG_LANGUAGES.map((l) => {
                    const active = l.code === lang;
                    return (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => {
                          onChangeLang(l.code);
                          setLangOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-[9px] flex items-center justify-between text-xs font-medium transition-all cursor-pointer ${
                          active
                            ? 'bg-[#111111] text-white shadow-sm'
                            : 'text-[#27272A] hover:bg-neutral-100'
                        }`}
                      >
                        <span>{l.native}</span>
                        <span className="text-[10px] font-bold tracking-wider">{l.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            className="w-9 h-9 rounded-[8px] flex items-center justify-center text-[#111111] hover:bg-black/[0.05] transition-colors cursor-pointer"
            aria-label="ค้นหาบทความ"
          >
            <Search className="w-[17px] h-[17px]" strokeWidth={1.75} />
          </button>

          {isNavFolded && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="w-9 h-9 rounded-[8px] flex items-center justify-center text-[#111111] hover:bg-black/[0.05] transition-colors cursor-pointer"
              aria-label="เมนู"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </motion.div>

      {/* Dropdown nav panel when folded (<1180px) */}
      <AnimatePresence>
        {isNavFolded && mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto ml-auto mt-2 w-full sm:w-[340px] rounded-[14px] bg-white/92 backdrop-blur-xl border border-black/[0.08] shadow-[0_18px_46px_rgba(17,17,17,0.12)] p-2.5 flex flex-col gap-1"
            aria-label="Mobile blog navigation"
          >
            <button
              type="button"
              onClick={() => {
                onNavigate('/blog');
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left px-3.5 py-2.5 rounded-[10px] text-xs font-semibold tracking-wide uppercase cursor-pointer ${
                currentPath === '/blog'
                  ? 'bg-[#111111] text-white'
                  : 'text-[#18181B] hover:bg-neutral-100'
              }`}
            >
              HOME
            </button>
            {BLOG_NAV_LINKS.map((item) => {
              const active =
                currentPath === item.path || currentPath.startsWith(`${item.path}/`);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    onNavigate(item.path);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-[10px] text-xs font-semibold tracking-wide uppercase cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white'
                      : 'text-[#18181B] hover:bg-neutral-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="mt-2 pt-2 border-t border-neutral-200/80 flex items-center justify-end px-3.5 py-1.5 text-[11px] font-semibold text-neutral-600">
              <a
                href={settings.mainWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#111111] hover:text-[#7C3AED] transition-colors"
              >
                MAIN SITE <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

export function BlogFooter({
  settings,
  onNavigate,
  onOpenSearch: _onOpenSearch,
}: {
  settings: BlogSiteSettings;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
}) {
  return (
    <footer className="bg-transparent border-t border-neutral-200/80 pb-24 md:pb-0">
      <div className="w-full px-4 sm:px-5 lg:px-6 xl:px-7 py-10 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-neutral-500">
        {/* Left: Logo + Copyright */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="cursor-pointer shrink-0"
            aria-label="PRIZE FOR DICE BLOG"
          >
            <BrandLogo className="h-6 w-[112px]" />
          </button>
          <span>·</span>
          <span>{settings.footerCopyright}</span>
        </div>

        {/* Right: 4 uppercase nav buttons + Back to Main Website (NO Admin button) */}
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 sm:gap-5">
          {BLOG_NAV_LINKS.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => onNavigate(item.path)}
              className="uppercase tracking-wide font-medium text-neutral-600 hover:text-[#111111] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <a
            href={settings.mainWebsiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-neutral-300 bg-white text-[#111111] font-semibold uppercase tracking-wide hover:bg-[#111111] hover:text-white transition-colors"
          >
            BACK TO MAIN WEBSITE
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}

export function BlogMobileTabBar({
  currentPath,
  onNavigate,
  onOpenSearch,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
}) {
  const clean = currentPath.replace(/\/+$/, '');
  const tabs: Array<{
    key: string;
    label: string;
    active: boolean;
    icon: typeof Home;
    onClick: () => void;
  }> = [
    {
      key: 'home',
      label: 'หน้าแรก',
      active: clean === '/blog',
      icon: Home,
      onClick: () => onNavigate('/blog'),
    },
    {
      key: 'latest',
      label: 'ข่าว',
      active: clean.startsWith('/blog/the-latest'),
      icon: Newspaper,
      onClick: () => onNavigate('/blog/the-latest'),
    },
    {
      key: 'lyrics',
      label: 'เพลง',
      active: clean.startsWith('/blog/discography') || clean.startsWith('/blog/lyrics-'),
      icon: Music2,
      onClick: () => onNavigate('/blog/discography'),
    },
    {
      key: 'allthings',
      label: 'รวมเรื่อง',
      active:
        clean.startsWith('/blog/all-things-dice') ||
        clean.startsWith('/blog/the-critic-and-interview'),
      icon: Sparkles,
      onClick: () => onNavigate('/blog/all-things-dice'),
    },
    {
      key: 'search',
      label: 'ค้นหา',
      active: false,
      icon: Search,
      onClick: onOpenSearch,
    },
  ];

  return (
    <nav
      aria-label="Mobile app navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-1 pointer-events-none"
    >
      <div className="pointer-events-auto mx-auto max-w-[440px] rounded-[22px] bg-white/90 backdrop-blur-lg border border-black/[0.08] shadow-[0_12px_34px_rgba(17,17,17,0.12)] px-1.5 py-1.5 grid grid-cols-5 gap-0.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={tab.onClick}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-[16px] transition-colors active:scale-95 cursor-pointer ${
                tab.active
                  ? 'text-[#7C3AED]'
                  : 'text-neutral-500 hover:text-[#111111]'
              }`}
              aria-current={tab.active ? 'page' : undefined}
            >
              {tab.active && (
                <motion.span
                  layoutId="bt-mobile-tab-active"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-[16px] bg-purple-50/95"
                  aria-hidden="true"
                />
              )}
              <Icon className="relative z-10 w-[19px] h-[19px]" strokeWidth={tab.active ? 2.3 : 1.85} />
              <span
                className={`relative z-10 text-[10px] leading-tight tracking-tight ${
                  tab.active ? 'font-bold' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
