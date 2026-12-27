import { motion } from 'motion/react';
import { Activity, ArrowUpRight, BarChart3, ExternalLink, Subtitles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useTouchBlockPreview } from '../../hooks/useTouchBlockPreview';
import { localizeExtensionCards } from '../../data/enTranslations';
import { extensionMenuCards } from '../../data/extensions';
import { ExtensionSlug } from '../../types/cms';
import { DiceMark, DicePrismStrip } from '../DiceMark';
import { PageCustomBlocks, usePageContent } from '../PageCustomBlocks';

interface ExtensionHubPageProps {
  onNavigate: (path: string) => void;
}

const EXT_ICONS: Record<ExtensionSlug, typeof BarChart3> = {
  'dice-chart': BarChart3,
  'dice-live-count': Activity,
  fansub: Subtitles,
};

function ChartMotif() {
  return (
    <svg
      viewBox="0 0 220 72"
      aria-hidden="true"
      className="w-full h-16 sm:h-[72px] overflow-visible"
    >
      <line
        x1="0"
        y1="66"
        x2="220"
        y2="66"
        className="stroke-[#E3D5C4] dark:stroke-white/12"
        strokeWidth="1"
      />
      {[
        { x: 8, h: 22, o: 0.28 },
        { x: 34, h: 32, o: 0.42 },
        { x: 60, h: 28, o: 0.36 },
        { x: 86, h: 42, o: 0.56 },
        { x: 112, h: 38, o: 0.5 },
        { x: 138, h: 50, o: 0.72 },
        { x: 164, h: 46, o: 0.65 },
        { x: 190, h: 60, o: 0.92 },
      ].map((bar) => (
        <rect
          key={bar.x}
          x={bar.x}
          y={66 - bar.h}
          width="16"
          height={bar.h}
          rx="4"
          className="fill-[#A52B35] dark:fill-[#DEC084]"
          fillOpacity={bar.o}
        />
      ))}
      <path
        d="M16 40 L42 30 L68 34 L94 20 L120 24 L146 12 L172 16 L198 4"
        fill="none"
        className="stroke-[#1F4234] dark:stroke-[#F7F1E7]"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="198" cy="4" r="3.5" className="fill-[#A52B35] dark:fill-[#DEC084]" />
    </svg>
  );
}

function LiveCountMotif() {
  return (
    <svg
      viewBox="0 0 220 72"
      aria-hidden="true"
      className="w-full h-16 sm:h-[72px] overflow-visible"
    >
      <defs>
        <linearGradient id="extLiveWaveFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1F5A45" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#1F5A45" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line
        x1="0"
        y1="66"
        x2="220"
        y2="66"
        className="stroke-[#E3D5C4] dark:stroke-white/12"
        strokeWidth="1"
      />
      <path
        d="M0 54 C28 52, 42 40, 68 42 C92 44, 108 26, 134 28 C160 30, 174 14, 200 12 L220 8 L220 66 L0 66 Z"
        fill="url(#extLiveWaveFill)"
      />
      <path
        d="M0 54 C28 52, 42 40, 68 42 C92 44, 108 26, 134 28 C160 30, 174 14, 200 12 L220 8"
        fill="none"
        className="stroke-[#1F5A45] dark:stroke-[#78C7A6]"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="134" cy="28" r="3.5" className="fill-[#1F5A45] dark:fill-[#78C7A6]" />
      <circle cx="200" cy="12" r="4" className="fill-[#A52B35] dark:fill-[#DEC084]" />
      <circle
        cx="200"
        cy="12"
        r="8"
        fill="none"
        className="stroke-[#A52B35]/35 dark:stroke-[#DEC084]/40"
        strokeWidth="1.5"
      />
    </svg>
  );
}

const EXT_HIGHLIGHTS: Record<
  ExtensionSlug,
  { th: string[]; en: string[] }
> = {
  'dice-chart': {
    th: ['อันดับเพลงบน YouTube & Spotify', 'ติดตามความเคลื่อนไหวประจำวัน', 'มุมมองเปรียบเทียบที่อ่านง่าย'],
    en: ['Rankings across YouTube & Spotify', 'Daily streaming movement', 'Clear side-by-side comparison'],
  },
  'dice-live-count': {
    th: ['ยอดวิว MV ทางการแบบสด', 'อัปเดตอัตโนมัติทุก 60 วินาที', 'ดูกราฟการเติบโตของแต่ละเพลง'],
    en: ['Official MV live view tracking', 'Auto-refreshes every 60 seconds', 'Growth curve for each release'],
  },
  fansub: {
    th: ['ซับไทย & อังกฤษ', 'รองรับคำบรรยาย .SRT / .VTT'],
    en: ['Thai & English captions', 'Supports .SRT / .VTT tracks'],
  },
};

