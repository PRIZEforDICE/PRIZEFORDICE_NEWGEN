import { motion } from 'motion/react';
import { Activity, ArrowUpRight, BarChart3, ExternalLink, Subtitles, Wrench } from 'lucide-react';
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

const EXT_PALETTES = [
  {
    face: 1 as const,
    top: 'from-[#6D4AFF] to-[#9D82FF]',
    icon: 'bg-[#F1ECFF] dark:bg-[#221B3A] text-[#6D4AFF] dark:text-[#D5C9FF] group-hover:bg-[#6D4AFF]',
    badge: 'bg-[#F8F5FF] dark:bg-[#221B3A] text-[#6D4AFF] dark:text-[#D5C9FF]',
    accent: 'text-[#6D4AFF] dark:text-[#B9A7FF]',
  },
  {
    face: 2 as const,
    top: 'from-[#0EA5E9] to-[#10B981]',
    icon: 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 group-hover:bg-sky-500',
    badge: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-300',
    accent: 'text-sky-600 dark:text-sky-400',
  },
  {
    face: 3 as const,
    top: 'from-[#F43F5E] to-[#D946EF]',
    icon: 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 group-hover:bg-rose-500',
    badge: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300',
    accent: 'text-rose-600 dark:text-rose-400',
  },
];

export function ExtensionHubPage({ onNavigate }: ExtensionHubPageProps) {
  const { lang, isEn } = useLanguage();
  const cards = localizeExtensionCards(extensionMenuCards, lang);
  const { isArmed, handleBlockAction, handleExternalLinkAction } = useTouchBlockPreview('extension-hub');
  const pageContent = usePageContent('extension', {
    eyebrow: 'PRIZE FOR DICE · EXTENSION TOOLS',
    heading: isEn ? "Handy Fan Extensions for P'PRIZE" : 'รวมเครื่องมือเสริมไว้ให้พี่ไพรซ์ช่วยเชียร์น้องไดซ์ค้าบ',
    subtitle: isEn
      ? 'Nong Web-PRIZE is still polishing some tools for an even smoother experience — thanks for waiting!'
      : 'ตอนนี้น้องเว็บไพรซ์กำลังอัปเกรดเครื่องมือบางตัวอยู่ค้าบ ขออภัยในความไม่สะดวกด้วยน้า',
  });
  if (pageContent.isHidden) return null;

  return (
    <section className="pt-20 sm:pt-28 pb-12 sm:pb-16">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-2.5 sm:space-y-3 max-w-3xl"
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            <p className="inline-flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
              <DiceMark className="w-3.5 h-3.5 sm:w-4 sm:h-4" pips={6} colorful />
              <span>{pageContent.eyebrow}</span>
            </p>
            <DicePrismStrip size="xs" />
          </div>
          <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-[#22212A] dark:text-[#F4F3F8]">
            {pageContent.heading}
          </h1>
          <div className="inline-flex items-center gap-2 sm:gap-2.5 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl bg-white/68 dark:bg-[#191529]/68 backdrop-blur-md backdrop-saturate-150 border border-white/75 dark:border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] text-xs sm:text-sm font-medium text-[#4930A8] dark:text-[#D5C9FF]">
            <Wrench className="w-4 h-4 text-[#6D4AFF] dark:text-[#B9A7FF] shrink-0" />
            <span>{pageContent.subtitle}</span>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
          {cards.map((card, idx) => {
            const Icon = EXT_ICONS[card.slug];
            const palette = EXT_PALETTES[idx % EXT_PALETTES.length];
            const isExternal = card.href.startsWith('http://') || card.href.startsWith('https://');
            const cardBody = (
              <>
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${palette.top}`}
                />
                <div className="flex items-center justify-between gap-1.5 pt-0.5 min-w-0">
                  <div
                    className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl inline-flex items-center justify-center shrink-0 group-hover:text-white transition-colors ${palette.icon}`}
                  >
                    <Icon className="w-4 h-4 sm:w-6 sm:h-6" />
                  </div>
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <span className={`text-[10px] sm:text-[11px] font-semibold truncate ${palette.accent}`}>
                      {card.badge}
                    </span>
                    <DiceMark className="hidden sm:block w-4 h-4 shrink-0" pips={palette.face} colorful />
                  </div>
                </div>

                <div className="space-y-1 sm:space-y-1.5 min-w-0">
                  <p className={`text-[10px] sm:text-xs font-semibold truncate ${palette.accent}`}>
                    {card.subtitle}
                  </p>
                  <h2 className="text-sm sm:text-xl font-bold leading-[1.35] sm:leading-[1.45] pb-[2px] text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#D5C9FF] transition-colors line-clamp-2">
                    <span className="pfd-card-title">{card.title}</span>
                  </h2>
                  <p className="text-[11px] sm:text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.55] sm:leading-[1.75] line-clamp-2 sm:line-clamp-none max-w-[65ch]">
                    {card.description}
                  </p>
                </div>

                <div className={`pt-2.5 sm:pt-4 border-t border-[#E6E3EF] dark:border-[#282438] flex items-center justify-between gap-1 text-[11px] sm:text-xs font-semibold ${palette.accent}`}>
                  <span className="truncate">
                    {isExternal
                      ? isEn
                        ? `Open ${card.title}`
                        : `เปิดดู ${card.title}`
                      : isEn
                        ? `Open ${card.title}`
                        : `เปิดใช้งาน ${card.title}`}
                  </span>
                  {isExternal ? (
                    <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  )}
                </div>
              </>
            );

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
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.32, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -3 }}
                  className="group relative overflow-hidden min-w-0 text-left rounded-2xl sm:rounded-3xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 hover:border-[#6D4AFF] p-3.5 sm:p-7 flex flex-col justify-between gap-2.5 sm:gap-5 shadow-[0_18px_44px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] hover:shadow-[0_20px_42px_-16px_rgba(109,74,255,0.28)] transition-colors cursor-pointer"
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
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3 }}
                onClick={(e) =>
                  handleBlockAction(`ext-${card.slug}`, () => onNavigate(card.href), e)
                }
                className="group relative overflow-hidden min-w-0 text-left rounded-2xl sm:rounded-3xl border border-white/75 dark:border-white/12 bg-white/70 dark:bg-[#15131E]/72 backdrop-blur-xl backdrop-saturate-150 hover:border-[#6D4AFF] p-3.5 sm:p-7 flex flex-col justify-between gap-2.5 sm:gap-5 shadow-[0_18px_44px_-18px_rgba(109,74,255,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.08)] hover:shadow-[0_20px_42px_-16px_rgba(109,74,255,0.28)] transition-colors cursor-pointer"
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
