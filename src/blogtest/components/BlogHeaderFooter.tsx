import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, Globe, Home, Menu, Music2, Newspaper, Search, Sparkles, X } from 'lucide-react';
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
  { label: 'The Latest', path: '/blog/the-latest' },
  { label: 'Discography', path: '/blog/discography' },
  { label: 'Critic & Interview', path: '/blog/the-critic-and-interview' },
  { label: 'All Things DICE', path: '/blog/all-things-dice' },
];

function BrandLogo({
  tone = 'dark',
  className = 'h-7 sm:h-8 w-[132px] sm:w-[148px]',
}: {
  tone?: 'dark' | 'light';
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <span
        className={`bt-font-serif inline-flex items-center gap-2 text-lg font-bold tracking-tight whitespace-nowrap ${
          tone === 'light' ? 'text-[#F5EFE5]' : 'text-[#1F1A17]'
        }`}
      >
        <span>PRIZE FOR DICE</span>
        <span className={tone === 'light' ? 'text-[#C9A96E]' : 'text-[#A52B35]'}>·</span>
        <span className="italic">Journal</span>
      </span>
    );
  }

  return (
    <span
      data-no-translate
      className={`${className} relative inline-flex items-center justify-center overflow-hidden shrink-0`}
    >
      <img
        src={tone === 'light' ? BLOG_BRAND_ASSETS.wordmarkBlogWhite : BLOG_BRAND_ASSETS.wordmarkBlogDark}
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
  onBackToMainSite,
  onOpenSearch,
}: {
  currentPath: string;
  lang: BlogLang;
  onChangeLang: (lang: BlogLang) => void;
  onNavigate: (path: string) => void;
  onBackToMainSite: () => void;
  onOpenSearch: () => void;
  settings: BlogSiteSettings;
}) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isNavFolded, setIsNavFolded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const lastYRef = useRef(0);
  const langRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const checkWidth = () => {
      setIsNavFolded(window.innerWidth < 1140);
      if (window.innerWidth >= 1140) {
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
      const nextScrolled = currentY > 24;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      if (currentY <= 72) {
        setHidden((prev) => (prev ? false : prev));
      } else if (delta > 6 && currentY > 140 && !mobileMenuOpen && !langOpen) {
        setHidden((prev) => (prev ? prev : true));
      } else if (delta < -6) {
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
    <header className="fixed top-0 inset-x-0 z-50 w-full pointer-events-none">
      <motion.div
        animate={hidden ? { opacity: 0, y: -76 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
        className={`pointer-events-auto w-full border-b transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          scrolled || mobileMenuOpen
            ? 'bg-[#F7F3EC]/96 backdrop-blur-md border-[#D8CFC0] shadow-[0_8px_28px_-20px_rgba(31,26,23,0.35)]'
            : 'bg-[#F7F3EC]/92 backdrop-blur-sm border-[#D8CFC0]/75'
        }`}
      >
        {/* Subtle winter-edition hairline along top edge */}
        <span
          aria-hidden="true"
          className="block h-[2.5px] w-full bg-gradient-to-r from-[#1B3B2E] via-[#A52B35] via-50% to-[#B0935A]"
        />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-[56px] sm:h-[62px] flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Back to Mainpage + Brand Wordmark */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0 min-w-0">
            <button
              type="button"
              onClick={onBackToMainSite}
              className="group inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold tracking-[0.08em] uppercase text-[#5C5147] hover:text-[#A52B35] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1.5"
              aria-label="Back to main page"
            >
              <ArrowLeft
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                strokeWidth={2}
              />
              <span className="hidden sm:inline">Mainpage</span>
              <span className="sm:hidden">Home</span>
            </button>

            <span aria-hidden="true" className="h-4 w-px bg-[#D2C7B6] shrink-0" />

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
          </div>

          {/* Zone 2: Clean editorial typography links */}
          {!isNavFolded && (
            <nav className="flex items-center gap-6 xl:gap-8 min-w-0" aria-label="Blog navigation">
              {BLOG_NAV_LINKS.map((item) => {
                const active =
                  currentPath === item.path || currentPath.startsWith(`${item.path}/`);
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => onNavigate(item.path)}
                    className={`group relative py-1 bt-font-en text-[12px] tracking-[0.08em] uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#A52B35] font-semibold'
                        : 'text-[#3C332C] hover:text-[#1F1A17] font-medium'
                    }`}
                  >
                    {item.label}
                    <span
                      className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] origin-left ${
                        active
                          ? 'bg-[#A52B35] scale-x-100'
                          : 'bg-[#1F1A17] scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Language & Search actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div ref={langRef} className="relative" data-no-translate>
              <button
                type="button"
                onClick={() => setLangOpen((o) => !o)}
                className="h-9 px-2.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.08em] text-[#3C332C] hover:text-[#A52B35] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="เปลี่ยนภาษา"
              >
                <Globe className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>{currentLangMeta.label}</span>
              </button>

              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 mt-1.5 w-44 rounded-[3px] bg-[#FCF9F4] border border-[#D8CFC0] shadow-[0_14px_34px_-12px_rgba(31,26,23,0.2)] p-1.5 z-50"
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
                          className={`w-full px-3 py-2 flex items-center justify-between text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1B3B2E] text-[#F5EFE5] font-semibold'
                              : 'text-[#352A23] hover:bg-[#EFE8DC]'
                          }`}
                        >
                          <span>{l.native}</span>
                          <span className="text-[10px] font-semibold tracking-[0.12em]">{l.label}</span>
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
              className="w-9 h-9 flex items-center justify-center text-[#3C332C] hover:text-[#A52B35] transition-colors cursor-pointer shrink-0"
              aria-label="ค้นหาบทความ"
            >
              <Search className="w-[16px] h-[16px]" strokeWidth={1.8} />
            </button>

            {isNavFolded && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="w-9 h-9 flex items-center justify-center text-[#1F1A17] hover:text-[#A52B35] transition-colors cursor-pointer shrink-0"
                aria-label="เมนู"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Dropdown editorial index when folded (<1140px) */}
      <AnimatePresence>
        {isNavFolded && mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto ml-auto w-full sm:w-[340px] bg-[#FBF8F3] border-b sm:border-l border-[#D8CFC0] shadow-[0_20px_48px_-16px_rgba(31,26,23,0.22)] px-5 py-4 flex flex-col divide-y divide-[#E4DCD0]"
            aria-label="Mobile blog navigation"
          >
            <button
              type="button"
              onClick={() => {
                onNavigate('/blog');
                setMobileMenuOpen(false);
              }}
              className={`w-full text-left py-3 bt-font-en text-xs font-semibold tracking-[0.14em] uppercase cursor-pointer flex items-center justify-between ${
                currentPath === '/blog' ? 'text-[#A52B35]' : 'text-[#2B221D] hover:text-[#A52B35]'
              }`}
            >
              <span>Journal Home</span>
              <span className="bt-font-serif italic text-sm opacity-60">00</span>
            </button>
            {BLOG_NAV_LINKS.map((item, idx) => {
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
                  className={`w-full text-left py-3 bt-font-en text-xs font-semibold tracking-[0.14em] uppercase cursor-pointer flex items-center justify-between ${
                    active ? 'text-[#A52B35]' : 'text-[#2B221D] hover:text-[#A52B35]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="bt-font-serif italic text-sm opacity-60">0{idx + 1}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onBackToMainSite();
              }}
              className="w-full text-left pt-4 pb-1 bt-font-en text-xs font-semibold tracking-[0.12em] uppercase text-[#1B3B2E] hover:text-[#A52B35] flex items-center justify-between cursor-pointer"
            >
              <span>Back to Main Website</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

export function BlogFooter({
  settings,
  onNavigate,
  onBackToMainSite,
}: {
  settings: BlogSiteSettings;
  onNavigate: (path: string) => void;
  onBackToMainSite: () => void;
  onOpenSearch: () => void;
}) {
  return (
    <footer className="bg-[#101F19] text-[#EAE2D3] border-t border-[#C9A96E]/25 pb-24 md:pb-0">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-14 sm:pt-20 pb-10 sm:pb-12">
        {/* Top Colophon Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-[#EAE2D3]/14 items-end">
          <div className="lg:col-span-7 space-y-4">
            <p className="bt-font-en text-[11px] font-medium tracking-[0.22em] uppercase text-[#C9A96E]">
              The PRIZE Journal · Winter &amp; Christmas Edition 2026
            </p>
            <h2 className="bt-font-serif italic text-[clamp(2rem,4.6vw,3.6rem)] font-semibold leading-[1.06] text-[#F7F2E8]">
              From PRIZE, to DICE —<br className="hidden sm:block" /> Always in Print &amp; Sound.
            </h2>
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center lg:items-end xl:items-center lg:justify-end gap-4">
            <button
              type="button"
              onClick={onBackToMainSite}
              className="group inline-flex items-center gap-2.5 px-6 py-3 rounded-[2px] border border-[#C9A96E]/65 bg-transparent text-[#F7F2E8] bt-font-en text-[11.5px] font-semibold uppercase tracking-[0.14em] hover:bg-[#C9A96E] hover:text-[#101F19] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              Back to Mainpage
            </button>
          </div>
        </div>

        {/* Bottom Index Row */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-[#C7BFAF]">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/blog')}
              className="cursor-pointer shrink-0 opacity-95 hover:opacity-100"
              aria-label="PRIZE FOR DICE BLOG"
            >
              <BrandLogo tone="light" className="h-6 w-[114px]" />
            </button>
            <span aria-hidden="true" className="text-[#C9A96E]/55">·</span>
            <span>{settings.footerCopyright}</span>
          </div>

          <nav className="flex flex-wrap items-center justify-center md:justify-end gap-x-6 gap-y-2" aria-label="Footer navigation">
            {BLOG_NAV_LINKS.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                className="bt-font-en text-[11px] uppercase tracking-[0.1em] font-medium text-[#D6CEBF] hover:text-[#C9A96E] transition-colors whitespace-nowrap cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}

export function BlogMobileTabBar({
  currentPath,
  onNavigate,
  onBackToMainSite,
  onOpenSearch,
}: {
  currentPath: string;
  onNavigate: (path: string) => void;
  onBackToMainSite: () => void;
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
      key: 'main',
      label: 'หน้าหลัก',
      active: false,
      icon: ArrowLeft,
      onClick: onBackToMainSite,
    },
    {
      key: 'home',
      label: 'Journal',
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
      key: 'search',
      label: 'ค้นหา',
      active: false,
      icon: Search,
      onClick: onOpenSearch,
    },
  ];

  // Suppress unused import warning cleanly while keeping icon parity if extended
  void Sparkles;

  return (
    <nav
      aria-label="Mobile blog navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[#F7F3EC]/96 backdrop-blur-md border-t border-[#D8CFC0] pb-[max(0.4rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 h-[54px]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={tab.onClick}
              className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 cursor-pointer ${
                tab.active
                  ? 'text-[#A52B35]'
                  : 'text-[#6B6056] hover:text-[#1F1A17]'
              }`}
              aria-current={tab.active ? 'page' : undefined}
            >
              {tab.active && (
                <motion.span
                  layoutId="bt-mobile-tab-line"
                  transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                  className="absolute top-0 inset-x-4 h-[2px] bg-[#A52B35]"
                  aria-hidden="true"
                />
              )}
              <Icon className="w-[18px] h-[18px]" strokeWidth={tab.active ? 2.2 : 1.75} />
              <span
                className={`text-[10px] leading-tight tracking-tight whitespace-nowrap ${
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
