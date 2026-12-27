import { ArrowUpRight, ExternalLink } from 'lucide-react';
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
    heading: isEn ? 'Extensions' : 'เครื่องมือเสริม',
    subtitle: '',
  });
  if (pageContent.isHidden) return null;

  return (
    <section className="pt-24 sm:pt-32 pb-16 sm:pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <header className="space-y-2.5 pb-8 sm:pb-10 border-b border-[#241C18]/18 dark:border-[#F7F1E7]/16">
          <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#7A6B5E] dark:text-[#BEB3A2]">
            {pageContent.eyebrow}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7]">
            {pageContent.heading}
          </h1>
          <p className="text-sm sm:text-base text-[#5C4E44] dark:text-[#CFC4B4] max-w-[54ch] leading-relaxed">
            {isEn
              ? 'Standalone utilities for tracking DICE charts and official music video views.'
              : 'เครื่องมือแยกสำหรับติดตามอันดับเพลงและยอดวิว MV ทางการของ DICE'}
          </p>
        </header>

        <div className="divide-y divide-[#241C18]/14 dark:divide-[#F7F1E7]/12 border-b border-[#241C18]/14 dark:border-[#F7F1E7]/12">
          {cards.map((card, idx) => {
            const isExternal =
              card.href.startsWith('http://') || card.href.startsWith('https://');
            const orderLabel = String(idx + 1).padStart(2, '0');

            const rowContent = (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline py-7 sm:py-9">
                <div className="sm:col-span-5 flex items-baseline gap-4 min-w-0">
                  <span className="font-mono text-xs tabular-nums text-[#8B7B6D] dark:text-[#9F9484] shrink-0">
                    {orderLabel}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#241C18] dark:text-[#F7F1E7] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084] transition-colors">
                      {card.title}
                    </h2>
                    <p className="text-xs text-[#7A6B5E] dark:text-[#A99E8E]">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                <p className="sm:col-span-5 text-sm text-[#4F433B] dark:text-[#D5CABB] leading-[1.7] pl-8 sm:pl-0">
                  {card.description}
                </p>

                <div className="sm:col-span-2 flex sm:justify-end pl-8 sm:pl-0 pt-1 sm:pt-0">
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#241C18] dark:text-[#F7F1E7] group-hover:text-[#A52B35] dark:group-hover:text-[#DEC084] border-b border-current/35 pb-0.5 transition-colors whitespace-nowrap">
                    <span>{isEn ? 'Open' : 'เปิดใช้งาน'}</span>
                    {isExternal ? (
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    )}
                  </span>
                </div>
              </div>
            );

            const rowClass =
              'group block w-full text-left px-2 -mx-2 sm:px-4 sm:-mx-4 hover:bg-[#241C18]/[0.035] dark:hover:bg-[#F7F1E7]/[0.04] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A52B35]';

            if (isExternal) {
              return (
                <a
                  key={card.slug}
                  href={card.href}
                  target="_blank"
                  rel="noreferrer"
                  data-pfd-block={`ext-${card.slug}`}
                  data-touch-armed={isArmed(`ext-${card.slug}`) ? 'true' : undefined}
                  onClick={(e) => handleExternalLinkAction(`ext-${card.slug}`, e)}
                  className={rowClass}
                >
                  {rowContent}
                </a>
              );
            }

            return (
              <button
                key={card.slug}
                type="button"
                data-pfd-block={`ext-${card.slug}`}
                data-touch-armed={isArmed(`ext-${card.slug}`) ? 'true' : undefined}
                onClick={(e) =>
                  handleBlockAction(`ext-${card.slug}`, () => onNavigate(card.href), e)
                }
                className={rowClass}
              >
                {rowContent}
              </button>
            );
          })}
        </div>

        <div className="pt-10">
          <PageCustomBlocks pageKey="extension" onNavigate={onNavigate} />
        </div>
      </div>
    </section>
  );
}
