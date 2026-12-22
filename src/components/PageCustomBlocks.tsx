import { motion } from 'motion/react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useTouchBlockPreview } from '../hooks/useTouchBlockPreview';
import { lookupUiTranslation } from '../data/uiTranslations';
import { lookupCmsCustomTranslation } from '../services/cmsStore';
import { contentRepository } from '../services/contentRepository';
import { CustomPageBlock, EditablePageKey } from '../types/cms';
import { isSafeHttpOrRelativeUrl, SmartMedia } from './SmartMedia';

function pickTranslated(text: string | undefined, lang: string): string {
  const raw = text?.trim() || '';
  if (!raw || lang === 'th') return raw;
  return lookupCmsCustomTranslation(raw, lang) || lookupUiTranslation(raw, lang) || raw;
}

export function usePageContent(
  pageKey: EditablePageKey,
  defaults: {
    eyebrow?: string;
    heading: string;
    subtitle?: string;
    description?: string;
  }
) {
  const { lang } = useLanguage();
  const settings = contentRepository.getSiteSettings();
  const override = settings.pageOverrides?.[pageKey];

  return {
    eyebrow: pickTranslated(override?.eyebrow?.trim() || defaults.eyebrow || '', lang),
    heading: pickTranslated(override?.heading?.trim() || defaults.heading, lang),
    subtitle: pickTranslated(override?.subtitle?.trim() || defaults.subtitle || '', lang),
    description: pickTranslated(override?.description?.trim() || defaults.description || '', lang),
    isHidden: Boolean(override?.isHidden),
  };
}

const ACCENT_RING: Record<NonNullable<CustomPageBlock['accent']>, string> = {
  purple: 'from-[#6D4AFF] via-[#A855F7] to-[#D946EF]',
  blue: 'from-[#0EA5E9] via-[#38BDF8] to-[#6366F1]',
  rose: 'from-[#F43F5E] via-[#EC4899] to-[#FB7185]',
  emerald: 'from-[#10B981] via-[#34D399] to-[#0EA5E9]',
  amber: 'from-[#F59E0B] via-[#FBBF24] to-[#FB7185]',
};

export function PageCustomBlocks({
  pageKey,
  onNavigate,
  className = '',
}: {
  pageKey: EditablePageKey;
  onNavigate?: (path: string) => void;
  className?: string;
}) {
  const { lang } = useLanguage();
  const { isArmed, handleBlockAction, handleExternalLinkAction } = useTouchBlockPreview(pageKey);
  const settings = contentRepository.getSiteSettings();
  const blocks = (settings.customBlocks ?? [])
    .filter((b) => b.pageKey === pageKey && b.isVisible)
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

  if (blocks.length === 0) return null;

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 space-y-4 ${className}`}>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        {blocks.map((block, idx) => {
          const gradient = ACCENT_RING[block.accent || 'purple'] || ACCENT_RING.purple;
          const hasSafeCta = Boolean(block.ctaUrl && isSafeHttpOrRelativeUrl(block.ctaUrl));
          const isExternal = Boolean(block.ctaUrl && /^https?:\/\//i.test(block.ctaUrl));
          const displayBadge = block.badge ? pickTranslated(block.badge, lang) : '';
          const displayTitle = block.title ? pickTranslated(block.title, lang) : '';
          const displayBody = block.body ? pickTranslated(block.body, lang) : '';
          const displayCta = block.ctaLabel ? pickTranslated(block.ctaLabel, lang) : '';

          const triggerAction = () => {
            if (!hasSafeCta || !block.ctaUrl) return;
            if (isExternal) {
              const a = document.createElement('a');
              a.href = block.ctaUrl;
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
              a.click();
            } else {
              onNavigate?.(block.ctaUrl);
            }
          };

          return (
            <motion.article
              key={block.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04 }}
              data-pfd-block={hasSafeCta ? `custom-block-${block.id}` : undefined}
              data-touch-armed={
                hasSafeCta && isArmed(`custom-block-${block.id}`) ? 'true' : undefined
              }
              onClick={
                hasSafeCta
                  ? (e) => handleBlockAction(`custom-block-${block.id}`, triggerAction, e)
                  : undefined
              }
              className={`group relative overflow-hidden min-w-0 rounded-2xl sm:rounded-3xl pfd-glass-surface p-3 sm:p-6 flex flex-col justify-between gap-2.5 sm:gap-4 ${
                hasSafeCta ? 'cursor-pointer hover:border-[#6D4AFF]/60 transition-colors' : ''
              } ${blocks.length === 1 ? 'col-span-2' : ''}`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${gradient}`}
              />

              <div className="space-y-2 sm:space-y-3 pt-0.5 min-w-0">
                {displayBadge && (
                  <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#6D4AFF] dark:text-[#C5B6FF]">
                    <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span className="truncate">{displayBadge}</span>
                  </span>
                )}

                {block.image && (
                  <div className="overflow-hidden rounded-xl sm:rounded-2xl border border-[#E6E3EF]/80 dark:border-[#282438] aspect-[16/9] bg-[#FAF9FC] dark:bg-[#0D0C12]">
                    <SmartMedia
                      src={block.image}
                      alt={displayTitle || block.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {displayTitle && (
                  <h3 className="text-xs sm:text-lg font-bold leading-[1.35] sm:leading-[1.45] pb-[2px] text-[#22212A] dark:text-[#F4F3F8] group-hover:text-[#6D4AFF] dark:group-hover:text-[#B9A7FF] transition-colors line-clamp-2">
                    <span className={hasSafeCta ? 'pfd-card-title' : ''}>{displayTitle}</span>
                  </h3>
                )}

                {displayBody && (
                  <p className="text-[11px] sm:text-sm text-[#5B576C] dark:text-[#B4AFC9] leading-[1.55] sm:leading-[1.75] line-clamp-3 sm:line-clamp-none max-w-[65ch] whitespace-pre-line">
                    {displayBody}
                  </p>
                )}
              </div>

              {displayCta && hasSafeCta && block.ctaUrl && (
                <div>
                  {isExternal ? (
                    <a
                      href={block.ctaUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleExternalLinkAction(`custom-block-${block.id}`, e);
                      }}
                      className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full pfd-glass-btn hover:border-[#6D4AFF]/60 text-[10px] sm:text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] transition-colors max-w-full"
                    >
                      <span className="truncate">{displayCta}</span>
                      <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBlockAction(
                          `custom-block-${block.id}`,
                          () => onNavigate?.(block.ctaUrl!),
                          e
                        );
                      }}
                      className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full pfd-glass-btn hover:border-[#6D4AFF]/60 text-[10px] sm:text-xs font-semibold text-[#4930A8] dark:text-[#EFEAFF] transition-colors cursor-pointer max-w-full"
                    >
                      <span className="truncate">{displayCta}</span>
                      <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              )}
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}
