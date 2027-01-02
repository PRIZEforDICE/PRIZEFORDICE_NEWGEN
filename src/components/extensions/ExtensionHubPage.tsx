import { Activity, ArrowUpRight, BarChart3, ExternalLink } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { localizeExtensionCards } from '../../data/enTranslations';
import { extensionMenuCards } from '../../data/extensions';
import { useTouchBlockPreview } from '../../hooks/useTouchBlockPreview';
import type { ExtensionSlug } from '../../types/cms';
import { PageCustomBlocks, usePageContent } from '../PageCustomBlocks';

interface ExtensionHubPageProps {
  onNavigate: (path: string) => void;
}

interface CardStyleConfig {
  Icon: typeof BarChart3;
  kickerTh: string;
  kickerEn: string;
  highlightsTh: string[];
  highlightsEn: string[];
  metaTh: string;
  metaEn: string;
  surfaceClass: string;
  iconBoxClass: string;
  accentTextClass: string;
  ctaClass: string;
  topRuleClass: string;
}

const CARD_STYLES: Partial<Record<ExtensionSlug, CardStyleConfig>> = {
  'dice-chart': {
    Icon: BarChart3,
    kickerTh: '01 · อันดับเพลงและสตรีมมิง',
    kickerEn: '01 · Music Ranking & Streams',
    highlightsTh: [
      'สรุปอันดับเพลงและการเคลื่อนไหวรายสัปดาห์',
      'เชื่อมข้อมูลจาก YouTube Music และ Spotify',
    ],
    highlightsEn: [
      'Track song rankings and weekly movements',
      'Unified view across YouTube Music and Spotify',
    ],
    metaTh: 'YouTube Music · Spotify · T-POP Stage',
    metaEn: 'YouTube Music · Spotify · T-POP Stage',
    surfaceClass:
      'bg-[#FAFDFB] dark:bg-[#101C17] border-[#CFDCD4] dark:border-[#243C32] group-hover:border-[#4930A8]/60 dark:group-hover:border-[#B9A7FF]/55',
    iconBoxClass:
      'bg-[#4930A8] text-[#F5EFE2] dark:bg-[#B9A7FF] dark:text-[#161322]',
    accentTextClass: 'text-[#4930A8] dark:text-[#B9A7FF]',
    ctaClass:
      'bg-[#4930A8] hover:bg-[#241E3B] text-[#FAF5EB] dark:bg-[#B9A7FF] dark:hover:bg-[#E8D09E] dark:text-[#161322]',
    topRuleClass: 'bg-gradient-to-r from-[#4930A8] via-[#2F614D] to-[#C6A45C]',
  },
  'dice-live-count': {
    Icon: Activity,
    kickerTh: '02 · ติดตามยอดวิวแบบเรียลไทม์',
    kickerEn: '02 · Real-Time MV Counter',
    highlightsTh: [
      'ดึงยอดรับชมจริงจาก YouTube Data API v3',
      'อัปเดตอัตโนมัติทุก 60 วินาที พร้อมกราฟเติบโต',
    ],
    highlightsEn: [
      'Live view counts via YouTube Data API v3',
      'Auto-refreshes every 60 seconds with growth charts',
    ],
    metaTh: 'YouTube Data API v3 · อัปเดตทุก 60 วินาที',
    metaEn: 'YouTube Data API v3 · Auto-refresh 60s',
    surfaceClass:
      'bg-[#FFFCFB] dark:bg-[#1C1213] border-[#E8D5D2] dark:border-[#3F2629] group-hover:border-[#6D4AFF]/60 dark:group-hover:border-[#E5989B]/55',
    iconBoxClass:
      'bg-[#6D4AFF] text-white dark:bg-[#C94853] dark:text-white',
    accentTextClass: 'text-[#6D4AFF] dark:text-[#E8A0A6]',
    ctaClass:
      'bg-[#6D4AFF] hover:bg-[#5734E6] text-white dark:bg-[#C94853] dark:hover:bg-[#B43C46] dark:text-white',
    topRuleClass: 'bg-gradient-to-r from-[#6D4AFF] via-[#C44550] to-[#B9A7FF]',
  },
};

