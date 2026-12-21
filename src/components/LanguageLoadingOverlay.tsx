import { AnimatePresence, motion } from 'motion/react';
import { getLanguageOption, Language, useLanguage } from '../context/LanguageContext';

const SWITCHING_LABELS: Record<Language, { title: string; sub: string }> = {
  th: {
    title: 'กำลังเปลี่ยนเป็นภาษาไทย...',
    sub: 'กำลังจัดเตรียมข้อความและหน้าเว็บให้พร้อมใช้งาน',
  },
  en: {
    title: 'Switching to English...',
    sub: 'Preparing translations for a smooth experience',
  },
  zh: {
    title: '正在切换为简体中文...',
    sub: '正在加载页面翻译内容，请稍候',
  },
  ja: {
    title: '日本語に切り替えています...',
    sub: '翻訳データを読み込み中です',
  },
  ko: {
    title: '한국어로 전환하는 중...',
    sub: '번역 데이터를 준비하고 있습니다',
  },
  id: {
    title: 'Beralih ke Bahasa Indonesia...',
    sub: 'Menyiapkan terjemahan halaman',
  },
  vi: {
    title: 'Đang chuyển sang Tiếng Việt...',
    sub: 'Đang tải bản dịch cho trang',
  },
  ms: {
    title: 'Menukar ke Bahasa Melayu...',
    sub: 'Menyediakan terjemahan halaman',
  },
};

export function LanguageLoadingOverlay() {
  const { isSwitchingLanguage, pendingLang, lang, translationProgress } = useLanguage();
  const activeLang = pendingLang ?? lang;
  const opt = getLanguageOption(activeLang);
  const copy = SWITCHING_LABELS[activeLang] ?? SWITCHING_LABELS.en;
  const safeProgress = Math.max(12, Math.min(100, translationProgress || 20));

  return (
    <AnimatePresence>
      {isSwitchingLanguage && (
        <motion.div
          key="pfd-language-loading-overlay"
          data-no-translate
          translate="no"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[140] flex items-center justify-center bg-white/78 dark:bg-[#0D0B14]/82 backdrop-blur-xl px-5 select-none"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-xs rounded-3xl border border-white/85 dark:border-white/14 bg-white/92 dark:bg-[#171424]/92 p-6 sm:p-7 text-center shadow-[0_28px_70px_-20px_rgba(109,74,255,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_28px_70px_-20px_rgba(0,0,0,0.75)] space-y-4"
          >
            <div className="relative mx-auto w-14 h-14 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-[2.5px] border-[#6D4AFF]/15 dark:border-[#B9A7FF]/20" />
              <div className="absolute inset-0 rounded-full border-[2.5px] border-transparent border-t-[#6D4AFF] dark:border-t-[#B9A7FF] animate-spin" />
              <span className="text-xs font-bold tracking-wider text-[#6D4AFF] dark:text-[#B9A7FF]">
                {opt.shortLabel}
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-sm sm:text-base font-bold text-[#22212A] dark:text-[#F4F3F8]">
                {copy.title}
              </p>
              <p className="text-[11px] sm:text-xs text-[#6D697C] dark:text-[#A9A4BC] leading-relaxed">
                {copy.sub}
              </p>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#6D4AFF]/12 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#9B7BFF] transition-[width] duration-200 ease-out"
                style={{ width: `${safeProgress}%` }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
