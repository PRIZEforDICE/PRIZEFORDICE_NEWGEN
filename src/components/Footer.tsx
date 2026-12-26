import { Check, Globe } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { LANGUAGE_OPTIONS, useLanguage } from '../context/LanguageContext';
import { LOCKED_COPYRIGHT, MegaMenuColumn, SiteSettings } from '../types/cms';
import { getAdaptiveLogoClass, resolveAppAssetUrl, resolveTrimmedLogoUrl } from '../utils/assetUrl';
import { DiceMark, DicePrismStrip } from './DiceMark';
import { useSeasonalTheme } from '../hooks/useSeasonalTheme';
import { NewYearHorizon } from './NewYearIllustrations';
import { PWAInstallButton } from './PWAInstallControls';
import { WinterVillageHorizon } from './WinterIllustrations';

interface FooterProps {
  settings: SiteSettings;
  columns: MegaMenuColumn[];
  onNavigate: (href: string) => void;
  onOpenAdmin: () => void;
}

function SocialGlyph({ label }: { label: string }) {
  const key = label.trim().toLowerCase();
  if (key.includes('tiktok')) {
    return (
      <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] fill-current" aria-hidden="true">
        <path d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
      </svg>
    );
  }
  if (key.includes('facebook')) {
    return (
      <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] fill-current" aria-hidden="true">
        <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
      </svg>
    );
  }
  if (key === 'x' || key.includes('twitter')) {
    return (
      <svg viewBox="0 0 24 24" className="w-[15px] h-[15px] fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117Z" />
      </svg>
    );
  }
  if (key.includes('instagram') || key === 'ig') {
    return (
      <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] fill-none stroke-current stroke-[1.9]" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.9" className="fill-current stroke-none" />
      </svg>
    );
  }
  if (key.includes('youtube') || key === 'yt') {
    return (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current" aria-hidden="true">
        <path d="M21.58 7.19a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.82.42A2.5 2.5 0 0 0 2.42 7.2 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .42 4.81 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.82-.42a2.5 2.5 0 0 0 1.76-1.77A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.42-4.81ZM10 15V9l5.2 3L10 15Z" />
      </svg>
    );
  }
  return <Globe className="w-4 h-4" aria-hidden="true" />;
}

