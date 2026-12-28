import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Check,
  ExternalLink,
  Subtitles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../../context/LanguageContext';
import { localizeExtensionCards } from '../../data/enTranslations';
import { extensionMenuCards } from '../../data/extensions';
import { useTouchBlockPreview } from '../../hooks/useTouchBlockPreview';
import { DiceFace, DiceMark, DicePrismStrip } from '../DiceMark';
import { PageCustomBlocks, usePageContent } from '../PageCustomBlocks';

interface ExtensionHubPageProps {
  onNavigate: (path: string) => void;
}

interface ExtTheme {
  face: DiceFace;
  order: string;
  labelTh: string;
  labelEn: string;
  glow: string;
  iconBg: string;
  eyebrowText: string;
  ctaBg: string;
  panelBg: string;
  checkText: string;
}

const EXT_THEMES: Record<string, ExtTheme> = {
  'dice-chart': {
    face: 1,
    order: '01 · MUSIC CHART',
    labelTh: 'อันดับเพลงและสถิติสตรีมมิง',
    labelEn: 'Music Chart & Streaming Stats',
    glow: 'from-[#A52B35]/14 via-[#DEC084]/10 to-transparent dark:from-[#E05A66]/18 dark:via-[#DEC084]/8 dark:to-transparent',
    iconBg: 'bg-[#A52B35] text-white dark:bg-[#E05A66] dark:text-[#111C17]',
    eyebrowText: 'text-[#A52B35] dark:text-[#F0959E]',
    ctaBg: 'bg-[#A52B35] hover:bg-[#8E222B] text-white dark:bg-[#E05A66] dark:hover:bg-[#EC737E] dark:text-[#111C17]',
    panelBg: 'bg-[#FAF1EE]/80 dark:bg-[#241618]/70 border-[#E8CEC8]/75 dark:border-[#E05A66]/22',
    checkText: 'text-[#A52B35] dark:text-[#F0959E]',
  },
  'dice-live-count': {
    face: 2,
    order: '02 · LIVE VIEW TRACKER',
    labelTh: 'ยอดวิว MV เรียลไทม์',
    labelEn: 'Real-Time MV View Counter',
    glow: 'from-[#1F4234]/14 via-[#5DBB96]/10 to-transparent dark:from-[#5DBB96]/18 dark:via-[#DEC084]/8 dark:to-transparent',
    iconBg: 'bg-[#1F4234] text-white dark:bg-[#5DBB96] dark:text-[#111C17]',
    eyebrowText: 'text-[#1F4234] dark:text-[#8CD4B7]',
    ctaBg: 'bg-[#1F4234] hover:bg-[#173328] text-white dark:bg-[#5DBB96] dark:hover:bg-[#76CFA9] dark:text-[#111C17]',
    panelBg: 'bg-[#EEF5F1]/80 dark:bg-[#12241D]/72 border-[#CBE0D6]/80 dark:border-[#5DBB96]/22',
    checkText: 'text-[#1F4234] dark:text-[#8CD4B7]',
  },
  fansub: {
    face: 3,
    order: '03 · FANSUB ARCHIVE',
    labelTh: 'คลังซับไทย',
    labelEn: 'Thai Subtitle Archive',
    glow: 'from-[#7A3F59]/14 via-[#D99BB6]/10 to-transparent dark:from-[#D99BB6]/18 dark:via-transparent dark:to-transparent',
    iconBg: 'bg-[#7A3F59] text-white dark:bg-[#D99BB6] dark:text-[#111C17]',
    eyebrowText: 'text-[#7A3F59] dark:text-[#E4B0C6]',
    ctaBg: 'bg-[#7A3F59] hover:bg-[#663249] text-white dark:bg-[#D99BB6] dark:hover:bg-[#E4B0C6] dark:text-[#111C17]',
    panelBg: 'bg-[#F6EDF2]/80 dark:bg-[#23161D]/70 border-[#E2C8D5]/75 dark:border-[#D99BB6]/22',
    checkText: 'text-[#7A3F59] dark:text-[#E4B0C6]',
  },
};

