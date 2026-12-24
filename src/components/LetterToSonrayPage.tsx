import { motion } from 'motion/react';
import { ArrowLeft, Mail } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { DicePrismStrip } from './DiceMark';
import { PageCustomBlocks, usePageContent } from './PageCustomBlocks';

interface LetterToSonrayPageProps {
  onNavigate: (path: string) => void;
}

export function LetterToSonrayPage({ onNavigate }: LetterToSonrayPageProps) {
  const { isEn } = useLanguage();
  const pageContent = usePageContent('letter-to-sonray', {
    eyebrow: 'LETTER TO SONRAY',
    heading: isEn ? "P'PRIZE's Letter to SONRAY" : 'จดหมายน้อยจากพี่ไพรซ์ถึงซันเรย์ค้าบ',
  });

  if (pageContent.isHidden) return null;

  return (
    <section className="pt-20 sm:pt-28 pb-14 sm:pb-20 min-h-[70vh]">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-[#F5EAE4]/80 dark:bg-[#21362D]/75 hover:bg-[#E7D5CB] text-[#1F4234] dark:text-[#F5EAE4] border border-[#A52B35]/25 backdrop-blur-md text-[11px] sm:text-xs font-semibold transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isEn ? 'Back to Home' : 'กลับหน้าหลัก'}</span>
          </button>
          <DicePrismStrip size="xs" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-white/72 dark:bg-[#13201B]/72 backdrop-blur-xl backdrop-saturate-150 border border-white/75 dark:border-white/12 p-5 sm:p-9 space-y-2.5 sm:space-y-3 shadow-[0_20px_54px_-24px_rgba(165,43,53,0.22),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_20px_54px_-24px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-1.5 bg-[linear-gradient(to_right,#A52B35,#0EA5E9,#F43F5E,#10B981)]"
          />
          {pageContent.eyebrow && (
            <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-[#A52B35] dark:text-[#DEC084] pt-1">
              <Mail className="w-4 h-4" />
              <span>{pageContent.eyebrow}</span>
            </div>
          )}
          <h1 className="text-xl sm:text-4xl font-bold tracking-tight text-[#241C18] dark:text-[#F4F3F8]">
            {pageContent.heading}
          </h1>
          {pageContent.subtitle && (
            <p className="text-sm sm:text-base font-medium text-[#1F4234] dark:text-[#EBD5A7] leading-[1.7] max-w-[65ch]">
              {pageContent.subtitle}
            </p>
          )}
          {pageContent.description && (
            <p className="text-sm text-[#62544A] dark:text-[#BEB3A2] leading-[1.75] max-w-[65ch]">
              {pageContent.description}
            </p>
          )}
        </motion.div>

        <PageCustomBlocks
          pageKey="letter-to-sonray"
          onNavigate={onNavigate}
          className="!px-0 !max-w-none"
        />
      </div>
    </section>
  );
}