export function Footer({
  settings,
  columns,
  onNavigate,
  onOpenAdmin,
}: FooterProps) {
  const { lang, setLang, isEn } = useLanguage();
  const { isNewYear, targetYear, buddhistYearThai, thaiZodiac } = useSeasonalTheme();
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const adminTapRef = useRef<{ count: number; lastAt: number }>({ count: 0, lastAt: 0 });

  const sizing = settings.mediaSizing;
  const footerBaseH = Math.max(26, Math.min(52, (sizing?.footerLogoHeight ?? 44) * 0.78));
  const websiteLogoScale = Math.max(0.6, Math.min(1.5, (sizing?.websiteLogoScale ?? 100) / 100));
  const artistLogoScale = Math.max(0.6, Math.min(1.5, (sizing?.artistLogoScale ?? 100) / 100));
  const websiteLogoH = Math.round(Math.max(24, Math.min(48, footerBaseH * websiteLogoScale)));
  const artistLogoH = Math.round(Math.max(24, Math.min(48, footerBaseH * artistLogoScale)));

  const handleSecretCopyrightTap = () => {
    const now = Date.now();
    if (now - adminTapRef.current.lastAt > 2500) {
      adminTapRef.current = { count: 1, lastAt: now };
      return;
    }
    const nextCount = adminTapRef.current.count + 1;
    adminTapRef.current = { count: nextCount, lastAt: now };
    if (nextCount >= 5) {
      adminTapRef.current = { count: 0, lastAt: 0 };
      onOpenAdmin();
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: PointerEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(event.target as Node)) {
        setIsLangMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsLangMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const utilityLinks = [
    { href: '/about', label: isEn ? 'About' : 'เกี่ยวกับเว็บ' },
    { href: '/contact', label: isEn ? 'Contact' : 'ติดต่อเรา' },
    { href: '/terms', label: isEn ? 'Terms' : 'ข้อกำหนดการใช้งาน' },
    { href: '/privacy', label: isEn ? 'Privacy' : 'นโยบายความเป็นส่วนตัว' },
  ];

  return (
    <div className="pfd-cv-section relative w-full">
      {/* Seasonal Panoramic Horizon */}
      {isNewYear ? (
        <NewYearHorizon targetYear={targetYear} className="-mb-px" />
      ) : (
        <WinterVillageHorizon className="-mb-px" />
      )}

      <footer
        id="footer"
        className={`relative backdrop-blur-lg backdrop-saturate-[1.55] border-t pt-12 sm:pt-16 pb-[max(3rem,calc(3rem+env(safe-area-inset-bottom)))] sm:pb-[max(4rem,calc(4rem+env(safe-area-inset-bottom)))] ${
          isNewYear
            ? 'bg-[#FCF8EE]/66 dark:bg-[#0B1020]/76 border-[#D4B574]/40 dark:border-[#E6C77A]/22 shadow-[inset_0_1.5px_0_rgba(255,248,228,0.85),0_-18px_46px_-26px_rgba(26,35,58,0.22)] dark:shadow-[inset_0_1px_0_rgba(246,228,178,0.14),0_-18px_48px_-22px_rgba(0,0,0,0.78)]'
            : 'bg-white/54 dark:bg-[#0B1612]/66 border-white/80 dark:border-white/15 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.92),0_-18px_46px_-26px_rgba(24,52,42,0.18)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_-18px_48px_-22px_rgba(0,0,0,0.72)]'
        }`}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 inset-x-0 h-[3px] ${
            isNewYear ? 'pfd-ny-ribbon-rule' : 'pfd-xmas-ribbon-rule'
          }`}
        />

      {/* Translucent Two-Dice (6 and 5) Watermark Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden z-0 text-[#1F4234] dark:text-[#DEC084]"
      >
        <div className="absolute -bottom-8 -right-4 sm:right-12 flex items-end gap-5 opacity-[0.065] dark:opacity-[0.08]">
          <div className="-rotate-12 transform">
            <DiceMark className="w-36 h-36 sm:w-44 sm:h-44" pips={6} colorful={false} mono />
          </div>
          <div className="rotate-12 -translate-y-4 transform">
            <DiceMark className="w-32 h-32 sm:w-40 sm:h-40" pips={5} colorful={false} mono />
          </div>
        </div>
        <div className="hidden lg:flex absolute -top-10 left-6 items-center gap-3 opacity-[0.04] dark:opacity-[0.055] rotate-6">
          <DiceMark className="w-24 h-24" pips={6} colorful={false} mono />
          <DiceMark className="w-24 h-24" pips={5} colorful={false} mono />
        </div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Responsive Brand & Artist Logos + Black Dice Strip */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={resolveTrimmedLogoUrl(
                  settings.websiteLogo || '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png',
                  800
                )}
                alt={settings.websiteName}
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  const el = e.currentTarget;
                  const direct = resolveAppAssetUrl(
                    settings.websiteLogo || '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png'
                  );
                  if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                    el.dataset.fb = '1';
                    el.src = direct;
                  }
                }}
                style={{ height: `${websiteLogoH}px` }}
                className={`w-auto max-w-[160px] object-contain transition-[height] duration-300 ${getAdaptiveLogoClass(settings.websiteLogo)}`}
              />
              <span
                aria-hidden="true"
                className="h-7 w-px bg-[#DCCEC0] dark:bg-[#2F493E] shrink-0"
              />
              <img
                src={resolveTrimmedLogoUrl(
                  settings.artistLogo || '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png',
                  800
                )}
                alt={settings.artistGroupName}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const el = e.currentTarget;
                  const direct = resolveAppAssetUrl(
                    settings.artistLogo || '/assets/aistudio/PRIZEFORDICE_NEWLOGO_WT-Photoroom_4846ddb1.png'
                  );
                  if (el.dataset.fb !== '1' && direct && el.src !== direct) {
                    el.dataset.fb = '1';
                    el.src = direct;
                  }
                }}
                style={{ height: `${artistLogoH}px` }}
                className={`w-auto max-w-[156px] object-contain transition-[height] duration-300 ${getAdaptiveLogoClass(settings.artistLogo)}`}
              />
            </div>
            <DicePrismStrip
              size="sm"
              mono
              className="text-[#1F4234] dark:text-[#DEC084]"
            />
            <p
              className={`text-xs tracking-[0.12em] ${
                isNewYear
                  ? 'font-thai-royal text-[#8E2436] dark:text-[#ECCF84]'
                  : 'font-xmas-serif uppercase tracking-[0.22em] text-[#A52B35] dark:text-[#DEC084]'
              }`}
            >
              {isNewYear
                ? isEn
                  ? `Happy New Year ${targetYear} · PRIZE FOR DICE`
                  : `สวัสดีปีใหม่ ${thaiZodiac} พ.ศ. ${buddhistYearThai} · PRIZE FOR DICE`
                : 'Winter & Christmas 2026 · PRIZE FOR DICE'}
            </p>
            <p
              className={`text-sm font-medium bg-clip-text text-transparent ${
                isNewYear
                  ? 'bg-gradient-to-r from-[#9E2436] via-[#C69A3C] to-[#1E5B52] dark:from-[#F6DC94] dark:via-[#E69FB2] dark:to-[#6EC9B6]'
                  : 'bg-gradient-to-r from-[#A52B35] via-[#B49A65] to-[#1F4234] dark:from-[#E16B76] dark:via-[#DEC084] dark:to-[#79B49B]'
              }`}
            >
              {settings.tagline}
            </p>
            <p className="text-sm leading-[1.7] text-[#62544A] dark:text-[#BEB3A2] max-w-[65ch]">
              {settings.description}
            </p>
            <p className="text-xs text-[#62544A] dark:text-[#BEB3A2]">
              {isEn ? 'Contact:' : 'ติดต่อเว็บไซต์:'}{' '}
              <a
                href={`mailto:${settings.contactEmail || 'contact@prizefordice.com'}`}
                className="font-semibold text-[#A52B35] dark:text-[#DEC084] hover:underline"
              >
                {settings.contactEmail || 'contact@prizefordice.com'}
              </a>
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <PWAInstallButton variant="footer" />
              <a
                href="/apps"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/apps');
                }}
                className="text-xs font-semibold text-[#A52B35] dark:text-[#DEC084] hover:underline whitespace-nowrap"
              >
                {isEn ? 'App download page' : 'หน้าดาวน์โหลดแอป'}
              </a>
            </div>
          </div>

          {/* Sitemap Columns */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
            {columns.map((col) => (
              <div key={col.id} className="space-y-3 min-w-0">
                {col.href.startsWith('http') ? (
                  <a
                    href={col.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-xs font-bold text-[#241C18] dark:text-[#F7F1E7] hover:text-[#A52B35] dark:hover:text-[#DEC084] transition-colors text-left"
                  >
                    {col.heading}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate(col.href)}
                    className="text-xs font-bold text-[#241C18] dark:text-[#F7F1E7] hover:text-[#A52B35] dark:hover:text-[#DEC084] transition-colors cursor-pointer text-left"
                  >
                    {col.heading}
                  </button>
                )}
                <ul className="space-y-2">
                  {(col.links || [])
                    .filter((l) => l.isVisible !== false && l.id !== 'mm-all-correspondence')
                    .map((link) => {
                      const isExternal = link.href.startsWith('http');
                      return (
                        <li key={link.id} className="min-w-0">
                          <a
                            href={link.href}
                            target={isExternal ? '_blank' : undefined}
                            rel={isExternal ? 'noreferrer' : undefined}
                            onClick={(e) => {
                              if (!isExternal) {
                                e.preventDefault();
                                onNavigate(link.href);
                              }
                            }}
                            className="block truncate text-xs leading-[1.6] text-[#62544A] dark:text-[#BEB3A2] hover:text-[#A52B35] dark:hover:text-[#DEC084] transition-colors"
                          >
                            {link.label}
                          </a>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar: Copyright, Icon-Only Socials, Compact Legal Links & Disclaimer */}
        <div className="pt-6 border-t border-[#E3D7C7] dark:border-[#263B32] space-y-4 text-xs text-[#62544A] dark:text-[#BEB3A2]">
          {/* Row 1: Copyright + Icon-only Socials & Language Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <p
              onClick={handleSecretCopyrightTap}
              className="font-medium text-[#5A4E45] dark:text-[#C7BBA9] select-none"
            >
              {LOCKED_COPYRIGHT}
            </p>

            <div className="flex items-center gap-2">
              {settings.socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${social.label}${social.handle ? ` (${social.handle})` : ''}`}
                  title={`${social.label}${social.handle ? ` · ${social.handle}` : ''}`}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full pfd-glass-btn text-[#1F4234] dark:text-[#DEC084] hover:text-white hover:bg-[#A52B35] hover:border-[#A52B35] transition-all duration-200 ease-[var(--pfd-ease)]"
                >
                  <SocialGlyph label={social.label} />
                </a>
              ))}

              {/* Language Switcher */}
              <div ref={langMenuRef} className="relative ml-1">
                <button
                  type="button"
                  onClick={() => setIsLangMenuOpen((prev) => !prev)}
                  aria-expanded={isLangMenuOpen}
                  aria-label={isEn ? `Change language (${lang.toUpperCase()})` : `เปลี่ยนภาษา (${lang.toUpperCase()})`}
                  title={isEn ? 'Switch language' : 'สลับภาษาเว็บไซต์'}
                  className={`inline-flex items-center justify-center gap-1 px-2.5 h-9 rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                    isLangMenuOpen
                      ? 'border-[#A52B35] bg-[#A52B35] text-white shadow-xs'
                      : 'pfd-glass-btn hover:border-[#A52B35]/55 text-[#1F4234] dark:text-[#F7F1E7]'
                  }`}
                >
                  <Globe className="w-[16px] h-[16px] shrink-0" />
                  <span className="text-[10px] font-bold tracking-wider">{lang.toUpperCase()}</span>
                </button>

                <AnimatePresence>
                  {isLangMenuOpen && (
                    <motion.div
                      key="footer-lang-menu"
                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.96 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 bottom-full mb-2 w-52 max-h-80 overflow-y-auto rounded-2xl pfd-glass-modal p-1.5 z-50"
                    >
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#62544A] dark:text-[#BEB3A2]">
                        {isEn ? 'Language' : 'เลือกภาษา'}
                      </p>
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => {
                            setLang(opt.code);
                            setIsLangMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors mt-0.5 first:mt-0 ${
                            lang === opt.code
                              ? 'bg-[#A52B35] text-white'
                              : 'text-[#241C18] dark:text-[#F7F1E7] hover:bg-[#F5EAE4]/80 dark:hover:bg-[#1D2F27]/80'
                          }`}
                        >
                          <span className="truncate">
                            {opt.nativeLabel} ({opt.shortLabel})
                          </span>
                          {lang === opt.code && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Row 2: Essential Legal & Info Links + Quiet Disclaimer */}
          <div className="pt-3.5 border-t border-[#E9DEC9] dark:border-[#1E3129] space-y-2.5">
            <nav
              aria-label={isEn ? 'Footer legal links' : 'ลิงก์ข้อมูลเว็บไซต์และนโยบาย'}
              className="flex flex-wrap items-center gap-y-1 text-[11.5px] leading-relaxed text-[#6F6156] dark:text-[#B4A895]"
            >
              {utilityLinks.map((item, idx) => (
                <span key={item.href} className="inline-flex items-center">
                  {idx > 0 && (
                    <span aria-hidden="true" className="mx-2 text-[#D2C2AE] dark:text-[#3A5247]">
                      ·
                    </span>
                  )}
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.href);
                    }}
                    className="hover:text-[#A52B35] dark:hover:text-[#DEC084] transition-colors whitespace-nowrap"
                  >
                    {item.label}
                  </a>
                </span>
              ))}
            </nav>

            <p className="text-[11px] leading-[1.65] text-[#75675C] dark:text-[#958FA8] max-w-4xl">
              {isEn
                ? 'PRIZEFORDICE.COM is an independent fan-made website and is not affiliated with, endorsed by, or officially associated with DICE or their management. All rights to third-party content belong to their respective owners.'
                : 'PRIZEFORDICE.COM เป็นเว็บไซต์แฟนคลับอิสระที่จัดทำขึ้นเพื่อสนับสนุนและเผยแพร่ข้อมูลเกี่ยวกับ DICE โดยไม่ได้มีความเกี่ยวข้องอย่างเป็นทางการกับศิลปิน ค่ายเพลง หรือต้นสังกัดแต่อย่างใด ลิขสิทธิ์ของเนื้อหาและผลงานที่เป็นของบุคคลที่สามเป็นของเจ้าของสิทธิ์นั้น ๆ'}
            </p>
          </div>
        </div>
      </div>
      </footer>
    </div>
  );
}