const EXT_HIGHLIGHTS: Record<string, { th: string[]; en: string[] }> = {
  'dice-chart': {
    th: [
      'รวมอันดับเพลงและสถิติสตรีมมิง YouTube & Spotify',
      'เปรียบเทียบอันดับรายสัปดาห์และจุดสูงสุดของแต่ละเพลง',
      'อัปเดตข้อมูลล่าสุดพร้อมลิงก์ตรงไปยังต้นทาง',
    ],
    en: [
      'Music rankings & streaming stats across YouTube & Spotify',
      'Track weekly rank movement and peak chart positions',
      'Quick links directly to official streaming platforms',
    ],
  },
  'dice-live-count': {
    th: [
      'ติดตามยอดวิว MV ทางการของ DICE จาก YouTube Data API v3',
      'รีเฟรชอัตโนมัติทุก 60 วินาที พร้อมกราฟการเติบโต',
      'คำนวณระยะทางสู่ Milestone ถัดไปแบบเรียลไทม์',
    ],
    en: [
      'Tracks official DICE MVs via YouTube Data API v3',
      'Auto-refreshes every 60 seconds with growth charts',
      'Real-time progress tracker toward upcoming view milestones',
    ],
  },
};

const EXT_ICONS: Record<string, typeof BarChart3> = {
  'dice-chart': BarChart3,
  'dice-live-count': Activity,
  fansub: Subtitles,
};

function ChartMotif() {
  return (
    <svg
      viewBox="0 0 180 56"
      fill="none"
      className="w-full h-14 overflow-visible"
      aria-hidden="true"
    >
      <path
        d="M8 44H172"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <rect x="18" y="30" width="14" height="14" rx="4" fill="#DEC084" fillOpacity="0.55" />
      <rect x="44" y="23" width="14" height="21" rx="4" fill="#A52B35" fillOpacity="0.45" />
      <rect x="70" y="26" width="14" height="18" rx="4" fill="#DEC084" fillOpacity="0.65" />
      <rect x="96" y="16" width="14" height="28" rx="4" fill="#A52B35" fillOpacity="0.72" />
      <rect x="122" y="19" width="14" height="25" rx="4" fill="#DEC084" fillOpacity="0.78" />
      <rect x="148" y="9" width="14" height="35" rx="4" fill="#A52B35" fillOpacity="0.92" />
      <path
        d="M25 27L51 20L77 22L103 12L129 15L155 6"
        stroke="#A52B35"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="155" cy="6" r="3.6" fill="#A52B35" stroke="white" strokeWidth="1.5" />
    </svg>
  );
}

function LiveCountMotif() {
  return (
    <svg
      viewBox="0 0 180 56"
      fill="none"
      className="w-full h-14 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="liveAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2F7D5E" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#2F7D5E" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path
        d="M8 44H172"
        stroke="currentColor"
        strokeOpacity="0.16"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M10 42C28 40 38 30 56 32C74 34 86 20 106 22C124 24 136 12 168 10V44H10V42Z"
        fill="url(#liveAreaGrad)"
      />
      <path
        d="M10 42C28 40 38 30 56 32C74 34 86 20 106 22C124 24 136 12 168 10"
        stroke="#1F5A45"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="168" cy="10" r="6" fill="#5DBB96" fillOpacity="0.28" />
      <circle cx="168" cy="10" r="3.5" fill="#1F5A45" stroke="white" strokeWidth="1.5" />
    </svg>
  );
}