const EXT_THEMES = {
  'dice-chart': {
    face: 1 as const,
    iconBg: 'bg-[#A52B35] text-white dark:bg-[#DEC084] dark:text-[#111C17]',
    eyebrow: 'text-[#A52B35] dark:text-[#DEC084]',
    borderHover: 'hover:border-[#A52B35]/70 dark:hover:border-[#DEC084]/65',
    cta: 'bg-[#A52B35] hover:bg-[#8C232C] text-white dark:bg-[#DEC084] dark:hover:bg-[#EBD5A7] dark:text-[#111C17]',
    panelBg: 'bg-[#F8EFE7]/90 dark:bg-[#192822]/90 border-[#E8D9C9] dark:border-white/10',
    glow: 'from-[#A52B35]/8 via-transparent to-transparent dark:from-[#DEC084]/8',
  },
  'dice-live-count': {
    face: 2 as const,
    iconBg: 'bg-[#1F5A45] text-white dark:bg-[#78C7A6] dark:text-[#0E1915]',
    eyebrow: 'text-[#1F5A45] dark:text-[#78C7A6]',
    borderHover: 'hover:border-[#1F5A45]/70 dark:hover:border-[#78C7A6]/65',
    cta: 'bg-[#1F5A45] hover:bg-[#184837] text-white dark:bg-[#78C7A6] dark:hover:bg-[#93D5B9] dark:text-[#0E1915]',
    panelBg: 'bg-[#EDF5F1]/90 dark:bg-[#132620]/90 border-[#D2E2DA] dark:border-white/10',
    glow: 'from-[#1F5A45]/8 via-transparent to-transparent dark:from-[#78C7A6]/8',
  },
  fansub: {
    face: 3 as const,
    iconBg: 'bg-[#7A3F59] text-white dark:bg-[#D99BB6] dark:text-[#1C1017]',
    eyebrow: 'text-[#7A3F59] dark:text-[#D99BB6]',
    borderHover: 'hover:border-[#7A3F59]/65 dark:hover:border-[#D99BB6]/60',
    cta: 'bg-[#7A3F59] hover:bg-[#66344A] text-white dark:bg-[#D99BB6] dark:text-[#1C1017]',
    panelBg: 'bg-[#F6EEF2]/90 dark:bg-[#22171D]/90 border-[#E5D4DD] dark:border-white/10',
    glow: 'from-[#7A3F59]/8 via-transparent to-transparent dark:from-[#D99BB6]/8',
  },
} as const;

