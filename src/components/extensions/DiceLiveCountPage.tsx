import { motion } from 'motion/react';
import { Activity, ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { DiceMark } from '../DiceMark';
import { ExtensionHeaderBar } from './ExtensionHeaderBar';

interface DiceLiveCountPageProps {
  onNavigate: (path: string) => void;
}

export function DiceLiveCountPage({ onNavigate }: DiceLiveCountPageProps) {
  const { isEn } = useLanguage();

  return (
    <section className="pt-20 sm:pt-28 pb-12 sm:pb-16">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 space-y-6 sm:space-y-8">
        <ExtensionHeaderBar activeSlug="dice-live-count" onNavigate={onNavigate} />

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="space-y-1.5 max-w-2xl"
        >
          <p className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wider text-[#1F5A45] dark:text-[#78C7A6]">
            <DiceMark className="w-4 h-4" pips={2} colorful />
            <span>EXTENSION · OFFICIAL MV VIEW TRACKER</span>
          </p>
          <h1 className="text-xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5 text-[#241C18] dark:text-[#F4F3F8]">
            <Activity className="w-6 h-6 sm:w-7 sm:h-7 text-[#1F5A45] dark:text-[#78C7A6]" />
            <span>DICE LIVE COUNT</span>
          </h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06 }}
          className="rounded-2xl sm:rounded-3xl border border-[#E3D7C7] dark:border-[#263B32] bg-white dark:bg-[#13201B] p-6 sm:p-10 text-center space-y-4 sm:space-y-5 shadow-xs max-w-2xl mx-auto"
        >
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#1F5A45]/10 dark:bg-[#78C7A6]/14 text-[#1F5A45] dark:text-[#78C7A6] mx-auto inline-flex items-center justify-center">
            <Activity className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg sm:text-2xl font-bold text-[#241C18] dark:text-[#F4F3F8]">
              {isEn ? 'Open Live MV View Counter' : 'เปิดดูยอดวิว MV แบบเรียลไทม์'}
            </h2>
            <p className="text-sm text-[#62544A] dark:text-[#BEB3A2] leading-[1.75] max-w-[54ch] mx-auto">
              {isEn
                ? 'Track official DICE YouTube Music Video views and growth curves.'
                : 'ติดตามยอดวิว Music Video อย่างเป็นทางการของวง DICE พร้อมกราฟการเติบโต'}
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/extension/dice-live-count')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1F5A45] hover:bg-[#184837] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              <span>{isEn ? 'Go to DICE LIVE COUNT' : 'เข้าสู่ DICE LIVE COUNT'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/extension')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#DFD0BC]/85 dark:border-[#2B4439] bg-[#F5EAE4]/80 dark:bg-[#1B2D25]/80 text-xs font-semibold text-[#1F4234] dark:text-[#F5EAE4] hover:bg-[#E7D5CB]/90 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isEn ? 'Back to Extensions' : 'กลับไปหน้า Extension'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
