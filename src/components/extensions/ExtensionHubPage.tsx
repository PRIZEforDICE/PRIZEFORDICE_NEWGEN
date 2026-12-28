import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../../context/LanguageContext';
import { localizeExtensionCards } from '../../data/enTranslations';
import { extensionMenuCards } from '../../data/extensions';
import { useTouchBlockPreview } from '../../hooks/useTouchBlockPreview';
import { PageCustomBlocks, usePageContent } from '../PageCustomBlocks';

interface ExtensionHubPageProps {
  onNavigate: (path: string) => void;
}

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
        {/* Clean Minimal Editorial Header */}
        <motion.header
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-2.5 max-w-2xl"
        >
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#7A6B5C] dark:text-[#DEC084]/85">
            {pageContent.eyebrow}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7]">
            {pageContent.heading}
          </h1>
          <p className="text-sm sm:text-base text-[#5C4E44] dark:text-[#CFC4B4] leading-relaxed">
            {pageContent.subtitle}
          </p>
        </motion.header>

        {/* Minimal Editorial Row List */}
        <div className="border-t border-[#241C18]/12 dark:border-white/12 divide-y divide-[#241C18]/12 dark:divide-white/12">
          {cards.map((card, idx) => {
            const isExternal =
              card.href.startsWith('http://') || card.href.startsWith('https://');
            const blockKey = `ext-${card.slug}`;
            const orderNum = String(idx + 1).padStart(2, '0');

            const rowInner = (
              <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1.25fr)_auto] gap-4 md:gap-8 items-start md:items-center py-7 sm:py-9">
                {/* Index + Title + Subtitle */}
                <div className="flex items-start gap-4 sm:gap-5 min-w-0">
                  <span className="text-xs font-medium tabular-nums text-[#8A7A6B] dark:text-[#A99E8E] pt-1.5 shrink-0">
                    {orderNum}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084] transition-colors">
                      {card.title}
                    </h2>
                    <p className="text-xs sm:text-[13px] text-[#7A6B5C] dark:text-[#AFA393]">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                {/* Concise Description */}
                <p className="text-sm text-[#4F433B] dark:text-[#D5CABB] leading-relaxed pl-8 md:pl-0">
                  {card.description}
                </p>

                {/* Subtle Underlined Action Link */}
                <span className="inline-flex items-center gap-1.5 ml-8 md:ml-0 pb-1 border-b border-[#241C18]/45 dark:border-[#DEC084]/55 text-xs sm:text-sm font-semibold text-[#241C18] dark:text-[#F7F1E7] group-hover:text-[#A52B35] group-hover:border-[#A52B35] dark:group-hover:text-[#DEC084] dark:group-hover:border-[#DEC084] transition-colors whitespace-nowrap shrink-0">
                  <span>{isEn ? 'Open' : 'เปิดใช้งาน'}</span>
                  {isExternal ? (
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  )}
                </span>
              </div>
            );

            const rowClass =
              'group block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A52B35] transition-opacity duration-200 hover:opacity-100';

            return (
              <motion.div
                key={card.slug}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.3,
                  delay: 0.05 + idx * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {isExternal ? (
                  <a
                    href={card.href}
                    target="_blank"
                    rel="noreferrer"
                    data-pfd-block={blockKey}
                    data-touch-armed={isArmed(blockKey) ? 'true' : undefined}
                    onClick={(e) => handleExternalLinkAction(blockKey, e)}
                    className={rowClass}
                  >
                    {rowInner}
                  </a>
                ) : (
                  <button
                    type="button"
                    data-pfd-block={blockKey}
                    data-touch-armed={isArmed(blockKey) ? 'true' : undefined}
                    onClick={(e) =>
                      handleBlockAction(blockKey, () => onNavigate(card.href), e)
                    }
                    className={rowClass}
                  >
                    {rowInner}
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