export function ExtensionHubPage({ onNavigate }: ExtensionHubPageProps) {
  const { lang, isEn } = useLanguage();
  const cards = localizeExtensionCards(extensionMenuCards, lang);
  const { isArmed, handleBlockAction, handleExternalLinkAction } = useTouchBlockPreview('extension-hub');
  const pageContent = usePageContent('extension', {
    eyebrow: 'PRIZE FOR DICE · EXTENSION TOOLS',
    heading: isEn ? 'DICE CHART & DICE LIVE COUNT' : 'DICE CHART และ DICE LIVE COUNT',
    subtitle: '',
  });
  if (pageContent.isHidden) return null;

  return (
    <section className="pt-20 sm:pt-28 pb-14 sm:pb-20">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-8 sm:space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-3 max-w-3xl"
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <p className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold tracking-wider text-[#A52B35] dark:text-[#DEC084]">
              <DiceMark className="w-3.5 h-3.5 sm:w-4 sm:h-4" pips={6} colorful />
              <span>{pageContent.eyebrow}</span>
            </p>
            <DicePrismStrip size="xs" />
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7] leading-[1.22]">
            {pageContent.heading}
          </h1>
          <p className="text-sm sm:text-base text-[#5C4E44] dark:text-[#DFD2BE]/80 leading-relaxed max-w-[60ch]">
            {isEn
              ? 'Dedicated tools to track DICE music rankings, streaming momentum, and official MV views in one place.'
              : 'เครื่องมือหลักสำหรับติดตามอันดับเพลง ยอดสตรีมมิง และยอดวิว MV ทางการของวง DICE ครบจบในหน้าเดียว'}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7">
          {cards.map((card, idx) => {
            const Icon = EXT_ICONS[card.slug];
            const theme = EXT_THEMES[card.slug] ?? EXT_THEMES['dice-chart'];
            const highlights = EXT_HIGHLIGHTS[card.slug]
              ? isEn
                ? EXT_HIGHLIGHTS[card.slug].en
                : EXT_HIGHLIGHTS[card.slug].th
              : [];
            const isExternal = card.href.startsWith('http://') || card.href.startsWith('https://');
            const isChart = card.slug === 'dice-chart';

            const cardBody = (
              <>
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${theme.glow}`}
                />

                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl inline-flex items-center justify-center shrink-0 shadow-sm transition-transform duration-300 group-hover:scale-105 ${theme.iconBg}`}
                    >
                      <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className={`text-[11px] font-bold tracking-[0.12em] uppercase truncate ${theme.eyebrow}`}>
                        {card.slug === 'dice-chart' ? '01 · MUSIC CHART' : card.slug === 'dice-live-count' ? '02 · LIVE VIEW TRACKER' : 'EXTENSION'}
                      </p>
                      <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7] truncate">
                        {card.title}
                      </h2>
                    </div>
                  </div>
                  <DiceMark className="w-5 h-5 shrink-0 opacity-85" pips={theme.face} colorful />
                </div>

                {/* Editorial visual motif */}
                <div className={`relative z-10 rounded-2xl border p-4 sm:p-5 ${theme.panelBg}`}>
                  {isChart ? <ChartMotif /> : <LiveCountMotif />}
                  <p className={`mt-2 text-xs font-medium ${theme.eyebrow}`}>
                    {card.subtitle}
                  </p>
                </div>

                <div className="relative z-10 space-y-4">
                  <p className="text-sm sm:text-[15px] text-[#5C4E44] dark:text-[#DFD2BE]/85 leading-[1.7] max-w-[60ch]">
                    {card.description}
                  </p>

                  {highlights.length > 0 && (
                    <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#3F342D] dark:text-[#EFE6D7]/82">
                      {highlights.map((line) => (
                        <li key={line} className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isChart
                                ? 'bg-[#A52B35] dark:bg-[#DEC084]'
                                : 'bg-[#1F5A45] dark:bg-[#78C7A6]'
                            }`}
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="relative z-10 pt-4 border-t border-[#E6DAC9]/80 dark:border-white/10 flex items-center justify-between gap-3">
                  <span
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold shadow-sm transition-transform duration-200 group-hover:translate-x-0.5 ${theme.cta}`}
                  >
                    <span>
                      {isEn ? `Open ${card.title}` : `เปิดใช้งาน ${card.title}`}
                    </span>
                    {isExternal ? (
                      <ExternalLink className="w-4 h-4 shrink-0" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    )}
                  </span>
                </div>
              </>
            );

            const cardClass = `group relative overflow-hidden min-w-0 text-left rounded-[28px] border border-white/80 dark:border-white/12 bg-white/78 dark:bg-[#13201B]/80 backdrop-blur-xl backdrop-saturate-150 ${theme.borderHover} p-5 sm:p-8 flex flex-col justify-between gap-5 sm:gap-6 shadow-[0_20px_48px_-22px_rgba(31,66,52,0.18),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_22px_52px_-22px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 cursor-pointer`;

            if (isExternal) {
              return (
                <motion.a
                  key={card.slug}
                  href={card.href}
                  target="_blank"
                  rel="noreferrer"
                  data-pfd-block={`ext-${card.slug}`}
                  data-touch-armed={isArmed(`ext-${card.slug}`) ? 'true' : undefined}
                  onClick={(e) => handleExternalLinkAction(`ext-${card.slug}`, e)}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -4 }}
                  className={cardClass}
                >
                  {cardBody}
                </motion.a>
              );
            }

            return (
              <motion.button
                key={card.slug}
                type="button"
                data-pfd-block={`ext-${card.slug}`}
                data-touch-armed={isArmed(`ext-${card.slug}`) ? 'true' : undefined}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -4 }}
                onClick={(e) =>
                  handleBlockAction(`ext-${card.slug}`, () => onNavigate(card.href), e)
                }
                className={cardClass}
              >
                {cardBody}
              </motion.button>
            );
          })}
        </div>

        <PageCustomBlocks pageKey="extension" onNavigate={onNavigate} />
      </div>
    </section>
  );
}