export function ExtensionHubPage({ onNavigate }: ExtensionHubPageProps) {
  const { lang, isEn } = useLanguage();
  const cards = localizeExtensionCards(extensionMenuCards, lang);
  const { isArmed, handleBlockAction, handleExternalLinkAction } =
    useTouchBlockPreview('extension-hub');

  const pageContent = usePageContent('extension', {
    eyebrow: 'EXTENSION TOOLS',
    heading: isEn ? 'Extension Tools' : 'เครื่องมือเสริม',
    subtitle: isEn
      ? 'Standalone utilities for tracking DICE music rankings and official MV views.'
      : 'เครื่องมือแยกสำหรับติดตามอันดับเพลงและยอดวิว MV ทางการของ DICE',
  });
  if (pageContent.isHidden) return null;

  return (
    <section className="pt-28 sm:pt-36 pb-20 sm:pb-28">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        {/* Clean Editorial Header */}
        <header className="space-y-2.5 max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-[#7A6B5C] dark:text-[#B9A7FF]/85">
            {pageContent.eyebrow}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] [text-wrap:balance]">
            {pageContent.heading}
          </h1>
          <p className="text-sm sm:text-base text-[#5C4E44] dark:text-[#CFC4B4] leading-[1.7] max-w-[65ch]">
            {pageContent.subtitle}
          </p>
        </header>

        {/* Clean Image-Free Typographic Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          {cards.map((card, idx) => {
            const isExternal =
              card.href.startsWith('http://') || card.href.startsWith('https://');
            const blockKey = `ext-${card.slug}`;
            const orderNum = String(idx + 1).padStart(2, '0');
            const style = CARD_STYLES[card.slug];
            const Icon = style?.Icon ?? BarChart3;
            const highlights = style
              ? isEn
                ? style.highlightsEn
                : style.highlightsTh
              : [];

            const cardInner = (
              <article
                className={`relative h-full flex flex-col overflow-hidden rounded-2xl border transition-[transform,border-color,box-shadow] duration-200 group-hover:-translate-y-0.5 shadow-[0_12px_30px_-20px_rgba(36,28,24,0.22)] dark:shadow-[0_14px_32px_-20px_rgba(0,0,0,0.6)] ${
                  style?.surfaceClass ??
                  'bg-[#FFFFFF] dark:bg-[#131F1A] border-[#E6E3EF] dark:border-[#282438]'
                }`}
              >
                {/* Thin Top Accent Bar */}
                <div
                  aria-hidden="true"
                  className={`h-1 w-full shrink-0 ${
                    style?.topRuleClass ??
                    'bg-gradient-to-r from-[#4930A8] to-[#C6A45C]'
                  }`}
                />

                <div className="flex-1 flex flex-col p-6 sm:p-8 gap-6">
                  {/* Top Row: Icon Emblem + Index + Arrow */}
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                        style?.iconBoxClass ??
                        'bg-[#4930A8] text-white dark:bg-[#B9A7FF] dark:text-[#161322]'
                      }`}
                    >
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-semibold tabular-nums tracking-wide ${
                          style?.accentTextClass ??
                          'text-[#7A6B5C] dark:text-[#B9A7FF]'
                        }`}
                      >
                        {style
                          ? isEn
                            ? style.kickerEn
                            : style.kickerTh
                          : `${orderNum} · Extension`}
                      </span>
                    </div>
                  </div>

                  {/* Title, Subtitle & Description */}
                  <div className="space-y-2.5 flex-1">
                    <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8] leading-tight [text-wrap:balance]">
                      {card.title}
                    </h2>
                    <p
                      className={`text-xs sm:text-[13px] font-semibold tracking-wide ${
                        style?.accentTextClass ??
                        'text-[#7A6B5C] dark:text-[#B9A7FF]'
                      }`}
                    >
                      {card.subtitle}
                    </p>
                    <p className="text-sm text-[#4F433B] dark:text-[#D5CABB] leading-[1.7] max-w-[54ch] pt-1">
                      {card.description}
                    </p>

                    {highlights.length > 0 && (
                      <ul className="pt-3 space-y-2 border-t border-[#22212A]/8 dark:border-white/8 text-[13px] text-[#5C4E44] dark:text-[#C8BCAE]">
                        {highlights.map((line) => (
                          <li key={line} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="text-[#8A7A6B] dark:text-[#B9A7FF] leading-[1.55] select-none"
                            >
                              —
                            </span>
                            <span className="leading-[1.55]">{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Hairline Footer Row with Metadata & Single CTA */}
                  <div className="pt-5 mt-auto border-t border-[#22212A]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#6E6053] dark:text-[#B4A897] tabular-nums">
                      {style ? (isEn ? style.metaEn : style.metaTh) : card.href}
                    </span>

                    <span
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        style?.ctaClass ??
                        'bg-[#22212A] text-white dark:bg-[#B9A7FF] dark:text-[#16231D]'
                      }`}
                    >
                      <span>{isEn ? 'Open tool' : 'เปิดใช้งาน'}</span>
                      {isExternal ? (
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                </div>
              </article>
            );

            const controlClass =
              'group block w-full h-full text-left cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6D4AFF] dark:focus-visible:outline-[#B9A7FF]';

            return isExternal ? (
              <a
                key={card.slug}
                href={card.href}
                target="_blank"
                rel="noreferrer"
                data-pfd-block={blockKey}
                data-touch-armed={isArmed(blockKey) ? 'true' : undefined}
                onClick={(e) => handleExternalLinkAction(blockKey, e)}
                className={controlClass}
              >
                {cardInner}
              </a>
            ) : (
              <button
                key={card.slug}
                type="button"
                data-pfd-block={blockKey}
                data-touch-armed={isArmed(blockKey) ? 'true' : undefined}
                onClick={(e) =>
                  handleBlockAction(blockKey, () => onNavigate(card.href), e)
                }
                className={controlClass}
              >
                {cardInner}
              </button>
            );
          })}
        </div>

        <PageCustomBlocks pageKey="extension" onNavigate={onNavigate} />
      </div>
    </section>
  );
}