export function ExtensionHubPage({ onNavigate }: ExtensionHubPageProps) {
  const { lang, isEn } = useLanguage();
  const cards = localizeExtensionCards(extensionMenuCards, lang);
  const { isArmed, handleBlockAction, handleExternalLinkAction } =
    useTouchBlockPreview('extension-hub');

  const pageContent = usePageContent('extension', {
    eyebrow: 'PRIZE FOR DICE · EXTENSION TOOLS',
    heading: isEn ? 'DICE CHART & DICE LIVE COUNT' : 'DICE CHART และ DICE LIVE COUNT',
    subtitle: isEn
      ? 'Dedicated utilities for tracking DICE music charts and official MV views.'
      : 'เครื่องมือสำหรับติดตามอันดับเพลงและยอดวิว MV ทางการของวง DICE',
  });
  if (pageContent.isHidden) return null;

  return (
    <section className="pt-24 sm:pt-32 pb-16 sm:pb-24">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-8 sm:space-y-10">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-4xl mx-auto space-y-3"
        >
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/75 dark:bg-[#13201B]/78 backdrop-blur-md border border-white/80 dark:border-white/12 shadow-[0_6px_18px_-12px_rgba(31,66,52,0.22)]">
            <DiceMark pips={6} colorful className="w-4.5 h-4.5" />
            <span className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#7A5E42] dark:text-[#DEC084]">
              {pageContent.eyebrow}
            </span>
            <DicePrismStrip size="xs" />
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7]">
            {pageContent.heading}
          </h1>

          <p className="text-sm sm:text-base text-[#5C4E44] dark:text-[#CFC4B4] leading-relaxed">
            {pageContent.subtitle}
          </p>
        </motion.header>

        {/* Dual Frosted Showcase Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7">
          {cards.map((card, idx) => {
            const theme = EXT_THEMES[card.slug] ?? EXT_THEMES['dice-chart'];
            const Icon = EXT_ICONS[card.slug] ?? BarChart3;
            const highlights = EXT_HIGHLIGHTS[card.slug];
            const bullets = highlights ? (isEn ? highlights.en : highlights.th) : [];
            const isExternal =
              card.href.startsWith('http://') || card.href.startsWith('https://');
            const blockKey = `ext-${card.slug}`;

            const cardInner = (
              <>
                {/* Ambient gradient glow */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-gradient-to-br ${theme.glow} blur-2xl opacity-80 group-hover:opacity-100 transition-opacity duration-300`}
                />

                <div className="relative z-10 flex flex-col h-full gap-5">
                  {/* Card Top Row */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${theme.iconBg}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p
                          className={`text-[10.5px] font-bold tracking-[0.15em] uppercase ${theme.eyebrowText}`}
                        >
                          {theme.order}
                        </p>
                        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7] truncate">
                          {card.title}
                        </h2>
                      </div>
                    </div>
                    <DiceMark
                      pips={theme.face}
                      colorful
                      className="w-6 h-6 shrink-0 opacity-85 group-hover:rotate-12 transition-transform duration-300"
                    />
                  </div>

                  {/* Inner Visual Motif Panel */}
                  <div
                    className={`rounded-2xl border p-4 space-y-2.5 ${theme.panelBg}`}
                  >
                    {card.slug === 'dice-live-count' ? (
                      <LiveCountMotif />
                    ) : (
                      <ChartMotif />
                    )}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#241C18] dark:text-[#F7F1E7] truncate">
                        {card.subtitle}
                      </span>
                      <span
                        className={`font-medium whitespace-nowrap shrink-0 ${theme.eyebrowText}`}
                      >
                        {isEn ? theme.labelEn : theme.labelTh}
                      </span>
                    </div>
                  </div>

                  {/* Description & Highlights */}
                  <div className="space-y-3.5 flex-1">
                    <p className="text-sm text-[#4F433B] dark:text-[#D5CABB] leading-relaxed">
                      {card.description}
                    </p>
                    {bullets.length > 0 && (
                      <ul className="space-y-2">
                        {bullets.map((line) => (
                          <li
                            key={line}
                            className="flex items-start gap-2.5 text-xs sm:text-[13px] text-[#3F352E] dark:text-[#DFD5C7]"
                          >
                            <Check
                              className={`w-4 h-4 shrink-0 mt-0.5 ${theme.checkText}`}
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Footer CTA */}
                  <div className="pt-4 border-t border-[#241C18]/10 dark:border-white/10 flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#7A6B5E] dark:text-[#A99E8E]">
                      {isEn ? 'Ready to use' : 'พร้อมใช้งาน'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold shadow-sm transition-all duration-200 group-hover:shadow-md whitespace-nowrap ${theme.ctaBg}`}
                    >
                      <span>
                        {isEn ? `Open ${card.title}` : `เปิดใช้งาน ${card.title}`}
                      </span>
                      {isExternal ? (
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      )}
                    </span>
                  </div>
                </div>
              </>
            );

            const cardClass =
              'group relative overflow-hidden block w-full h-full text-left rounded-[28px] border border-white/80 dark:border-white/12 bg-white/78 dark:bg-[#13201B]/80 backdrop-blur-xl backdrop-saturate-150 p-5 sm:p-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_20px_50px_-28px_rgba(31,66,52,0.28)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_56px_-28px_rgba(0,0,0,0.65)] hover:border-white dark:hover:border-white/22 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_26px_62px_-26px_rgba(31,66,52,0.34)] transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A52B35]';

            return (
              <motion.div
                key={card.slug}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: 0.06 + idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -4 }}
                className="h-full"
              >
                {isExternal ? (
                  <a
                    href={card.href}
                    target="_blank"
                    rel="noreferrer"
                    data-pfd-block={blockKey}
                    data-touch-armed={isArmed(blockKey) ? 'true' : undefined}
                    onClick={(e) => handleExternalLinkAction(blockKey, e)}
                    className={cardClass}
                  >
                    {cardInner}
                  </a>
                ) : (
                  <button
                    type="button"
                    data-pfd-block={blockKey}
                    data-touch-armed={isArmed(blockKey) ? 'true' : undefined}
                    onClick={(e) =>
                      handleBlockAction(blockKey, () => onNavigate(card.href), e)
                    }
                    className={cardClass}
                  >
                    {cardInner}
                  </button>
                )}
              </motion.div>
            );
          })}
        </div>

        <PageCustomBlocks pageKey="extension" onNavigate={onNavigate} />
      </div>
    </section>
  );
}
